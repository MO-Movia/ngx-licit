/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentRef, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import type { EditorView } from '@tiptap/pm/view';
import { of } from 'rxjs';
import { DynamicComponentService } from '../dynamic-ui';
import type { EditorRuntime } from '../models/editor-runtime';
import { LicitUiHostService } from './licit-ui-host.service';
import { LicitContextMenuComponent } from './context-menu/context-menu.component';
import type { SecondaryActionEvent } from './context-menu/context-menu.component';
import { LicitNodeHandleComponent } from './node-handle/node-handle.component';
import { LicitLinkTooltipComponent } from './link-tooltip/link-tooltip.component';
import { LicitResizeBoxComponent } from './resize-box/resize-box.component';
import { LicitColorPromptComponent } from './prompts/color-prompt.component';
import { LicitTableGridPromptComponent } from './prompts/table-grid-prompt.component';
import { LicitDocLayoutPromptComponent } from './prompts/doc-layout-prompt.component';
import { LicitImageUrlPromptComponent } from './prompts/image-url-prompt.component';
import { LicitImageInlinePromptComponent } from './prompts/image-inline-prompt.component';
import { LicitUploadPromptComponent } from './prompts/upload-prompt.component';
import { LicitImageSizeFitPromptComponent } from './prompts/image-size-fit-prompt.component';
import { LicitVideoPromptComponent } from './prompts/video-prompt.component';
import { LicitImageCropPromptComponent } from './prompts/image-crop-prompt.component';
import { LicitStyleEditorPromptComponent } from './prompts/style-editor-prompt.component';
import { LicitJsonEditorPromptComponent } from './prompts/json-editor-prompt.component';
import { LicitCitationPromptComponent } from './prompts/citation-prompt.component';
import { LicitCitationSearchPromptComponent } from './prompts/citation-search-prompt.component';
import { LicitInfoIconPromptComponent } from './prompts/info-icon-prompt.component';
import { LicitTableStylePromptComponent } from './prompts/table-style-prompt.component';
import { LicitAlertPromptComponent } from './prompts/alert-prompt.component';
import type {
  CapcoMenuUiRequest,
  CitationPromptRequest,
  CitationSubMenuUiRequest,
  ColorPromptRequest,
  FloatingMenuMountUiRequest,
  FloatingMenuUiRequest,
  InfoIconPromptRequest,
  InfoSubMenuUiRequest,
  LinkTooltipUiRequest,
  ListTypeMenuUiRequest,
  StyleEditorPromptRequest,
  StylesMenuUiRequest,
  TableCellMenuUiRequest,
  UiCommandLike,
  UiMenuItem,
  UiMenuRequest,
} from './ui-host.types';

/** Minimal subscribable mimicking an Angular `output()` for fake instances. */
interface FakeOutput<T> {
  subscribe: (fn: (value: T) => void) => { unsubscribe: () => void };
  emit: (value: T) => void;
}

/**
 * Build a fake output the service can subscribe to.
 * @returns A subscribable/emit pair.
 */
function fakeOutput<T>(): FakeOutput<T> {
  const subs: Array<(value: T) => void> = [];
  return {
    subscribe: (fn) => {
      subs.push(fn);
      return {
        unsubscribe: () => {
          const index = subs.indexOf(fn);
          if (index >= 0) {
            subs.splice(index, 1);
          }
        },
      };
    },
    emit: (value) => subs.forEach((fn) => fn(value)),
  };
}

/** Component instance shape carrying every output the service listens to. */
interface FakeInstance {
  itemSelected: FakeOutput<UiMenuItem>;
  secondaryAction: FakeOutput<SecondaryActionEvent>;
  openLink: FakeOutput<void>;
  editLink: FakeOutput<void>;
  removeLink: FakeOutput<void>;
  cancelTooltip: FakeOutput<void>;
  activate: FakeOutput<HTMLElement>;
  resizing: FakeOutput<{ width: number; height: number }>;
  dismissRequested: FakeOutput<void>;
}

/** Recorded fake ComponentRef plus the data passed at creation. */
interface FakeRef {
  component: Type<unknown>;
  hostEl: HTMLElement;
  inputs: Record<string, unknown>;
  instance: FakeInstance;
  setInput: ReturnType<typeof vi.fn>;
  changeDetectorRef: { detectChanges: ReturnType<typeof vi.fn> };
  destroy: ReturnType<typeof vi.fn>;
}

/**
 * Build a fake instance exposing every output the host service subscribes
 * to regardless of which component type was mounted.
 * @returns The fake component instance.
 */
function makeInstance(): FakeInstance {
  return {
    itemSelected: fakeOutput<UiMenuItem>(),
    secondaryAction: fakeOutput<SecondaryActionEvent>(),
    openLink: fakeOutput<void>(),
    editLink: fakeOutput<void>(),
    removeLink: fakeOutput<void>(),
    cancelTooltip: fakeOutput<void>(),
    activate: fakeOutput<HTMLElement>(),
    resizing: fakeOutput<{ width: number; height: number }>(),
    dismissRequested: fakeOutput<void>(),
  };
}

/**
 * Create an element whose bounding rect is fixed for positioning tests.
 * @param rect - The rect fields to report.
 * @returns The anchor element.
 */
function anchorAt(rect: Partial<DOMRect>): HTMLElement {
  const el = document.createElement('div');
  const base: DOMRect = {
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  };
  el.getBoundingClientRect = () => ({ ...base, ...rect });
  return el;
}

describe('LicitUiHostService', () => {
  let service: LicitUiHostService;
  let refs: FakeRef[];
  let createComponent: ReturnType<typeof vi.fn>;
  let dialogResult: unknown;
  let dialogOpen: ReturnType<typeof vi.fn>;

  /**
   * The most recently created fake ref.
   * @returns The last fake ComponentRef record.
   */
  function lastRef(): FakeRef {
    return refs[refs.length - 1];
  }

  /**
   * Dispatch a pointerdown at the document level from the given target.
   * @param target - The event target.
   */
  function pointerDown(target: EventTarget): void {
    const event = new MouseEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
    });
    target.dispatchEvent(event);
  }

  beforeEach(async () => {
    refs = [];
    dialogResult = undefined;
    createComponent = vi.fn(
      (
        component: Type<unknown>,
        hostElement: Element,
        data: Record<string, unknown> = {}
      ) => {
        const ref: FakeRef = {
          component,
          hostEl: hostElement as HTMLElement,
          inputs: data,
          instance: makeInstance(),
          setInput: vi.fn(),
          changeDetectorRef: { detectChanges: vi.fn() },
          destroy: vi.fn(),
        };
        refs.push(ref);
        return ref as unknown as ComponentRef<unknown>;
      }
    );
    dialogOpen = vi.fn(() => ({ afterClosed: () => of(dialogResult) }));

    await TestBed.configureTestingModule({
      providers: [
        LicitUiHostService,
        {
          provide: DynamicComponentService,
          useValue: {
            createComponent,
            // Fake refs expose a `setInput` spy — forward entries so the
            // tests can keep asserting which inputs were pushed.
            setInputs: (
              ref: { setInput: (k: string, v: unknown) => void },
              data: Record<string, unknown>
            ) =>
              Object.entries(data).forEach(([key, value]) =>
                ref.setInput(key, value)
              ),
          },
        },
        { provide: MatDialog, useValue: { open: dialogOpen } },
      ],
    }).compileComponents();

    service = TestBed.inject(LicitUiHostService);
  });

  afterEach(() => {
    service.destroyAllSurfaces();
    document.body.innerHTML = '';
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should remember the runtime via setRuntime', () => {
    const runtime = {} as EditorRuntime;
    service.setRuntime(runtime);
    expect(service['runtime']).toBe(runtime);
    service.setRuntime(undefined);
    expect(service['runtime']).toBeUndefined();
  });

  // ------------------------------------------------------------------
  // Anchored surfaces
  // ------------------------------------------------------------------

  describe('openFloatingMenu', () => {
    /**
     * Build a floating menu request.
     * @param overrides - Partial request overrides.
     * @returns The request.
     */
    function req(
      overrides: Partial<FloatingMenuUiRequest> = {}
    ): FloatingMenuUiRequest {
      return {
        items: [],
        context: {} as FloatingMenuUiRequest['context'],
        isReadonly: false,
        onClose: vi.fn(),
        ...overrides,
      };
    }

    it('should filter hidden items when readonly', () => {
      const items: FloatingMenuUiRequest['items'] = [
        { label: 'Hidden', onClick: vi.fn() },
        { label: 'Shown', onClick: vi.fn(), showInReadOnly: true },
      ];
      service.openFloatingMenu(
        req({ items, isReadonly: true, anchor: anchorAt({}) })
      );
      expect(lastRef().component).toBe(LicitContextMenuComponent);
      const passed = lastRef().inputs.items as UiMenuItem[];
      expect(passed.length).toBe(1);
      expect(passed[0].label).toBe('Shown');
      expect(lastRef().inputs.ariaLabel).toBe('Insert menu');
    });

    it('should keep all items and map disabled state when editable', () => {
      const items: FloatingMenuUiRequest['items'] = [
        { label: 'A', onClick: vi.fn(), isEnabled: () => false },
        { label: 'B', onClick: vi.fn(), isEnabled: () => true },
        { label: 'C', onClick: vi.fn() },
      ];
      service.openFloatingMenu(req({ items }));
      const passed = lastRef().inputs.items as UiMenuItem[];
      expect(passed.map((i) => i.disabled)).toEqual([true, false, false]);
    });

    it('should invoke the feature item with the request context on select', () => {
      const onClick = vi.fn();
      const onClose = vi.fn();
      const context = { marker: true } as unknown as FloatingMenuUiRequest['context'];
      service.openFloatingMenu(
        req({
          items: [{ id: 'i1', label: 'Item', onClick }],
          context,
          onClose,
        })
      );
      const passed = lastRef().inputs.items as UiMenuItem[];
      lastRef().instance.itemSelected.emit(passed[0]);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClick).toHaveBeenCalledWith(context);
    });
  });

  describe('mountFloatingMenu', () => {
    /**
     * Build an embedded floating-menu mount request.
     * @param overrides - Partial request overrides.
     * @returns The mount request.
     */
    function mountReq(
      overrides: Partial<FloatingMenuMountUiRequest> = {}
    ): FloatingMenuMountUiRequest {
      return {
        element: document.createElement('div'),
        items: [],
        context: {} as FloatingMenuMountUiRequest['context'],
        isReadonly: false,
        ...overrides,
      };
    }

    it('should mount the context menu inside the supplied shell element', () => {
      const req = mountReq({
        items: [{ label: 'Item', onClick: vi.fn() }],
      });

      service.mountFloatingMenu(req);

      expect(lastRef().component).toBe(LicitContextMenuComponent);
      expect(req.element.contains(lastRef().hostEl)).toBe(true);
      expect(lastRef().inputs.ariaLabel).toBe('Insert menu');
    });

    it('should adapt nested floating-menu items recursively', () => {
      const context = { marker: true } as unknown as FloatingMenuMountUiRequest['context'];
      const childClick = vi.fn();
      service.mountFloatingMenu(
        mountReq({
          context,
          items: [
            {
              label: 'Parent',
              items: [
                {
                  label: 'Child',
                  onClick: childClick,
                  isEnabled: () => false,
                },
              ],
            },
          ],
        })
      );

      const passed = lastRef().inputs.items as UiMenuItem[];
      expect(passed[0].label).toBe('Parent');
      expect(passed[0].onClick).toBeUndefined();
      expect(passed[0].items?.[0].label).toBe('Child');
      expect(passed[0].items?.[0].disabled).toBe(true);
      passed[0].items?.[0].onClick?.();
      expect(childClick).toHaveBeenCalledWith(context);
    });

    it('should destroy the embedded component when a leaf item is selected', () => {
      const onClick = vi.fn();
      const req = mountReq({
        items: [{ label: 'Item', onClick }],
      });
      service.mountFloatingMenu(req);
      const ref = lastRef();
      const passed = ref.inputs.items as UiMenuItem[];

      ref.instance.itemSelected.emit(passed[0]);

      expect(ref.destroy).toHaveBeenCalledTimes(1);
      expect(req.element.children.length).toBe(0);
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('openCapcoMenu', () => {
    it('should mount the context menu with the CAPCO aria label', () => {
      const onSecondary = vi.fn();
      const request: CapcoMenuUiRequest = {
        contextPos: { x: 10, y: 10 },
        items: [
          { label: 'Entry', onClick: vi.fn(), onSecondaryAction: onSecondary },
        ],
        onClose: vi.fn(),
      };
      service.openCapcoMenu(request);
      expect(lastRef().inputs.ariaLabel).toBe('CAPCO menu');
      const passed = lastRef().inputs.items as UiMenuItem[];
      lastRef().instance.secondaryAction.emit({
        item: passed[0],
        anchor: null,
      });
      expect(onSecondary).toHaveBeenCalledTimes(1);
    });
  });

  describe('openLinkTooltip', () => {
    /**
     * Build a link tooltip request.
     * @returns The request and spies.
     */
    function req(): LinkTooltipUiRequest & {
      spies: Record<string, ReturnType<typeof vi.fn>>;
    } {
      const view = { view: true } as unknown as EditorView;
      const spies: Record<string, ReturnType<typeof vi.fn>> = {
        onEdit: vi.fn(),
        onRemove: vi.fn(),
        onOpen: vi.fn(),
        onCancel: vi.fn(),
        onClose: vi.fn(),
      };
      return {
        anchor: anchorAt({ top: 100, bottom: 110 }),
        href: 'https://example.com',
        editorView: view,
        ...spies,
        spies,
      } as LinkTooltipUiRequest & {
        spies: Record<string, ReturnType<typeof vi.fn>>;
      };
    }

    it('should mount the tooltip with the href input', () => {
      const request = req();
      service.openLinkTooltip(request);
      expect(lastRef().component).toBe(LicitLinkTooltipComponent);
      expect(lastRef().inputs.href).toBe('https://example.com');
    });

    it('should call onOpen without closing on openLink', () => {
      const request = req();
      service.openLinkTooltip(request);
      lastRef().instance.openLink.emit();
      expect(request.onOpen).toHaveBeenCalledWith(request.editorView);
      expect(request.onClose).not.toHaveBeenCalled();
    });

    it('should call onEdit and close on editLink', () => {
      const request = req();
      service.openLinkTooltip(request);
      lastRef().instance.editLink.emit();
      expect(request.onEdit).toHaveBeenCalledWith(request.editorView);
      expect(request.onClose).toHaveBeenCalledTimes(1);
    });

    it('should call onRemove and close on removeLink', () => {
      const request = req();
      service.openLinkTooltip(request);
      lastRef().instance.removeLink.emit();
      expect(request.onRemove).toHaveBeenCalledWith(request.editorView);
      expect(request.onClose).toHaveBeenCalledTimes(1);
    });

    it('should cancel on cancelTooltip', () => {
      const request = req();
      service.openLinkTooltip(request);
      lastRef().instance.cancelTooltip.emit();
      expect(request.onCancel).toHaveBeenCalledWith(request.editorView);
      expect(request.onClose).toHaveBeenCalledTimes(1);
    });

    it('should treat an outside pointerdown as a cancel', () => {
      const request = req();
      service.openLinkTooltip(request);
      pointerDown(document.body);
      expect(request.onCancel).toHaveBeenCalledWith(request.editorView);
      expect(request.onClose).toHaveBeenCalledTimes(1);
    });

    it('should ignore a pointerdown inside the surface', () => {
      const request = req();
      service.openLinkTooltip(request);
      const inside = document.createElement('span');
      lastRef().hostEl.appendChild(inside);
      pointerDown(inside);
      expect(request.onCancel).not.toHaveBeenCalled();
      expect(request.onClose).not.toHaveBeenCalled();
    });

    it('should cancel on Escape', () => {
      const request = req();
      service.openLinkTooltip(request);
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape' })
      );
      expect(request.onCancel).toHaveBeenCalledWith(request.editorView);
    });

    it('should ignore non-Escape keys', () => {
      const request = req();
      service.openLinkTooltip(request);
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter' })
      );
      expect(request.onCancel).not.toHaveBeenCalled();
    });
  });

  describe('openCitationSubMenu', () => {
    it('should render edit/remove items disabled when not editable', () => {
      const request: CitationSubMenuUiRequest = {
        anchor: anchorAt({}),
        href: 'x',
        editable: false,
        onEdit: vi.fn(),
        onRemove: vi.fn(),
        onCancel: vi.fn(),
        onMouseOut: vi.fn(),
      };
      service.openCitationSubMenu(request);
      const passed = lastRef().inputs.items as UiMenuItem[];
      expect(passed.map((i) => i.disabled)).toEqual([true, true]);
      expect(lastRef().inputs.ariaLabel).toBe('Citation menu');
    });

    it('should invoke onEdit/onRemove and cancel on mouseleave', () => {
      const request: CitationSubMenuUiRequest = {
        anchor: anchorAt({}),
        href: 'x',
        editable: true,
        onEdit: vi.fn(),
        onRemove: vi.fn(),
        onCancel: vi.fn(),
        onMouseOut: vi.fn(),
      };
      service.openCitationSubMenu(request);
      const passed = lastRef().inputs.items as UiMenuItem[];
      lastRef().instance.itemSelected.emit(passed[0]);
      expect(request.onEdit).toHaveBeenCalledTimes(1);
      expect(request.onCancel).toHaveBeenCalledTimes(1);

      service.openCitationSubMenu(request);
      const hostEl = lastRef().hostEl;
      hostEl.dispatchEvent(new Event('mouseleave'));
      expect(request.onMouseOut).toHaveBeenCalledTimes(1);
      expect(request.onCancel).toHaveBeenCalledTimes(2);
    });
  });

  describe('openInfoSubMenu', () => {
    it('should invoke onMouseOut and close on mouseleave', () => {
      const request: InfoSubMenuUiRequest = {
        anchor: anchorAt({}),
        editorView: {} as EditorView,
        onEdit: vi.fn(),
        onRemove: vi.fn(),
        onMouseOut: vi.fn(),
      };
      service.openInfoSubMenu(request);
      const passed = lastRef().inputs.items as UiMenuItem[];
      expect(passed.map((i) => i.label)).toEqual([
        'Edit info icon',
        'Remove info icon',
      ]);
      lastRef().hostEl.dispatchEvent(new Event('mouseleave'));
      expect(request.onMouseOut).toHaveBeenCalledTimes(1);
    });

    it('should invoke onRemove from the menu item', () => {
      const request: InfoSubMenuUiRequest = {
        anchor: anchorAt({}),
        editorView: {} as EditorView,
        onEdit: vi.fn(),
        onRemove: vi.fn(),
      };
      service.openInfoSubMenu(request);
      const passed = lastRef().inputs.items as UiMenuItem[];
      lastRef().instance.itemSelected.emit(passed[1]);
      expect(request.onRemove).toHaveBeenCalledTimes(1);
    });
  });

  describe('simple menus', () => {
    it('should pass the active style to openStylesMenu', () => {
      const request: StylesMenuUiRequest = {
        anchor: anchorAt({}),
        items: [{ label: 'S' }],
        activeStyleName: 'Heading 1',
        onClose: vi.fn(),
      };
      service.openStylesMenu(request);
      expect(lastRef().inputs.activeId).toBe('Heading 1');
      expect(lastRef().inputs.ariaLabel).toBe('Styles menu');
    });

    it('should pass the active type to openListTypeMenu', () => {
      const request: ListTypeMenuUiRequest = {
        anchor: anchorAt({}),
        items: [{ label: 'L' }],
        active: 'upper-roman',
        onClose: vi.fn(),
      };
      service.openListTypeMenu(request);
      expect(lastRef().inputs.activeId).toBe('upper-roman');
      expect(lastRef().inputs.ariaLabel).toBe('List type menu');
    });

    it('should mount a generic menu for openMenu', () => {
      const request: UiMenuRequest = {
        anchor: anchorAt({}),
        items: [{ label: 'G' }],
        onClose: vi.fn(),
      };
      const handle = service.openMenu(request);
      expect(lastRef().inputs.ariaLabel).toBe('Menu');
      handle.update?.({ items: [] });
      expect(lastRef().setInput).toHaveBeenCalledWith('items', []);
      handle.update?.(42);
      expect(lastRef().setInput).toHaveBeenCalledTimes(1);
      handle.close();
      expect(request.onClose).toHaveBeenCalledTimes(1);
      // Second close is a no-op.
      handle.close();
      expect(request.onClose).toHaveBeenCalledTimes(1);
      // destroy after close is also a no-op.
      handle.destroy?.();
      expect(request.onClose).toHaveBeenCalledTimes(1);
    });

    it('should close silently on destroy', () => {
      const request: UiMenuRequest = {
        contextPos: { x: 5, y: 5 },
        items: [{ label: 'G' }],
        onClose: vi.fn(),
      };
      const handle = service.openMenu(request);
      handle.destroy?.();
      expect(request.onClose).not.toHaveBeenCalled();
    });
  });

  describe('openTableCellMenu', () => {
    /**
     * Build a table cell menu request.
     * @returns The request, view and command spies.
     */
    function setup(): {
      request: TableCellMenuUiRequest;
      execute: ReturnType<typeof vi.fn>;
      dispatch: ReturnType<typeof vi.fn>;
      state: object;
    } {
      const state = {};
      const dispatch = vi.fn();
      const view = { state, dispatch } as unknown as EditorView;
      const execute = vi.fn();
      const request: TableCellMenuUiRequest = {
        anchor: anchorAt({ top: 20, right: 300 }),
        editorView: view,
        editorState: state as TableCellMenuUiRequest['editorState'],
        commandGroups: [
          {
            Disabled: { isEnabled: () => false, execute },
            Enabled: { isEnabled: () => true, execute },
            Optional: { execute },
          },
        ],
        onClose: vi.fn(),
      };
      return { request, execute, dispatch, state };
    }

    it('should mount a node-handle trigger positioned at the anchor', () => {
      const { request } = setup();
      service.openTableCellMenu(request);
      expect(lastRef().component).toBe(LicitNodeHandleComponent);
      expect(lastRef().inputs).toEqual({
        label: 'Table options',
        icon: 'caretDown',
      });
      const hostEl = lastRef().hostEl;
      expect(hostEl.style.position).toBe('fixed');
      expect(hostEl.style.top).toBe('22px');
    });

    it('should open the command menu on activate and run the command', () => {
      const { request, execute, dispatch, state } = setup();
      const handle = service.openTableCellMenu(request);

      const handleRef = lastRef();
      handleRef.instance.activate.emit(document.createElement('div'));

      const menuRef = lastRef();
      expect(menuRef.component).toBe(LicitContextMenuComponent);
      const items = menuRef.inputs.items as UiMenuItem[];
      expect(items.map((i) => i.label)).toEqual([
        'Disabled',
        'Enabled',
        'Optional',
      ]);
      expect(items.map((i) => i.disabled)).toEqual([true, false, false]);

      menuRef.instance.itemSelected.emit(items[1]);
      expect(execute).toHaveBeenCalledWith(
        state,
        expect.any(Function),
        request.editorView,
        undefined
      );
      // The dispatch callback forwards transactions to the view.
      const dispatchArg = execute.mock.calls[0][1] as (tr: unknown) => void;
      dispatchArg({ tr: 1 });
      expect(dispatch).toHaveBeenCalledWith({ tr: 1 });
      // The outer request onClose fires when the trigger handle closes.
      expect(request.onClose).not.toHaveBeenCalled();
      handle.close();
      expect(request.onClose).toHaveBeenCalledTimes(1);
    });

    it('should preserve nested command groups as submenu items', () => {
      const { request, execute } = setup();
      const nestedCommand = {
        execute: execute as NonNullable<UiCommandLike['execute']>,
      };
      request.commandGroups = [
        {
          'Rotate Text': [
            {
              'Reset Text Rotation': nestedCommand,
              'Rotate Text 90° Clockwise': nestedCommand,
            },
          ],
        },
      ];
      service.openTableCellMenu(request);
      lastRef().instance.activate.emit(document.createElement('div'));

      const menuRef = lastRef();
      const items = menuRef.inputs.items as UiMenuItem[];
      expect(items).toHaveLength(1);
      expect(items[0].label).toBe('Rotate Text');
      expect(items[0].onClick).toBeUndefined();
      expect(items[0].items?.map((item) => item.label)).toEqual([
        'Reset Text Rotation',
        'Rotate Text 90° Clockwise',
      ]);

      items[0].items?.[0].onClick?.();
      expect(execute).toHaveBeenCalledTimes(1);
    });

    it('should call onClose when the trigger handle closes', () => {
      const { request } = setup();
      const handle = service.openTableCellMenu(request);
      handle.close();
      expect(request.onClose).toHaveBeenCalledTimes(1);
      expect(lastRef().destroy).toHaveBeenCalled();
    });
  });

  describe('attachNodeHandle', () => {
    it('should mount the handle into the container and report activations', () => {
      const container = document.createElement('div');
      const onTrigger = vi.fn();
      const handle = service.attachNodeHandle({
        container,
        label: 'Options',
        icon: 'caretDown',
        onTrigger,
      });

      expect(lastRef().component).toBe(LicitNodeHandleComponent);
      expect(lastRef().hostEl).toBe(container);
      expect(lastRef().inputs).toEqual({
        label: 'Options',
        icon: 'caretDown',
      });

      const anchor = document.createElement('div');
      lastRef().instance.activate.emit(anchor);
      expect(onTrigger).toHaveBeenCalledWith(anchor);

      handle.update?.({ label: 'New' });
      expect(lastRef().setInput).toHaveBeenCalledWith('label', 'New');

      handle.close();
      expect(lastRef().destroy).toHaveBeenCalledTimes(1);
      handle.close();
      expect(lastRef().destroy).toHaveBeenCalledTimes(1);
    });

    it('should destroy via the destroy alias', () => {
      const handle = service.attachNodeHandle({
        container: document.createElement('div'),
        onTrigger: vi.fn(),
      });
      handle.destroy?.();
      expect(lastRef().destroy).toHaveBeenCalledTimes(1);
    });
  });

  describe('attachResizeBox', () => {
    it('should mount the box, force relative positioning and forward resizes', () => {
      const container = document.createElement('div');
      const onResize = vi.fn();
      const onClose = vi.fn();
      const handle = service.attachResizeBox({
        container,
        width: 200,
        height: 100,
        onResize,
        onClose,
      });

      expect(container.style.position).toBe('relative');
      expect(lastRef().component).toBe(LicitResizeBoxComponent);
      expect(lastRef().inputs).toEqual({
        width: 200,
        height: 100,
        minWidth: 20,
        minHeight: 20,
      });

      lastRef().instance.resizing.emit({ width: 220, height: 110 });
      expect(onResize).toHaveBeenCalledWith({ width: 220, height: 110 });

      const hostEl = lastRef().hostEl;
      handle.close();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(container.style.position).toBe('');
      expect(hostEl.parentElement).toBeNull();
      // Idempotent.
      handle.close();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should keep a non-static position and pass through min sizes', () => {
      const container = document.createElement('div');
      container.style.position = 'absolute';
      const handle = service.attachResizeBox({
        container,
        width: 50,
        height: 50,
        minWidth: 10,
        minHeight: 5,
        onResize: vi.fn(),
        onClose: vi.fn(),
      });
      expect(lastRef().inputs.minWidth).toBe(10);
      expect(lastRef().inputs.minHeight).toBe(5);
      handle.destroy?.();
      expect(container.style.position).toBe('absolute');
    });

    it('should close when the decoration requests dismissal', () => {
      const onClose = vi.fn();
      service.attachResizeBox({
        container: document.createElement('div'),
        width: 10,
        height: 10,
        onResize: vi.fn(),
        onClose,
      });
      lastRef().instance.dismissRequested.emit();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should forward update props to inputs', () => {
      const handle = service.attachResizeBox({
        container: document.createElement('div'),
        width: 10,
        height: 10,
        onResize: vi.fn(),
        onClose: vi.fn(),
      });
      handle.update?.({ width: 30 });
      expect(lastRef().setInput).toHaveBeenCalledWith('width', 30);
    });
  });

  describe('positioning and dismissal', () => {
    it('should position at contextPos when no anchor is provided', () => {
      service.openMenu({
        contextPos: { x: 40, y: 50 },
        items: [{ label: 'x' }],
        onClose: vi.fn(),
      });
      const hostEl = lastRef().hostEl;
      // Viewport size is 0 in jsdom, so x is clamped to the margin.
      expect(hostEl.style.left).toBe('8px');
      expect(hostEl.style.top).toBe('50px');
    });

    it('should fall back to the origin without anchor or contextPos', () => {
      service.openMenu({ items: [{ label: 'x' }], onClose: vi.fn() });
      expect(lastRef().hostEl.style.top).toBe('8px');
    });

    it('should position below an anchor and clamp to the viewport', () => {
      service.openMenu({
        anchor: anchorAt({ left: 500, top: 100, bottom: 120 }),
        items: [{ label: 'x' }],
        onClose: vi.fn(),
      });
      const hostEl = lastRef().hostEl;
      expect(hostEl.style.left).toBe('8px');
      // below (122) does not fit a zero-height viewport → clamped above.
      expect(hostEl.style.top).toBe('98px');
    });

    it('should honor preferAbove when space allows', () => {
      service.openLinkTooltip({
        anchor: anchorAt({ top: 100, bottom: 110 }),
        href: 'h',
        onEdit: vi.fn(),
        onRemove: vi.fn(),
        onOpen: vi.fn(),
        onCancel: vi.fn(),
        onClose: vi.fn(),
        editorView: {} as EditorView,
      });
      expect(lastRef().hostEl.style.top).toBe('98px');
    });

    it('should fall back below for preferAbove without room', () => {
      service.openLinkTooltip({
        anchor: anchorAt({ top: 2, bottom: 12 }),
        href: 'h',
        onEdit: vi.fn(),
        onRemove: vi.fn(),
        onOpen: vi.fn(),
        onCancel: vi.fn(),
        onClose: vi.fn(),
        editorView: {} as EditorView,
      });
      expect(lastRef().hostEl.style.top).toBe('14px');
    });
  });

  describe('destroyAllSurfaces', () => {
    it('should tear down every mounted surface', () => {
      service.openMenu({ items: [{ label: 'a' }], onClose: vi.fn() });
      service.openMenu({ items: [{ label: 'b' }], onClose: vi.fn() });
      const hostEls = refs.map((r) => r.hostEl);
      service.destroyAllSurfaces();
      hostEls.forEach((el) => expect(el.parentElement).toBeNull());
      refs.forEach((r) => expect(r.destroy).toHaveBeenCalled());
      // Idempotent on an empty set.
      service.destroyAllSurfaces();
    });
  });

  // ------------------------------------------------------------------
  // Prompts
  // ------------------------------------------------------------------

  describe('prompts', () => {
    /**
     * Assert the last MatDialog.open call used the component, data and
     * optional width.
     * @param component - The expected dialog component.
     * @param data - The expected dialog data.
     * @param width - The expected dialog width.
     */
    function verifyDialog(
      component: Type<unknown>,
      data: unknown,
      width?: string,
      maxWidth = 'calc(100vw - 32px)'
    ): void {
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      const [opened, config] = dialogOpen.mock.calls[0] as [
        Type<unknown>,
        Record<string, unknown>,
      ];
      expect(opened).toBe(component);
      expect(config.data).toEqual(data);
      expect(config.maxWidth).toBe(maxWidth);
      expect(config.autoFocus).toBe(false);
      expect(config.restoreFocus).toBe(false);
      if (width) {
        expect(config.width).toBe(width);
      } else {
        expect(config.width).toBeUndefined();
      }
    }

    it('should open the color prompt', async () => {
      dialogResult = { color: '#fff' };
      const req: ColorPromptRequest = { variant: 'highlight' };
      const result = await service.promptColor(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitColorPromptComponent, req);
      expect(result).toEqual({ color: '#fff' });
    });

    it('should open the table grid prompt', async () => {
      const req = {};
      await service.promptTableGrid(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitTableGridPromptComponent, req);
    });

    it('should open the doc layout prompt at 480px', async () => {
      const req = { initialValue: { width: 612 } };
      await service.promptDocLayout(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitDocLayoutPromptComponent, req, '480px');
    });

    it('should open the image url prompt', async () => {
      const req = { src: 's' };
      await service.promptImageUrl(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitImageUrlPromptComponent, req);
    });

    it('should open the inline image prompt', async () => {
      const req = { width: 10 };
      await service.promptImageInline(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitImageInlinePromptComponent, req);
    });

    it('should open the size-fit prompt', async () => {
      const req = { width: 1, height: 2 };
      await service.promptImageSizeFit(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitImageSizeFitPromptComponent, req);
    });

    it('should open the video prompt', async () => {
      const req = { id: 'v' };
      await service.promptVideo(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitVideoPromptComponent, req);
    });

    it('should open the crop prompt at 640px', async () => {
      const req = { src: 's' };
      await service.promptImageCrop(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitImageCropPromptComponent, req, '640px');
    });

    it('should open the style editor prompt at 760px', async () => {
      const req: StyleEditorPromptRequest = { mode: 'create' };
      await service.promptStyleEditor(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitStyleEditorPromptComponent, req, '760px');
    });

    it('should open the json editor prompt at 560px', async () => {
      const req = { json: {} };
      await service.promptJsonEditor(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitJsonEditorPromptComponent, req, '560px');
    });

    it('should open the citation prompt at 560px', async () => {
      const req: CitationPromptRequest = {
        mode: 'create',
        editorView: {} as EditorView,
      };
      await service.promptCitation(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(
        LicitCitationPromptComponent,
        req,
        '75vw',
        'min(1000px, calc(100vw - 32px))'
      );
    });

    it('should wrap the request for the citation search prompt', async () => {
      const req = { editorView: {} as EditorView };
      await service.promptCitationSearch(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitCitationSearchPromptComponent, { req }, '480px');
    });

    it('should open the info icon prompt at 520px', async () => {
      const req: InfoIconPromptRequest = {
        mode: 'create',
        editorView: {} as EditorView,
      };
      await service.promptInfoIcon(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitInfoIconPromptComponent, req, '520px');
    });

    it('should open the table style prompt at 560px', async () => {
      const req = { styles: [] };
      await service.promptTableStyle(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitTableStylePromptComponent, req, '560px');
    });

    it('should open the alert prompt', async () => {
      dialogResult = true;
      const req = { title: 't' };
      const result = await service.promptAlert(req);
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      verifyDialog(LicitAlertPromptComponent, req);
      expect(result).toBe(true);
    });
  });

  describe('promptImageUpload', () => {
    it('should pass upload config to the upload prompt', async () => {
      dialogResult = undefined;
      await service.promptImageUpload({ anchor: null });
      const [, config] = dialogOpen.mock.calls[0] as [
        Type<unknown>,
        { data: Record<string, unknown> },
      ];
      expect(dialogOpen.mock.calls[0][0]).toBe(LicitUploadPromptComponent);
      expect(config.data).toEqual({
        title: 'Upload Image',
        label: 'Image file',
        accept: 'image/*',
        anchor: null,
      });
    });

    it('should resolve undefined when the dialog does not return a File', async () => {
      dialogResult = 'not-a-file';
      expect(await service.promptImageUpload({})).toBeUndefined();
    });

    it('should delegate to runtime.uploadImage when available', async () => {
      const file = new File(['x'], 'pic.png');
      dialogResult = file;
      const uploadImage = vi.fn().mockResolvedValue({ src: 'https://x' });
      service.setRuntime({ uploadImage });
      const result = await service.promptImageUpload({});
      expect(uploadImage).toHaveBeenCalledWith(file);
      expect(result).toEqual({ src: 'https://x' });
    });

    it('should fall back to a data URL image without a runtime', async () => {
      const file = new File(['hello'], 'pic.png', { type: 'image/png' });
      dialogResult = file;
      const result = (await service.promptImageUpload({})) as {
        src: string;
        alt: string;
      };
      expect(result.src).toContain('data:image/png;base64,');
      expect(result.alt).toBe('pic.png');
    });

    it('should reject when the file cannot be read', async () => {
      const file = new File(['x'], 'pic.png');
      dialogResult = file;
      const OriginalFileReader = globalThis.FileReader;
      class FailingReader {
        public result: unknown = null;
        private listeners: Record<string, Array<() => void>> = {};
        public addEventListener(type: string, fn: () => void): void {
          (this.listeners[type] ??= []).push(fn);
        }
        public readAsDataURL(): void {
          this.listeners.error?.forEach((fn) => fn());
        }
      }
      vi.stubGlobal('FileReader', FailingReader);
      await expect(service.promptImageUpload({})).rejects.toThrow(
        'Failed to read file'
      );
      vi.stubGlobal('FileReader', OriginalFileReader);
    });

    it('should reject when the read result is not a string', async () => {
      const file = new File(['x'], 'pic.png');
      dialogResult = file;
      class WeirdReader {
        public result: unknown = null;
        private listeners: Record<string, Array<() => void>> = {};
        public addEventListener(type: string, fn: () => void): void {
          (this.listeners[type] ??= []).push(fn);
        }
        public readAsDataURL(): void {
          this.listeners.load?.forEach((fn) => fn());
        }
      }
      vi.stubGlobal('FileReader', WeirdReader);
      await expect(service.promptImageUpload({})).rejects.toThrow(
        'Failed to read file'
      );
      vi.unstubAllGlobals();
    });
  });

  describe('promptVideoUpload', () => {
    it('should pass video config to the upload prompt', async () => {
      dialogResult = undefined;
      await service.promptVideoUpload({});
      const [component, config] = dialogOpen.mock.calls[0] as [
        Type<unknown>,
        { data: Record<string, unknown> },
      ];
      expect(component).toBe(LicitUploadPromptComponent);
      expect(config.data).toEqual({
        title: 'Upload Video',
        label: 'Video file',
        accept: 'video/*',
      });
    });

    it('should resolve undefined when the dialog does not return a File', async () => {
      dialogResult = 42;
      expect(await service.promptVideoUpload({})).toBeUndefined();
    });

    it('should delegate to runtime.uploadVideo when available', async () => {
      const file = new File(['x'], 'movie.mp4');
      dialogResult = file;
      const uploadVideo = vi.fn().mockResolvedValue({ src: 'https://v' });
      service.setRuntime({ uploadVideo });
      const result = await service.promptVideoUpload({});
      expect(uploadVideo).toHaveBeenCalledWith(file);
      expect(result).toEqual({ src: 'https://v' });
    });

    it('should fall back to an object URL without a runtime', async () => {
      const file = new File(['x'], 'movie.mp4');
      dialogResult = file;
      const url = URL as unknown as Record<string, unknown>;
      const original = url.createObjectURL;
      url.createObjectURL = vi.fn(() => 'blob:mock');
      try {
        const result = await service.promptVideoUpload({});
        expect(result).toEqual({ src: 'blob:mock' });
      } finally {
        url.createObjectURL = original;
      }
    });
  });
});
