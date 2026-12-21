/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import type { UICommand } from '@modusoperandi/licit-tiptap/core';
import { FontTypeCommand } from '@modusoperandi/licit-tiptap/commands';
import { CustomStyleMenuCommand } from '@modusoperandi/licit-tiptap/plugins/custom-styles';
import { LicitToolbarComponent } from './licit-toolbar.component';
import { LicitUiHostService } from '../ui/licit-ui-host.service';
import { DynamicComponentService } from '../dynamic-ui';
import { toToolbarGroups } from './toolbar.types';
import type { LicitToolbarGroup } from './toolbar.types';

interface FakeEditor {
  state: unknown;
  view: {
    dispatch: (tr: unknown) => void;
    state: unknown;
  };
  on: (event: string, cb: () => void) => void;
  off: (event: string, cb: () => void) => void;
  emit: () => void;
}

function makeCommand(overrides: Partial<UICommand> = {}): UICommand {
  return {
    isEnabled: () => true,
    isActive: () => false,
    execute: vi.fn(),
    renderLabel: () => null,
    shouldRespondToUIEvent: () => true,
    cancel: () => undefined,
    ...overrides,
  } as unknown as UICommand;
}

function makeEditor(): FakeEditor {
  const listeners: Array<() => void> = [];
  const view = {
    state: { doc: {} },
    dispatch: vi.fn(),
  };
  return {
    state: view.state,
    view,
    on: (_event: string, cb: () => void) => listeners.push(cb),
    off: (_event: string, cb: () => void) => {
      const i = listeners.indexOf(cb);
      if (i >= 0) listeners.splice(i, 1);
    },
    emit: () => listeners.forEach((cb) => cb()),
  };
}

describe('LicitToolbarComponent', () => {
  let fixture: ComponentFixture<LicitToolbarComponent>;
  let component: LicitToolbarComponent;
  let editor: FakeEditor;
  let openMenu: ReturnType<typeof vi.fn>;

  const command = makeCommand();
  const menuCommandA = makeCommand();
  const menuCommandB = makeCommand();
  const groups: LicitToolbarGroup[] = [
    { '[undo] Undo': command },
    { '[grid_on] Table': [{ 'Insert Table...': menuCommandA, Other: menuCommandB }] },
    { 'Plain text button': command },
  ];

  beforeEach(async () => {
    editor = makeEditor();
    openMenu = vi.fn();
    await TestBed.configureTestingModule({
      imports: [LicitToolbarComponent],
      providers: [
        {
          provide: DynamicComponentService,
          useValue: {
            createComponent: vi.fn(() => {
              const subs: Array<(v: unknown) => void> = [];
              return {
                instance: {
                  itemSelected: {
                    subscribe: (fn: (v: unknown) => void) => {
                      subs.push(fn);
                      return { unsubscribe: () => undefined };
                    },
                  },
                  secondaryAction: { subscribe: () => ({ unsubscribe: () => undefined }) },
                },
                setInput: vi.fn(),
                changeDetectorRef: { detectChanges: vi.fn() },
                destroy: vi.fn(),
              };
            }),
          },
        },
        { provide: MatDialog, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LicitToolbarComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('editor', editor);
    fixture.componentRef.setInput('groups', groups);
    openMenu = vi.spyOn(TestBed.inject(LicitUiHostService), 'openMenu');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders one cluster per group and buttons per entry', () => {
    const groupEls = fixture.nativeElement.querySelectorAll(
      '.licit-toolbar__group'
    );
    expect(groupEls.length).toBe(3);
  });

  it('appends plugin-contributed button groups after the base groups', () => {
    const pluginCommand = makeCommand();
    const pluginEditor = makeEditor();
    (pluginEditor.state as { plugins?: unknown[] }).plugins = [
      {
        initButtonCommands: () => ({
          '[menu_book] Glossary': pluginCommand,
        }),
      },
      {}, // plugin without initButtonCommands — skipped
    ];
    fixture.componentRef.setInput('editor', pluginEditor);
    fixture.detectChanges();

    const groupEls = fixture.nativeElement.querySelectorAll(
      '.licit-toolbar__group'
    );
    expect(groupEls.length).toBe(4);
    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.licit-toolbar__btn');
    buttons[buttons.length - 1].click();
    expect(pluginCommand.execute).toHaveBeenCalled();
  });

  it('hoists the plugin-contributed styles selector just after the first base group', () => {
    const stylesCommand = new CustomStyleMenuCommand();
    // The real command's state-dependent paths need a full EditorState; the
    // hoist only cares about the instance type, so stub them out.
    stylesCommand.isEnabled = () => true;
    stylesCommand.renderLabel = () => 'Header 1';
    const otherPluginCommand = makeCommand();
    const pluginEditor = makeEditor();
    (pluginEditor.state as { plugins?: unknown[] }).plugins = [
      {
        initButtonCommands: () => ({
          Styles: stylesCommand,
        }),
      },
      {
        initButtonCommands: () => ({
          '[menu_book] Glossary': otherPluginCommand,
        }),
      },
    ];
    fixture.componentRef.setInput('editor', pluginEditor);
    fixture.detectChanges();

    // Base groups: Undo, Table menu, Plain text button. The styles group
    // must sit at index 1; the other plugin group stays appended last.
    const groupEls = fixture.nativeElement.querySelectorAll(
      '.licit-toolbar__group'
    );
    expect(groupEls.length).toBe(5);
    const secondGroupButtons = groupEls[1].querySelectorAll(
      '.licit-toolbar__btn'
    );
    expect(secondGroupButtons.length).toBe(1);
    expect(secondGroupButtons[0].getAttribute('aria-label')).toContain(
      'Header 1'
    );
    const lastGroupButtons = groupEls[4].querySelectorAll(
      '.licit-toolbar__btn'
    );
    expect(lastGroupButtons[0].getAttribute('aria-label')).toContain(
      'Glossary'
    );
  });

  it('shows the live renderLabel on command buttons', () => {
    const styled = makeCommand({ renderLabel: () => 'Heading 2' });
    fixture.componentRef.setInput('groups', [{ '[H1] Header 1': styled }]);
    fixture.detectChanges();
    const label = fixture.nativeElement.querySelector(
      '.licit-toolbar__btn .licit-toolbar__label'
    );
    expect(label?.textContent.trim()).toBe('Heading 2');
  });

  it('runs a command with state, dispatch, view and the click event', () => {
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.licit-toolbar__btn'
    );
    btn.click();
    expect(command.execute).toHaveBeenCalledWith(
      editor.state,
      expect.any(Function),
      editor.view,
      expect.anything()
    );
  });

  it('does not run when shouldRespondToUIEvent vetoes the event', () => {
    const veto = makeCommand({ shouldRespondToUIEvent: () => false });
    fixture.componentRef.setInput('groups', [{ 'X': veto }]);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.licit-toolbar__btn').click();
    expect(veto.execute).not.toHaveBeenCalled();
  });

  it('disables buttons when the disabled input is set', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.licit-toolbar__btn'
    );
    expect(btn.disabled).toBe(true);
  });

  it('disables buttons whose command isEnabled returns false', () => {
    const disabledCmd = makeCommand({ isEnabled: () => false });
    fixture.componentRef.setInput('groups', [{ 'X': disabledCmd }]);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('.licit-toolbar__btn').disabled
    ).toBe(true);
  });

  it('marks active command buttons', () => {
    const activeCmd = makeCommand({ isActive: () => true });
    fixture.componentRef.setInput('groups', [{ 'X': activeCmd }]);
    fixture.detectChanges();
    expect(
      fixture.nativeElement
        .querySelector('.licit-toolbar__btn')
        .classList.contains('licit-toolbar__btn--active')
    ).toBe(true);
  });

  it('opens a context menu for dropdown controls via the UI host', () => {
    const menuBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.licit-toolbar__btn--menu'
    );
    menuBtn.click();
    expect(openMenu).toHaveBeenCalledTimes(1);
    const req = openMenu.mock.calls[0][0];
    expect(req.items.length).toBe(2);
    expect(req.anchor).toBeInstanceOf(HTMLElement);
  });

  it('menu item onClick executes the command against live view state', () => {
    fixture.nativeElement.querySelector('.licit-toolbar__btn--menu').click();
    const req = openMenu.mock.calls[0][0];
    req.items[0].onClick();
    expect(menuCommandA.execute).toHaveBeenCalledWith(
      editor.view.state,
      expect.any(Function),
      editor.view,
      expect.anything()
    );
  });

  it('preserves nested command groups as submenu items', () => {
    const rotate90 = makeCommand();
    const rotate180 = makeCommand();
    fixture.componentRef.setInput('groups', [
      {
        M: [
          {
            'Rotate Text': [
              {
                'Rotate Text 90° Clockwise': rotate90,
                'Rotate Text 180°': rotate180,
              },
            ],
          },
        ],
      },
    ]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.licit-toolbar__btn--menu').click();

    const request = openMenu.mock.calls.at(-1)?.[0] as {
      items: Array<{
        label: string;
        items?: Array<{ label: string; onClick?: () => void }>;
      }>;
    };
    expect(request.items).toEqual([
      expect.objectContaining({ label: 'Rotate Text' }),
    ]);
    expect(request.items[0].items?.map((item) => item.label)).toEqual([
      'Rotate Text 90° Clockwise',
      'Rotate Text 180°',
    ]);

    request.items[0].items?.[0].onClick?.();
    expect(rotate90.execute).toHaveBeenCalledWith(
      editor.view.state,
      expect.any(Function),
      editor.view,
      expect.anything()
    );
  });

  it('marks font command menu entries with their font family', () => {
    const fontCommand = new FontTypeCommand('Times New Roman');
    fontCommand.isActive = () => false;
    fontCommand.isEnabled = () => true;
    fontCommand.renderLabel = () => null;
    fixture.componentRef.setInput('groups', [
      { 'Font Type': [{ 'Times New Roman': fontCommand }] },
    ]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.licit-toolbar__btn--menu').click();

    const request = openMenu.mock.calls.at(-1)?.[0] as {
      items: Array<{ fontFamily?: string }>;
    };
    expect(request.items[0].fontFamily).toBe('Times New Roman');
  });

  it('highlights the active menu entry via activeId', () => {
    const activeMenu = makeCommand({ isActive: () => true });
    fixture.componentRef.setInput('groups', [
      { M: [{ '[x] Active item': activeMenu }] },
    ]);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.licit-toolbar__btn--menu').click();
    expect(openMenu.mock.calls[0][0].activeId).toBe('Active item');
  });

  it('uses renderLabel textContent for menu button labels', () => {
    const el = document.createElement('span');
    el.textContent = 'Arial';
    const fontCmd = makeCommand({ renderLabel: () => el });
    fixture.componentRef.setInput('groups', [{ M: [{ '[x] Font': fontCmd }] }]);
    fixture.detectChanges();
    const label = fixture.nativeElement.querySelector(
      '.licit-toolbar__btn--menu .licit-toolbar__label'
    );
    expect(label?.textContent.trim()).toBe('Arial');
  });

  it('handles renderLabel that returns a string', () => {
    const fontCmd = makeCommand({ renderLabel: () => 'Courier' });
    fixture.componentRef.setInput('groups', [{ M: [{ F: fontCmd }] }]);
    fixture.detectChanges();
    const label = fixture.nativeElement.querySelector(
      '.licit-toolbar__btn--menu .licit-toolbar__label'
    );
    expect(label?.textContent.trim()).toBe('Courier');
  });

  it('survives renderLabel throwing', () => {
    const bad = makeCommand({
      renderLabel: () => {
        throw new Error('boom');
      },
    });
    fixture.componentRef.setInput('groups', [{ M: [{ F: bad }] }]);
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('re-renders on editor transactions', () => {
    const spy = vi.spyOn(component['cdr'], 'markForCheck');
    editor.emit();
    expect(spy).toHaveBeenCalled();
  });

  it('detaches the transaction listener when the editor input changes', () => {
    const offSpy = vi.spyOn(editor, 'off');
    fixture.componentRef.setInput('editor', makeEditor());
    fixture.detectChanges();
    expect(offSpy).toHaveBeenCalledWith('transaction', expect.any(Function));
  });

  it('toggles the expanded class via the expand button when wrapped', () => {
    component['wrapped'].set(true);
    fixture.detectChanges();
    const expand: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.licit-toolbar__expand'
    );
    expect(expand).toBeTruthy();
    expand.click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement
        .querySelector('.licit-toolbar')
        .classList.contains('licit-toolbar--expanded')
    ).toBe(true);
  });

  it('hides the expander after collapsing when the final width fits', () => {
    vi.useFakeTimers();
    component['wrapped'].set(true);
    component['expanded'].set(true);
    fixture.detectChanges();
    const bodyEl: HTMLElement =
      fixture.nativeElement.querySelector('.licit-toolbar__body');
    Object.defineProperty(bodyEl, 'scrollWidth', {
      value: 50,
      configurable: true,
    });
    Object.defineProperty(bodyEl, 'clientWidth', {
      value: 100,
      configurable: true,
    });

    fixture.nativeElement.querySelector('.licit-toolbar__expand').click();
    vi.advanceTimersByTime(0);

    expect(component['wrapped']()).toBe(false);
    vi.useRealTimers();
  });

  it('keeps statically declared dropdown controls visible while collapsed', () => {
    component['wrapped'].set(true);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.licit-toolbar__btn--menu')
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector('.licit-toolbar__group-overflow')
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector('.licit-toolbar__overflow')
    ).toBeNull();
  });

  it('does not hide command buttons when the toolbar is wrapped', () => {
    component['wrapped'].set(true);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '[data-toolbar-key="Plain text button"]'
      )
    ).toBeTruthy();
  });

  it('renders static group menus as a single arrow and keeps item icons', () => {
    const superscript = makeCommand();
    fixture.componentRef.setInput('groups', [
      {
        '[arrow_drop_down] More formatting': [
          { '[superscript] Superscript': superscript },
        ],
      },
    ]);
    fixture.detectChanges();

    const menuBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.licit-toolbar__btn--menu'
    );
    expect(menuBtn.querySelectorAll('mat-icon').length).toBe(1);
    menuBtn.click();

    const request = openMenu.mock.calls.at(-1)?.[0] as {
      items: Array<{ label: string; icon?: string }>;
    };
    expect(request.items).toEqual([
      expect.objectContaining({ label: 'Superscript', icon: 'superscript' }),
    ]);
  });

  it('maps legacy icon tokens to Material ligatures', () => {
    fixture.componentRef.setInput('groups', [
      { '[hr] Horizontal line': command },
    ]);
    fixture.detectChanges();
    const icon = fixture.nativeElement.querySelector(
      '.licit-toolbar__btn mat-icon'
    );
    expect(icon.textContent.trim()).toBe('horizontal_rule');
  });

  it('renders controls disabled and never calls isEnabled before the editor binds', () => {
    const freshFixture = TestBed.createComponent(LicitToolbarComponent);
    const isEnabled = vi.fn(() => true);
    freshFixture.componentRef.setInput('groups', [
      { '[undo] Undo': makeCommand({ isEnabled }) },
    ]);
    freshFixture.detectChanges();
    const btn: HTMLButtonElement =
      freshFixture.nativeElement.querySelector('.licit-toolbar__btn');
    expect(btn.disabled).toBe(true);
    expect(isEnabled).not.toHaveBeenCalled();
  });

  it('marks the toolbar wrapped when the body overflows horizontally', () => {
    const bodyEl: HTMLElement =
      fixture.nativeElement.querySelector('.licit-toolbar__body');
    let observed: ResizeObserverCallback | undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: ResizeObserverCallback) {
          observed = cb;
        }
        observe(): void {}
        disconnect(): void {}
      }
    );
    component.ngAfterViewInit();
    Object.defineProperty(bodyEl, 'scrollWidth', {
      value: 100,
      configurable: true,
    });
    Object.defineProperty(bodyEl, 'clientWidth', {
      value: 50,
      configurable: true,
    });
    observed?.([], {} as ResizeObserver);
    expect(component['wrapped']()).toBe(true);
    vi.unstubAllGlobals();
  });

  it('renders title text for icon-less labels', () => {
    const plainBtn = fixture.nativeElement.querySelectorAll(
      '.licit-toolbar__btn'
    )[2];
    expect(
      plainBtn
        .querySelector('.licit-toolbar__label')
        .textContent.trim()
    ).toBe('Plain text button');
  });

  it('skips entries that are neither commands nor group arrays', () => {
    fixture.componentRef.setInput('groups', [
      { 'X': 'not a command' as unknown as UICommand },
    ]);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelectorAll('.licit-toolbar__btn').length
    ).toBe(0);
  });

  describe('toToolbarGroups', () => {
    it('clusters flat items by group and sorts by position', () => {
      const result = toToolbarGroups([
        { label: 'B', command, group: 'g2', position: 2 },
        { label: 'A', command, group: 'g1', position: 1 },
        { label: 'C', command, group: 'g1', position: 3 },
      ]);
      expect(result.length).toBe(2);
      expect(Object.keys(result[0])).toEqual(['A', 'C']);
      expect(Object.keys(result[1])).toEqual(['B']);
    });

    it('groups ungrouped items under Ungrouped', () => {
      const result = toToolbarGroups([{ label: 'X', command }]);
      expect(Object.keys(result[0])).toEqual(['X']);
    });

    it('keeps declaration order for items without positions', () => {
      const result = toToolbarGroups([
        { label: 'First', command, group: 'g' },
        { label: 'Second', command, group: 'g', position: 5 },
        { label: 'Third', command, group: 'g' },
      ]);
      // Missing positions sort as 0, so 'Second' lands last.
      expect(Object.keys(result[0])).toEqual(['First', 'Third', 'Second']);
    });
  });
});
