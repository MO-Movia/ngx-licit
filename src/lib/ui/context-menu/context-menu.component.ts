/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import { NgStyle, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { UiMenuItem } from '../ui-host.types';

/**
 * Payload emitted when an item's secondary affordance is activated — the
 * item plus the element it was clicked from, so follow-up surfaces can
 * anchor next to it.
 */
export interface SecondaryActionEvent {
  /** The item owning the secondary affordance. */
  item: UiMenuItem;
  /** The clicked affordance element, used to anchor follow-up surfaces. */
  anchor: HTMLElement | null;
}

/** One open flyout submenu level. */
interface SubmenuLevel {
  /** Stable instance id for Angular tracking. */
  id: string;
  /** Parent item whose children this level renders. */
  parent: UiMenuItem;
  /** Child items rendered in this level. */
  items: UiMenuItem[];
  /** Depth of the items in this level; root menu items are depth 0. */
  depth: number;
  /** Fixed viewport x position. */
  x: number;
  /** Fixed viewport y position. */
  y: number;
}

/**
 * Generic anchored context menu used for every list-style surface of the
 * licit host-UI contract (floating menu, capco menu, citation/info submenus,
 * styles menu, list-type menu and the generic `openMenu` request).
 *
 * Positioning and dismissal (outside click / Escape) are managed by the
 * `LicitUiHostService` that mounts this component.
 */
@Component({
  selector: 'licit-context-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, NgStyle, NgTemplateOutlet],
  template: `
    <ng-template #menuItemButton let-item let-depth="depth">
      <button
        type="button"
        role="menuitem"
        class="licit-context-menu__item"
        [class.licit-context-menu__item--active]="isActive(item)"
        [class.licit-context-menu__item--pinned]="item.pinned"
        [class.licit-context-menu__item--submenu-open]="
          isSubmenuOpen(item, depth)
        "
        [attr.aria-haspopup]="hasSubmenu(item) ? 'menu' : null"
        [attr.aria-expanded]="
          hasSubmenu(item) ? isSubmenuOpen(item, depth) : null
        "
        [disabled]="item.disabled ?? false"
        (click)="activateItem(item, depth, $event)"
        (mouseenter)="previewSubmenu(item, depth, $event)"
        (focus)="previewSubmenu(item, depth, $event)"
        (keydown)="onItemKeydown($event, item, depth)"
      >
        @if (item.icon) {
          @if (isMaterialIcon(item.icon)) {
            <mat-icon
              class="licit-context-menu__icon licit-context-menu__icon--material"
              aria-hidden="true"
              >{{ item.icon }}</mat-icon
            >
          } @else {
            <span
              [class]="'licit-context-menu__icon ' + item.icon"
              aria-hidden="true"
            ></span>
          }
        }
        <span
          class="licit-context-menu__label"
          [style.font-family]="item.fontFamily"
          >{{ item.label }}</span
        >
        @if (item.previewText) {
          <span
            class="licit-context-menu__preview"
            [ngStyle]="item.previewStyle ?? {}"
            aria-hidden="true"
            >{{ item.previewText }}</span
          >
        }
        @if (item.hint) {
          <span class="licit-context-menu__hint">{{ item.hint }}</span>
        }
        @if (item.onSecondaryAction) {
          <span
            class="licit-context-menu__secondary"
            role="button"
            tabindex="0"
            aria-label="Options for {{ item.label }}"
            (click)="secondary($event, item)"
            (keydown.enter)="secondary($event, item)"
            ><mat-icon>menu</mat-icon></span
          >
        }
        @if (hasSubmenu(item)) {
          <mat-icon
            class="licit-context-menu__submenu-caret"
            aria-hidden="true"
            >chevron_right</mat-icon
          >
        }
      </button>
    </ng-template>

    @if (searchable()) {
      <div class="licit-context-menu__filter">
        <input
          #filterInput
          type="search"
          class="licit-context-menu__filter-input"
          [placeholder]="filterPlaceholder()"
          [attr.aria-label]="filterPlaceholder()"
          [value]="filterText()"
          (input)="onFilterInput($event)"
        />
      </div>
    }
    <ul
      class="licit-context-menu"
      role="menu"
      [attr.aria-label]="ariaLabel()"
      [class.licit-context-menu--has-pinned]="pinnedItems().length > 0"
    >
      @if (pinnedItems().length > 0) {
        <li class="licit-context-menu__pinned-group" role="none">
          @for (item of pinnedItems(); track item.id ?? item.label) {
            @if (item.separatorBefore) {
              <hr
                class="licit-context-menu__pinned-separator"
                role="separator"
              />
            }
            <ng-container
              *ngTemplateOutlet="
                menuItemButton;
                context: { $implicit: item, depth: 0 }
              "
            ></ng-container>
          }
        </li>
      }
      @for (item of unpinnedItems(); track item.id ?? item.label) {
        @if (item.separatorBefore) {
          <li class="licit-context-menu__separator" role="separator"><hr /></li>
        }
        <li role="none">
          <ng-container
            *ngTemplateOutlet="
              menuItemButton;
              context: { $implicit: item, depth: 0 }
            "
          ></ng-container>
        </li>
      }
    </ul>

    @for (level of submenuLevels(); track level.id) {
      <ul
        class="licit-context-menu licit-context-menu--submenu"
        role="menu"
        [attr.aria-label]="level.parent.label"
        [style.left.px]="level.x"
        [style.top.px]="level.y"
      >
        @for (item of level.items; track item.id ?? item.label) {
          @if (item.separatorBefore) {
            <li class="licit-context-menu__separator" role="separator"><hr /></li>
          }
          <li role="none">
            <ng-container
              *ngTemplateOutlet="
                menuItemButton;
                context: { $implicit: item, depth: level.depth }
              "
            ></ng-container>
          </li>
        }
      </ul>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        min-width: 160px;
        max-width: 320px;
        max-height: 60vh;
        overflow: hidden;
        background: var(--licit-menu-bg, var(--mat-sys-surface-container));
        color: var(--licit-menu-fg, var(--mat-sys-on-surface));
        border: 1px solid var(--licit-menu-border, var(--mat-sys-outline-variant));
        border-radius: 4px;
        box-shadow: 0 2px 8px color-mix(in srgb, var(--mat-sys-scrim) 25%, transparent);
        font-family: inherit;
        font-size: 13px;
      }
      .licit-context-menu {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        list-style: none;
        margin: 0;
        padding: 4px 0;
      }
      .licit-context-menu__filter {
        position: sticky;
        top: 0;
        z-index: 1;
        padding: 4px;
        background: var(--licit-menu-bg, var(--mat-sys-surface-container));
        border-bottom: 1px solid var(--licit-menu-border, var(--mat-sys-outline-variant));
      }
      .licit-context-menu__filter-input {
        display: block;
        width: 100%;
        box-sizing: border-box;
        padding: 4px 8px;
        border: 1px solid var(--licit-menu-border, var(--mat-sys-outline-variant));
        border-radius: 3px;
        background: var(--licit-menu-bg, var(--mat-sys-surface-container));
        color: inherit;
        font: inherit;
      }
      .licit-context-menu__filter-input:focus-visible {
        outline: 2px solid var(--licit-menu-active, color-mix(in srgb, var(--mat-sys-on-surface) 20%, transparent));
        outline-offset: -1px;
      }
      .licit-context-menu__separator hr {
        border: none;
        border-top: 1px solid var(--licit-menu-border, var(--mat-sys-outline-variant));
        margin: 4px 0;
      }
      .licit-context-menu__item {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 6px 12px;
        border: none;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
        white-space: nowrap;
      }
      .licit-context-menu__item:hover:not(:disabled),
      .licit-context-menu__item:focus-visible {
        background: var(--licit-menu-hover, color-mix(in srgb, var(--mat-sys-on-surface) 8%, transparent));
        outline: none;
      }
      .licit-context-menu__item:disabled {
        opacity: 0.5;
        cursor: default;
      }
      .licit-context-menu__item--active {
        font-weight: 600;
        background: var(--licit-menu-active, color-mix(in srgb, var(--mat-sys-on-surface) 12%, transparent));
      }
      .licit-context-menu--has-pinned {
        padding-top: 0;
      }
      .licit-context-menu__pinned-group {
        position: sticky;
        top: 0;
        z-index: 2;
        padding-top: 4px;
        background: var(--licit-menu-bg, var(--mat-sys-surface-container));
        box-shadow: 0 1px 0 var(--licit-menu-border, var(--mat-sys-outline-variant));
      }
      .licit-context-menu__pinned-separator {
        border: none;
        border-top: 1px solid var(--licit-menu-border, var(--mat-sys-outline-variant));
        margin: 4px 0 0;
      }
      .licit-context-menu__pinned-group
        .licit-context-menu__item:hover:not(:disabled),
      .licit-context-menu__pinned-group
        .licit-context-menu__item:focus-visible {
        background: var(--licit-menu-hover, color-mix(in srgb, var(--mat-sys-on-surface) 8%, transparent));
      }
      .licit-context-menu__icon {
        flex: 0 0 16px;
      }
      .licit-context-menu__icon--material {
        width: 16px;
        height: 16px;
        font-size: 16px;
        line-height: 16px;
      }
      .licit-context-menu__label {
        flex: 1 1 auto;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .licit-context-menu__preview {
        flex: 0 0 112px;
        box-sizing: border-box;
        overflow: hidden;
        padding-left: 8px;
        margin-left: 8px;
        border-left: 1px solid var(--licit-menu-border, var(--mat-sys-outline-variant));
        line-height: 1.2;
        text-align: left;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .licit-context-menu__hint {
        flex: 0 0 auto;
        opacity: 0.6;
        font-size: 11px;
      }
      .licit-context-menu--submenu {
        position: fixed;
        z-index: 50002;
        flex: none;
        min-width: 160px;
        max-width: 320px;
        max-height: 60vh;
        overflow-y: auto;
        background: var(--licit-menu-bg, var(--mat-sys-surface-container));
        border: 1px solid var(--licit-menu-border, var(--mat-sys-outline-variant));
        border-radius: 4px;
        box-shadow: 0 2px 8px color-mix(in srgb, var(--mat-sys-scrim) 25%, transparent);
      }
      .licit-context-menu__item--submenu-open {
        background: var(--licit-menu-hover, color-mix(in srgb, var(--mat-sys-on-surface) 8%, transparent));
      }
      .licit-context-menu__submenu-caret {
        flex: 0 0 auto;
        width: 16px;
        height: 16px;
        margin-left: auto;
        font-size: 16px;
        line-height: 16px;
        opacity: 0.7;
      }
      .licit-context-menu__secondary {
        flex: 0 0 auto;
        padding: 0 4px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
      }
      .licit-context-menu__secondary mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        line-height: 16px;
      }
    `,
  ],
})
export class LicitContextMenuComponent {
  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Items rendered by the menu. */
  public readonly items = input<UiMenuItem[]>([]);

  /**
   * Key or label of the item rendered highlighted (e.g. the active style name
   * or list type).
   */
  public readonly activeId = input<string>();

  /** Accessible label for the menu list. */
  public readonly ariaLabel = input<string>('Menu');

  /**
   * When true a search field renders above the item list and filters items
   * on their label as the user types (items with `filterable: false` stay
   * visible).
   */
  public readonly searchable = input<boolean>(false);

  /** Placeholder (and accessible name) of the filter field. */
  public readonly filterPlaceholder = input<string>('Filter…');

  /** Current filter text entered in the search field. */
  protected readonly filterText = signal('');

  /** Currently open flyout submenu levels, outermost first. */
  protected readonly submenuLevels = signal<SubmenuLevel[]>([]);

  /** Serial used to create stable ids for submenu levels. */
  private submenuSerial = 0;

  /**
   * Items shown in the list: everything while the filter is empty;
   * otherwise items whose label contains the filter text plus any item
   * exempt from filtering.
   */
  protected readonly visibleItems = computed(() => {
    const query = this.filterText().trim().toLowerCase();
    const items = this.items();
    if (!query) {
      return items;
    }
    return items.filter(
      (item) =>
        item.filterable === false ||
        item.label.toLowerCase().includes(query)
    );
  });

  /** Visible items pinned into the sticky header. */
  protected readonly pinnedItems = computed(() =>
    this.visibleItems().filter((item) => item.pinned)
  );

  /** Visible items rendered in the scrollable list below the pinned header. */
  protected readonly unpinnedItems = computed(() =>
    this.visibleItems().filter((item) => !item.pinned)
  );

  /** Emitted when a menu item is activated. */
  public readonly itemSelected = output<UiMenuItem>();

  /** Emitted when an item's secondary affordance is activated. */
  public readonly secondaryAction = output<SecondaryActionEvent>();

  @ViewChild('filterInput')
  private readonly filterInput?: ElementRef<HTMLInputElement>;

  constructor() {
    // Focus the search field on open — the surface is only ever mounted in
    // the browser.
    afterNextRender(() => {
      if (this.searchable()) {
        this.filterInput?.nativeElement.focus();
      }
      this.scrollActiveItemIntoView();
    });
  }

  /**
   * Centers the active menu entry inside the scrollable list without moving
   * it out of its natural ordering.
   */
  private scrollActiveItemIntoView(): void {
    const host = this.hostElement.nativeElement;
    const list = host.querySelector<HTMLElement>('.licit-context-menu');
    const active = host.querySelector<HTMLElement>(
      '.licit-context-menu__item--active'
    );
    if (!list || !active) {
      return;
    }
    const listRect = list.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    list.scrollTop +=
      activeRect.top -
      listRect.top -
      list.clientHeight / 2 +
      activeRect.height / 2;
  }

  /**
   * Update the filter text from the search field.
   * @param event - Input event on the search field.
   */
  protected onFilterInput(event: Event): void {
    const target = event.target;
    this.filterText.set(
      target instanceof HTMLInputElement ? target.value : ''
    );
    this.closeSubmenus();
  }

  /**
   * Whether an icon token is a Material Icons ligature. Legacy licit icon
   * tokens use camelCase or hyphenated class names and continue to render as
   * host-supplied CSS classes.
   * @param icon - Icon token supplied by the menu item.
   * @returns True when the token should render through `mat-icon`.
   */
  protected isMaterialIcon(icon: string): boolean {
    return /^[a-z0-9_]+$/.test(icon);
  }

  /**
   * Whether the given item is the currently active entry.
   * @param item - Menu item to test.
   * @returns True when the item matches {@link activeId}.
   */
  protected isActive(item: UiMenuItem): boolean {
    const active = this.activeId();
    return active !== undefined && (item.id === active || item.label === active);
  }

  /**
   * Whether an item has child items to render in a flyout submenu.
   * @param item - Menu item to inspect.
   * @returns True when the item has at least one child.
   */
  protected hasSubmenu(item: UiMenuItem): boolean {
    return (item.items?.length ?? 0) > 0;
  }

  /**
   * Whether the item's child level is currently open at the supplied depth.
   * @param item - Parent menu item.
   * @param depth - Depth of the parent item; root items are depth 0.
   * @returns True when the item's submenu is open.
   */
  protected isSubmenuOpen(item: UiMenuItem, depth: number): boolean {
    return this.submenuLevels().some(
      (level) => level.depth === depth + 1 && level.parent === item
    );
  }

  /**
   * Activate a leaf item or open a submenu parent.
   * @param item - Activated item.
   * @param depth - Depth of the item; root items are depth 0.
   * @param event - Originating click event.
   */
  protected activateItem(
    item: UiMenuItem,
    depth: number,
    event: MouseEvent
  ): void {
    if (item.disabled) {
      return;
    }
    if (!this.hasSubmenu(item)) {
      this.select(item);
      return;
    }
    event.preventDefault();
    if (!this.isSubmenuOpen(item, depth)) {
      this.openSubmenu(item, depth, event.currentTarget);
    }
  }

  /**
   * Open a submenu on hover/focus, or close deeper levels when moving over a leaf.
   * @param item - Item being previewed.
   * @param depth - Depth of the item; root items are depth 0.
   * @param event - Originating mouse or focus event.
   */
  protected previewSubmenu(
    item: UiMenuItem,
    depth: number,
    event: Event
  ): void {
    if (item.disabled) {
      return;
    }
    if (this.hasSubmenu(item)) {
      this.openSubmenu(item, depth, event.currentTarget);
      return;
    }
    this.closeSubmenusBelow(depth);
  }

  /**
   * Support ArrowRight as a keyboard affordance for opening submenu parents.
   * Enter and Space already activate the button natively.
   * @param event - Keydown event on the item button.
   * @param item - Item receiving the key event.
   * @param depth - Depth of the item; root items are depth 0.
   */
  protected onItemKeydown(
    event: KeyboardEvent,
    item: UiMenuItem,
    depth: number
  ): void {
    if (event.key !== 'ArrowRight' || !this.hasSubmenu(item)) {
      return;
    }
    event.preventDefault();
    this.openSubmenu(item, depth, event.currentTarget);
  }

  /**
   * Emit the selected leaf item. Item semantics (`onClick` + close) are
   * applied by the mounting service.
   * @param item - Activated leaf item.
   */
  protected select(item: UiMenuItem): void {
    if (item.disabled || this.hasSubmenu(item)) {
      return;
    }
    this.closeSubmenus();
    this.itemSelected.emit(item);
  }

  /**
   * Open an item's child level beside its rendered button.
   * @param item - Parent menu item.
   * @param depth - Depth of the parent item; root items are depth 0.
   * @param currentTarget - Rendered item button used as the visual anchor.
   */
  private openSubmenu(
    item: UiMenuItem,
    depth: number,
    currentTarget: EventTarget | null
  ): void {
    if (!(currentTarget instanceof HTMLElement)) {
      return;
    }
    if (this.isSubmenuOpen(item, depth)) {
      this.submenuLevels.update((levels) =>
        levels.filter((level) => level.depth <= depth + 1)
      );
      return;
    }
    const items = item.items ?? [];
    const position = this.submenuPosition(currentTarget, items);
    this.submenuSerial += 1;
    const level: SubmenuLevel = {
      id: `submenu-${this.submenuSerial}`,
      parent: item,
      items,
      depth: depth + 1,
      x: position.x,
      y: position.y,
    };
    this.submenuLevels.update((levels) => [
      ...levels.filter((existing) => existing.depth <= depth),
      level,
    ]);
  }

  /**
   * Calculate a viewport-clamped position beside the parent item.
   * @param anchor - Rendered parent item button.
   * @param items - Child items used for width/height estimation.
   * @returns Fixed viewport coordinates.
   */
  private submenuPosition(
    anchor: HTMLElement,
    items: UiMenuItem[]
  ): { x: number; y: number } {
    const rect = anchor.getBoundingClientRect();
    const longestLabel = items.reduce(
      (longest, item) => Math.max(longest, item.label.length),
      0
    );
    const estimatedWidth = Math.min(320, Math.max(160, longestLabel * 7 + 48));
    const estimatedHeight = Math.min(
      window.innerHeight * 0.6,
      items.length * 34 + 8
    );
    let x = rect.right + 2;
    if (x + estimatedWidth > window.innerWidth - 8) {
      x = Math.max(8, rect.left - estimatedWidth - 2);
    }
    let y = rect.top - 4;
    if (y + estimatedHeight > window.innerHeight - 8) {
      y = Math.max(8, window.innerHeight - estimatedHeight - 8);
    }
    return { x: Math.round(x), y: Math.round(y) };
  }

  /**
   * Close submenu levels deeper than the supplied item depth.
   * @param depth - Item depth whose child levels should be retained.
   */
  private closeSubmenusBelow(depth: number): void {
    this.submenuLevels.update((levels) =>
      levels.filter((level) => level.depth <= depth)
    );
  }

  /** Close every open submenu level. */
  private closeSubmenus(): void {
    this.submenuLevels.set([]);
  }

  /**
   * Emit the secondary action for an item without activating the item itself.
   * The clicked element is passed through so follow-up surfaces can anchor
   * next to it.
   * @param event - The DOM event (stopped so the item is not selected).
   * @param item - Item owning the secondary affordance.
   */
  protected secondary(event: Event, item: UiMenuItem): void {
    event.stopPropagation();
    event.preventDefault();
    this.secondaryAction.emit({
      item,
      anchor:
        event.currentTarget instanceof HTMLElement
          ? event.currentTarget
          : null,
    });
  }
}
