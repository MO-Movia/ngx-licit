/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { LicitContextMenuComponent } from './context-menu.component';
import type { SecondaryActionEvent } from './context-menu.component';
import type { UiMenuItem } from '../ui-host.types';

describe('LicitContextMenuComponent', () => {
  let fixture: ComponentFixture<LicitContextMenuComponent>;
  let component: LicitContextMenuComponent;

  /**
   * Create the component with the given items and optional inputs.
   * @param items - Menu items to render.
   * @param activeId - Optional active item id/label.
   * @param ariaLabel - Optional aria label.
   */
  function create(
    items: UiMenuItem[],
    activeId?: string,
    ariaLabel?: string,
    searchable?: boolean
  ): void {
    fixture = TestBed.createComponent(LicitContextMenuComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('items', items);
    if (activeId !== undefined) {
      fixture.componentRef.setInput('activeId', activeId);
    }
    if (ariaLabel !== undefined) {
      fixture.componentRef.setInput('ariaLabel', ariaLabel);
    }
    if (searchable !== undefined) {
      fixture.componentRef.setInput('searchable', searchable);
    }
    fixture.detectChanges();
  }

  /**
   * Query the rendered menu item buttons.
   * @returns The rendered menuitem buttons.
   */
  function buttons(): NodeListOf<HTMLButtonElement> {
    return (fixture.nativeElement as HTMLElement).querySelectorAll(
      'button.licit-context-menu__item'
    );
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LicitContextMenuComponent],
    }).compileComponents();
  });

  it('should create with defaults', () => {
    create([]);
    expect(component).toBeTruthy();
    const ul = fixture.nativeElement.querySelector('ul');
    expect(ul.getAttribute('aria-label')).toBe('Menu');
  });

  it('should render items and apply the aria label', () => {
    create(
      [
        { id: 'a', label: 'Alpha' },
        { id: 'b', label: 'Beta' },
      ],
      undefined,
      'Custom menu'
    );
    expect(buttons().length).toBe(2);
    const ul = fixture.nativeElement.querySelector('ul');
    expect(ul.getAttribute('aria-label')).toBe('Custom menu');
  });

  it('should emit itemSelected when an enabled item is clicked', () => {
    const items: UiMenuItem[] = [{ id: 'a', label: 'Alpha' }];
    create(items);
    const emitted: UiMenuItem[] = [];
    component.itemSelected.subscribe((item) => emitted.push(item));

    buttons()[0].click();

    expect(emitted).toEqual([items[0]]);
  });

  it('should not emit when select is called on a disabled item', () => {
    const items: UiMenuItem[] = [{ id: 'a', label: 'Alpha', disabled: true }];
    create(items);
    const emitted: UiMenuItem[] = [];
    component.itemSelected.subscribe((item) => emitted.push(item));

    component['select'](items[0]);

    expect(emitted.length).toBe(0);
    expect(buttons()[0].disabled).toBe(true);
  });

  it('should render a separator before flagged items', () => {
    create([
      { label: 'One' },
      { label: 'Two', separatorBefore: true },
    ]);
    const separators = fixture.nativeElement.querySelectorAll(
      'li.licit-context-menu__separator hr'
    );
    expect(separators.length).toBe(1);
  });

  it('should render icon and hint when provided', () => {
    create([{ label: 'Styled', icon: 'format_bold', hint: 'Ctrl+X' }]);
    const icon = fixture.nativeElement.querySelector(
      '.licit-context-menu__icon'
    );
    const hint = fixture.nativeElement.querySelector(
      '.licit-context-menu__hint'
    );
    expect(icon.tagName.toLowerCase()).toBe('mat-icon');
    expect(icon.textContent.trim()).toBe('format_bold');
    expect(hint.textContent).toBe('Ctrl+X');
  });

  it('should render legacy camelCase icons as host CSS classes', () => {
    create([{ label: 'Insert above', icon: 'insertAbove' }]);
    const icon = fixture.nativeElement.querySelector(
      '.licit-context-menu__icon'
    );
    expect(icon.tagName.toLowerCase()).toBe('span');
    expect(icon.className).toContain('insertAbove');
  });

  it('should emit secondaryAction without selecting the item', () => {
    const secondary = vi.fn();
    const items: UiMenuItem[] = [
      { label: 'Removable', onSecondaryAction: secondary },
    ];
    create(items);
    const emitted: SecondaryActionEvent[] = [];
    const selected: UiMenuItem[] = [];
    component.secondaryAction.subscribe((event) => emitted.push(event));
    component.itemSelected.subscribe((item) => selected.push(item));

    const span: HTMLElement = fixture.nativeElement.querySelector(
      '.licit-context-menu__secondary'
    );
    span.click();

    expect(emitted.length).toBe(1);
    expect(emitted[0].item).toEqual(items[0]);
    expect(emitted[0].anchor).toBe(span);
    expect(selected.length).toBe(0);
  });

  it('should emit secondaryAction on Enter keydown', () => {
    const items: UiMenuItem[] = [{ label: 'Removable', onSecondaryAction: vi.fn() }];
    create(items);
    const emitted: SecondaryActionEvent[] = [];
    component.secondaryAction.subscribe((event) => emitted.push(event));

    const span: HTMLElement = fixture.nativeElement.querySelector(
      '.licit-context-menu__secondary'
    );
    span.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(emitted.length).toBe(1);
    expect(emitted[0].item).toEqual(items[0]);
  });

  it('should mark the item matching activeId by id', () => {
    create(
      [
        { id: 'first', label: 'One' },
        { id: 'second', label: 'Two' },
      ],
      'second'
    );
    expect(component['isActive']({ id: 'second', label: 'Two' })).toBe(true);
    expect(component['isActive']({ id: 'first', label: 'One' })).toBe(false);
    const active = fixture.nativeElement.querySelector(
      '.licit-context-menu__item--active'
    );
    expect(active.textContent).toContain('Two');
  });

  it('should mark the item matching activeId by label', () => {
    create([{ label: 'Named' }], 'Named');
    expect(component['isActive']({ label: 'Named' })).toBe(true);
  });

  it('should report inactive when no activeId is set', () => {
    create([{ label: 'Plain' }]);
    expect(component['isActive']({ label: 'Plain' })).toBe(false);
  });

  it('should render all pinned items together in a sticky header', () => {
    create([
      { id: 'clear', label: 'Clear styles', pinned: true },
      { id: 'reset', label: 'Reset numbering', pinned: true },
      { id: 'body', label: 'Body Text' },
    ]);

    const stickyHeader = fixture.nativeElement.querySelector(
      '.licit-context-menu__pinned-group'
    );
    const pinned = fixture.nativeElement.querySelectorAll(
      '.licit-context-menu__pinned-group .licit-context-menu__item--pinned'
    );
    const list = fixture.nativeElement.querySelector('.licit-context-menu');
    expect(pinned.length).toBe(2);
    expect(stickyHeader?.contains(pinned[0])).toBe(true);
    expect(stickyHeader?.contains(pinned[1])).toBe(true);
    expect(pinned[0]?.textContent).toContain('Clear styles');
    expect(pinned[1]?.textContent).toContain('Reset numbering');
    expect(list.classList.contains('licit-context-menu--has-pinned')).toBe(true);
    expect(buttons()[2].classList.contains('licit-context-menu__item--pinned')).toBe(
      false
    );
  });

  it('should open a submenu for child items without selecting the parent', () => {
    const child: UiMenuItem = { id: 'child', label: 'Child action' };
    const parent: UiMenuItem = {
      id: 'parent',
      label: 'Parent action',
      items: [child],
    };
    create([parent, { id: 'sibling', label: 'Sibling' }]);
    const selected: UiMenuItem[] = [];
    component.itemSelected.subscribe((item) => selected.push(item));

    buttons()[0].click();
    fixture.detectChanges();

    const submenu = fixture.nativeElement.querySelector(
      '.licit-context-menu--submenu'
    );
    expect(submenu).not.toBeNull();
    expect(submenu.textContent).toContain('Child action');
    expect(selected.length).toBe(0);
    expect(buttons()[0].getAttribute('aria-haspopup')).toBe('menu');
    expect(buttons()[0].getAttribute('aria-expanded')).toBe('true');

    buttons()[0].click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelectorAll('.licit-context-menu--submenu')
        .length
    ).toBe(1);
    expect(buttons()[0].getAttribute('aria-expanded')).toBe('true');
  });

  it('should emit a submenu leaf and close its submenu when clicked', () => {
    const child: UiMenuItem = { id: 'child', label: 'Child action' };
    create([{ id: 'parent', label: 'Parent action', items: [child] }]);
    const selected: UiMenuItem[] = [];
    component.itemSelected.subscribe((item) => selected.push(item));

    buttons()[0].click();
    fixture.detectChanges();
    const childButton = [...buttons()].find((button) =>
      button.textContent?.includes('Child action')
    );
    expect(childButton).toBeTruthy();
    childButton?.click();
    fixture.detectChanges();

    expect(selected).toEqual([child]);
    expect(
      fixture.nativeElement.querySelector('.licit-context-menu--submenu')
    ).toBeNull();
  });

  it('should support recursively nested submenu levels', () => {
    const leaf: UiMenuItem = { id: 'leaf', label: 'Leaf action' };
    const child: UiMenuItem = {
      id: 'child',
      label: 'Child group',
      items: [leaf],
    };
    create([{ id: 'parent', label: 'Parent group', items: [child] }]);
    const selected: UiMenuItem[] = [];
    component.itemSelected.subscribe((item) => selected.push(item));

    buttons()[0].click();
    fixture.detectChanges();
    const childButton = [...buttons()].find((button) =>
      button.textContent?.includes('Child group')
    );
    childButton?.click();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('.licit-context-menu--submenu')
        .length
    ).toBe(2);

    const leafButton = [...buttons()].find((button) =>
      button.textContent?.includes('Leaf action')
    );
    leafButton?.click();
    fixture.detectChanges();

    expect(selected).toEqual([leaf]);
    expect(component['submenuLevels']()).toEqual([]);
  });

  it('should close deeper submenus when hovering a leaf item', () => {
    create([
      {
        id: 'parent',
        label: 'Parent action',
        items: [{ id: 'child', label: 'Child action' }],
      },
      { id: 'leaf', label: 'Root leaf' },
    ]);

    buttons()[0].click();
    fixture.detectChanges();
    expect(component['submenuLevels']().length).toBe(1);

    const leafButton = [...buttons()].find((button) =>
      button.textContent?.includes('Root leaf')
    );
    leafButton?.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();

    expect(component['submenuLevels']()).toEqual([]);
  });

  it('should render the preview column and apply item font families', () => {
    create([
      {
        id: 'heading',
        label: 'Heading 1',
        fontFamily: 'Times New Roman',
        previewText: '1. AaBbCc',
        previewStyle: {
          color: '#123456',
          'font-family': 'Times New Roman',
          'font-weight': 'bold',
        },
      },
    ]);

    const label: HTMLElement = fixture.nativeElement.querySelector(
      '.licit-context-menu__label'
    );
    const preview: HTMLElement = fixture.nativeElement.querySelector(
      '.licit-context-menu__preview'
    );
    expect(label.style.fontFamily).toContain('Times New Roman');
    expect(preview.textContent).toBe('1. AaBbCc');
    expect(preview.style.fontWeight).toBe('bold');
    expect(preview.style.fontFamily).toContain('Times New Roman');
    expect(preview.style.color).toBe('rgb(18, 52, 86)');
  });

  it('should attempt to scroll the active item into view on open', async () => {
    const scrollSpy = vi.spyOn(
      LicitContextMenuComponent.prototype as unknown as {
        scrollActiveItemIntoView: () => void;
      },
      'scrollActiveItemIntoView'
    );

    create(
      [
        { id: 'first', label: 'First' },
        { id: 'active', label: 'Active style' },
      ],
      'active'
    );
    await fixture.whenStable();

    expect(scrollSpy).toHaveBeenCalled();
    scrollSpy.mockRestore();
  });

  it('should render the filter field only when searchable', () => {
    create([{ label: 'One' }]);
    expect(
      fixture.nativeElement.querySelector(
        '.licit-context-menu__filter-input'
      )
    ).toBeNull();

    fixture.componentRef.setInput('searchable', true);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector(
        '.licit-context-menu__filter-input'
      )
    ).not.toBeNull();
  });

  it('should filter items by label but keep non-filterable items visible', () => {
    create(
      [
        { id: 'clear', label: 'Clear Style', filterable: false },
        { id: 'none', label: 'None' },
        { id: 'h1', label: 'Heading 1' },
        { id: 'body', label: 'Body Text' },
      ],
      undefined,
      undefined,
      true
    );
    const filterInput: HTMLInputElement =
      fixture.nativeElement.querySelector(
        '.licit-context-menu__filter-input'
      );

    filterInput.value = 'head';
    filterInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const labels = [...buttons()].map((btn) => btn.textContent?.trim());
    expect(labels).toEqual(['Clear Style', 'Heading 1']);
  });

  it('should restore the full list when the filter is cleared', () => {
    create(
      [
        { id: 'none', label: 'None' },
        { id: 'h1', label: 'Heading 1' },
      ],
      undefined,
      undefined,
      true
    );
    const filterInput: HTMLInputElement =
      fixture.nativeElement.querySelector(
        '.licit-context-menu__filter-input'
      );

    filterInput.value = 'head';
    filterInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(buttons().length).toBe(1);

    filterInput.value = '';
    filterInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(buttons().length).toBe(2);
  });
});
