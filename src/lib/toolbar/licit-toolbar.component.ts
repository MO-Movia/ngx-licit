/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import type { Editor } from '@tiptap/core';
import type { EditorState, Transaction } from '@tiptap/pm/state';
import type { Transform } from '@tiptap/pm/transform';
import type { EditorView } from '@tiptap/pm/view';
import type { UICommand } from '@modusoperandi/licit-tiptap/core';
import { FontTypeCommand } from '@modusoperandi/licit-tiptap/commands';
import { CustomStyleMenuCommand } from '@modusoperandi/licit-tiptap/plugins/custom-styles';
import {
  COMMAND_GROUPS,
  parseLabel,
} from '@modusoperandi/licit-tiptap/licit';
import { LicitUiHostService } from '../ui/licit-ui-host.service';
import type { UiMenuItem } from '../ui/ui-host.types';
import type {
  LicitToolbarControl,
  LicitToolbarGroup,
} from './toolbar.types';

/**
 * Legacy icon tokens whose names are not Material Icons ligatures,
 * mapped to the closest Material glyph.
 */
const ICON_ALIASES: Record<string, string> = {
  hr: 'horizontal_rule',
};

/**
 * Angular port of the legacy licit editor toolbar.
 *
 * Renders {@link LicitToolbarGroup} clusters — each record key is a
 * `'[icon] Title'` label and each value is either a command (button) or a
 * nested group array (dropdown menu). Hosts customize order and grouping
 * by supplying their own `groups` input; the default is licit's
 * `COMMAND_GROUPS`.
 *
 * Command state (`isActive`/`isEnabled`/`renderLabel`) is re-evaluated on
 * every editor transaction. Less-used commands stay in statically declared
 * group dropdowns. When the remaining body overflows horizontally, the
 * toolbar keeps its collapsed one-line form and shows a More/Less expander,
 * matching the legacy wrapped/expanded behavior.
 */
@Component({
  selector: 'licit-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    <div
      class="licit-toolbar"
      [class.licit-toolbar--expanded]="expanded()"
      [class.licit-toolbar--dark]="theme() === 'dark'"
      role="toolbar"
      aria-label="Editor toolbar"
    >
      <div #body class="licit-toolbar__body">
        @for (group of rendered(); track $index) {
          <div class="licit-toolbar__group" role="group">
            @for (ctrl of group; track ctrl.key) {
              @if (ctrl.menu) {
                <button
                  type="button"
                  class="licit-toolbar__btn licit-toolbar__btn--menu"
                  [disabled]="isDisabled(ctrl)"
                  [matTooltip]="ctrl.title"
                  [attr.aria-label]="ctrl.title"
                  [attr.data-toolbar-key]="ctrl.key"
                  aria-haspopup="menu"
                  (mousedown)="$event.preventDefault()"
                  (click)="openMenu(ctrl, $event.currentTarget)"
                >
                  @if (ctrl.icon && ctrl.icon !== 'arrow_drop_down') {
                    <mat-icon>{{ ctrl.icon }}</mat-icon>
                  }
                  @if (menuLabel(ctrl); as label) {
                    <span class="licit-toolbar__label">{{ label }}</span>
                  }
                  <mat-icon class="licit-toolbar__caret"
                    >arrow_drop_down</mat-icon
                  >
                </button>
              } @else {
                <button
                  type="button"
                  class="licit-toolbar__btn"
                  [class.licit-toolbar__btn--active]="isActive(ctrl)"
                  [disabled]="isDisabled(ctrl)"
                  [matTooltip]="buttonTitle(ctrl)"
                  [attr.aria-label]="buttonTitle(ctrl)"
                  [attr.data-toolbar-key]="ctrl.key"
                  (mousedown)="$event.preventDefault()"
                  (click)="runCommand(ctrl, $event)"
                >
                  @if (ctrl.icon) {
                    <mat-icon>{{ ctrl.icon }}</mat-icon>
                  }
                  @if (menuLabel(ctrl); as label) {
                    <span class="licit-toolbar__label">{{ label }}</span>
                  } @else if (!ctrl.icon) {
                    <span class="licit-toolbar__label">{{ ctrl.title }}</span>
                  }
                </button>
              }
            }
          </div>
        }
      </div>
      @if (wrapped()) {
        <button
          type="button"
          class="licit-toolbar__btn licit-toolbar__expand"
          [matTooltip]="expanded() ? 'Less' : 'More'"
          [attr.aria-label]="expanded() ? 'Show less' : 'Show more'"
          [attr.aria-expanded]="expanded()"
          (mousedown)="$event.preventDefault()"
          (click)="toggleExpanded()"
        >
          <mat-icon>{{
            expanded() ? 'expand_less' : 'expand_more'
          }}</mat-icon>
        </button>
      }
    </div>
  `,
  styles: [
    `
      .licit-toolbar {
        display: flex;
        align-items: flex-start;
        background: var(--licit-toolbar-bg, var(--mat-sys-inverse-surface));
        color: var(--licit-toolbar-fg, var(--mat-sys-inverse-on-surface));
        border-bottom: 1px solid var(--licit-toolbar-border, color-mix(in srgb, var(--mat-sys-inverse-on-surface) 20%, transparent));
        font-family: inherit;
      }
      .licit-toolbar__body {
        display: flex;
        align-items: center;
        flex: 1;
        min-width: 0;
        max-height: 40px;
        overflow: hidden;
      }
      .licit-toolbar--expanded .licit-toolbar__body {
        flex-wrap: wrap;
        max-height: none;
      }
      .licit-toolbar__group {
        display: flex;
        align-items: center;
        padding: 0 4px;
      }
      .licit-toolbar__group + .licit-toolbar__group {
        border-left: 1px solid
          var(--licit-toolbar-separator, color-mix(in srgb, var(--mat-sys-inverse-on-surface) 15%, transparent));
      }
      .licit-toolbar__btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 2px;
        min-width: 32px;
        height: 32px;
        margin: 4px 1px;
        padding: 0 4px;
        border: none;
        border-radius: 4px;
        background: transparent;
        color: inherit;
        font: inherit;
        cursor: pointer;
      }
      .licit-toolbar__btn:hover:not(:disabled),
      .licit-toolbar__btn:focus-visible {
        background: var(--licit-toolbar-hover, color-mix(in srgb, var(--mat-sys-inverse-on-surface) 12%, transparent));
        outline: none;
      }
      .licit-toolbar__btn:disabled {
        opacity: 0.4;
        cursor: default;
      }
      .licit-toolbar__btn--active {
        background: var(
          --licit-toolbar-active,
          color-mix(in srgb, var(--mat-sys-inverse-on-surface) 20%, transparent)
        );
      }
      .licit-toolbar__btn mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
      .licit-toolbar__label {
        font-size: 12px;
        white-space: nowrap;
      }
      .licit-toolbar__caret {
        font-size: 16px;
        width: 16px;
        height: 16px;
      }
      .licit-toolbar__expand {
        flex-shrink: 0;
      }
    `,
  ],
})
export class LicitToolbarComponent implements AfterViewInit, OnDestroy {
  private readonly uiHost = inject(LicitUiHostService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly body =
    viewChild<ElementRef<HTMLElement>>('body');
  private resizeObserver?: ResizeObserver;
  private mutationObserver?: MutationObserver;

  /**
   * The Tiptap editor the toolbar drives — from `LicitHandle.editor`
   * (emitted by `LicitEditorComponent.editorReady`).
   */
  public readonly editor = input<Editor>();
  /** Toolbar layout — order and grouping of commands. `undefined`
   *  falls back to licit's `COMMAND_GROUPS`. */
  public readonly groups = input<LicitToolbarGroup[] | undefined>(undefined);
  /** Disables every control (e.g. when the editor is read-only). */
  public readonly disabled = input(false);
  /** Theme hook — `'dark'` adds a modifier class for host styling. */
  public readonly theme = input<string | undefined>(undefined);

  /** True when the body overflows and can be expanded. */
  protected readonly wrapped = signal(false);
  /** True when the overflowed body is expanded. */
  protected readonly expanded = signal(false);

  /** Groups parsed into renderable controls. */
  protected readonly rendered = computed(() => {
    const base =
      this.groups() ?? (COMMAND_GROUPS as LicitToolbarGroup[]);
    // Legacy parity: plugins contribute toolbar buttons via
    // `initButtonCommands()`, appended after the base groups.
    const pluginGroups = (this.editor()?.state.plugins ?? [])
      .map((plugin) =>
        (
          plugin as {
            initButtonCommands?: () => LicitToolbarGroup;
          }
        ).initButtonCommands?.()
      )
      .filter((group): group is LicitToolbarGroup => !!group);
    // The style selector belongs just right of undo/redo — hoist the
    // plugin group that carries a CustomStyleMenuCommand to second place;
    // all other plugin groups stay appended in declaration order.
    const styleIdx = pluginGroups.findIndex((group) =>
      Object.values(group).some(
        (entry) => entry instanceof CustomStyleMenuCommand
      )
    );
    const ordered = [...base];
    if (styleIdx >= 0) {
      const [styleGroup] = pluginGroups.splice(styleIdx, 1);
      ordered.splice(1, 0, styleGroup);
    }
    return [...ordered, ...pluginGroups].map((group) => this.parseGroup(group));
  });

  constructor() {
    // Re-render command state after every transaction.
    effect((onCleanup) => {
      const editor = this.editor();
      if (!editor) {
        return;
      }
      const bump = (): void => this.cdr.markForCheck();
      editor.on('transaction', bump);
      onCleanup(() => editor.off('transaction', bump));
    });
  }

  /** Start observing body overflow for the wrapped/expanded mechanic. */
  public ngAfterViewInit(): void {
    const bodyEl = this.body()?.nativeElement;
    if (!bodyEl || typeof ResizeObserver === 'undefined') {
      return;
    }
    this.resizeObserver = new ResizeObserver(() => {
      // The collapsed body is `flex-wrap: nowrap` + `overflow: hidden`, so
      // overflow shows up horizontally (scrollWidth), not vertically.
      // While expanded the wrapped rows always fit the width, so keep the
      // expander visible until the user collapses again.
      this.measureOverflow(bodyEl);
    });
    this.resizeObserver.observe(bodyEl);
    // Plugin-contributed controls can arrive after the first measurement
    // without changing the body size, so child-list mutations are the signal
    // that a fresh measurement is needed.
    this.mutationObserver = new MutationObserver(() => {
      this.measureOverflow(bodyEl);
    });
    this.mutationObserver.observe(bodyEl, { childList: true, subtree: true });
    this.measureOverflow(bodyEl);
  }

  /**
   * Toggles the wrapped toolbar body. Collapsing needs a fresh measurement:
   * expansion can change the body height without changing its width, in which
   * case neither observer fires even though the final width may now fit.
   */
  protected toggleExpanded(): void {
    this.expanded.set(!this.expanded());
    if (this.expanded()) {
      return;
    }
    setTimeout((): void => {
      const bodyEl = this.body()?.nativeElement;
      if (bodyEl) {
        this.measureOverflow(bodyEl);
      }
    });
  }

  /**
   * Detects whether the statically visible toolbar controls fit the available
   * width. Controls are never moved out of their declared groups: collapsed
   * overflow stays clipped to one row and the expander reveals the wrapped
   * rows, while statically declared group menus remain responsible for
   * less-used commands.
   * @param bodyEl - Toolbar body element.
   */
  private measureOverflow(bodyEl: HTMLElement): void {
    if (this.expanded()) {
      // The expanded body wraps, so horizontal overflow cannot be measured
      // until the user collapses it again.
      this.wrapped.set(true);
      this.cdr.markForCheck();
      return;
    }
    this.wrapped.set(bodyEl.scrollWidth > bodyEl.clientWidth + 2);
    this.cdr.markForCheck();
  }

  /** Stop observing body overflow. */
  public ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
  }

  /**
   * Whether a control is disabled — `disabled` input wins; otherwise the
   * command's `isEnabled` against the live editor state.
   * @param ctrl - The control.
   * @returns True when the control renders disabled.
   */
  protected isDisabled(ctrl: LicitToolbarControl): boolean {
    const state = this.state();
    if (this.disabled() || !state) {
      // No editor state yet — render disabled rather than evaluate
      // `isEnabled` against an undefined state.
      return true;
    }
    const command = ctrl.command;
    if (!command?.isEnabled) {
      return false;
    }
    const view = this.view();
    return !command.isEnabled(state, view ?? undefined);
  }

  /**
   * Whether a command button shows as active (toggle state).
   * @param ctrl - The control.
   * @returns True when `isActive` reports active.
   */
  protected isActive(ctrl: LicitToolbarControl): boolean {
    const state = this.state();
    return !!state && !!ctrl.command?.isActive?.(state);
  }

  /**
   * Tooltip for a command button. The styles selector's live label is the
   * applied style name — surfacing it keeps the tooltip from implying
   * every selection is a fixed style.
   * @param ctrl - The control.
   * @returns The tooltip text.
   */
  protected buttonTitle(ctrl: LicitToolbarControl): string {
    if (ctrl.command instanceof CustomStyleMenuCommand) {
      return this.menuLabel(ctrl) ?? ctrl.title;
    }
    return ctrl.title;
  }

  /**
   * Live label for a menu button — `renderLabel` (e.g. the current font
   * name/size) when the command supplies it.
   * @param ctrl - The control.
   * @returns The label text, or `undefined` when the button has no live
   *   label.
   */
  protected menuLabel(ctrl: LicitToolbarControl): string | undefined {
    if (ctrl.command) {
      return this.commandLabel(ctrl.command);
    }
    if (ctrl.menu) {
      for (const group of ctrl.menu) {
        for (const entry of Object.values(group)) {
          if (!Array.isArray(entry) && entry && typeof entry === 'object') {
            const label = this.commandLabel(entry);
            if (label) {
              return label;
            }
          }
        }
      }
    }
    return undefined;
  }

  /**
   * Read a command's live `renderLabel` as text (e.g. current font
   * name/size shown in its dropdown button).
   * @param command - The command.
   * @returns The label text, or `undefined`.
   */
  private commandLabel(command: UICommand): string | undefined {
    const state = this.state();
    if (!state) {
      return undefined;
    }
    let rendered: unknown;
    try {
      rendered = command.renderLabel?.(state);
    } catch {
      return undefined;
    }
    if (rendered instanceof HTMLElement) {
      return rendered.textContent?.trim() || undefined;
    }
    return typeof rendered === 'string' && rendered.trim()
      ? rendered
      : undefined;
  }

  /**
   * Run a command button's command with the click event (commands read
   * `event.currentTarget` as their anchor).
   * @param ctrl - The control.
   * @param event - The click event.
   */
  protected runCommand(
    ctrl: LicitToolbarControl,
    event: Event
  ): void {
    const command = ctrl.command;
    const view = this.view();
    const state = this.state();
    if (!command || !view || !state) {
      return;
    }
    if (command.shouldRespondToUIEvent?.(event) === false) {
      return;
    }
    command.execute(
      state,
      (tr: Transform) => view.dispatch(tr as Transaction),
      view,
      event
    );
  }

  /**
   * Open a menu button's dropdown — command groups converted into menu
   * items, with nested arrays preserved as submenus, anchored at the button.
   * @param ctrl - The menu control.
   * @param anchor - The button element to anchor the menu to.
   */
  protected openMenu(
    ctrl: LicitToolbarControl,
    anchor: EventTarget | null
  ): void {
    const view = this.view();
    const state = this.state();
    if (!(anchor instanceof HTMLElement) || !view || !state || !ctrl.menu) {
      return;
    }
    const { items, activeId } = this.commandMenuItems(
      ctrl.menu,
      state,
      view,
      anchor
    );
    this.uiHost.openMenu({ anchor, items, activeId, onClose: () => undefined });
  }

  /**
   * Builds menu items for command groups, preserving nested group arrays as
   * flyout submenus instead of flattening them into the parent menu.
   * @param groups - Command groups to convert.
   * @param state - Current editor state.
   * @param view - Current editor view.
   * @param anchor - Anchor passed through as the command UI event.
   * @returns The menu items and active leaf id, when one exists.
   */
  private commandMenuItems(
    groups: LicitToolbarGroup[],
    state: EditorState,
    view: EditorView,
    anchor: HTMLElement
  ): { items: UiMenuItem[]; activeId?: string } {
    const items: UiMenuItem[] = [];
    let activeId: string | undefined;
    groups.forEach((group, groupIndex) => {
      let first = true;
      for (const [label, entry] of Object.entries(group)) {
        const converted = this.commandMenuEntry(label, entry, state, view, anchor);
        if (!converted) {
          continue;
        }
        activeId ??= converted.activeId;
        converted.item.separatorBefore = groupIndex > 0 && first;
        items.push(converted.item);
        first = false;
      }
    });
    return { items, activeId };
  }

  /**
   * Build one menu item from either a command or a nested command-group array.
   * @param label - Declarative toolbar/menu label.
   * @param entry - Command or nested command groups.
   * @param state - Current editor state.
   * @param view - Current editor view.
   * @param anchor - Anchor passed through as the command UI event.
   * @returns The converted item and active leaf id, or undefined when invalid.
   */
  private commandMenuEntry(
    label: string,
    entry: UICommand | LicitToolbarGroup[],
    state: EditorState,
    view: EditorView,
    anchor: HTMLElement
  ): { item: UiMenuItem; activeId?: string } | undefined {
    if (Array.isArray(entry)) {
      const children = this.commandMenuItems(entry, state, view, anchor);
      if (!children.items.length) {
        return undefined;
      }
      const parsed = parseLabel(label, this.theme() ?? 'dark');
      return {
        item: {
          id: parsed.title ?? label,
          label: parsed.title ?? label,
          icon: parsed.icon
            ? ICON_ALIASES[parsed.icon] ?? parsed.icon
            : undefined,
          items: children.items,
        },
        activeId: children.activeId,
      };
    }
    if (typeof entry !== 'object' || !entry) {
      return undefined;
    }
    const item = this.commandMenuItem(label, entry, state, view, anchor);
    return {
      item,
      activeId: entry.isActive?.(state) ? item.id : undefined,
    };
  }

  /**
   * Builds one context-menu item for a command.
   * @param label - Declarative toolbar/menu label.
   * @param command - Command invoked by the item.
   * @param state - Current editor state.
   * @param view - Current editor view.
   * @param anchor - Anchor passed through as the command UI event.
   * @returns The menu item model.
   */
  private commandMenuItem(
    label: string,
    command: UICommand,
    state: EditorState,
    view: EditorView,
    anchor: HTMLElement
  ): UiMenuItem {
    const parsed = parseLabel(label, this.theme() ?? 'dark');
    const id = parsed.title ?? label;
    return {
      id,
      label: parsed.title ?? label,
      icon: parsed.icon ? (ICON_ALIASES[parsed.icon] ?? parsed.icon) : undefined,
      fontFamily:
        command instanceof FontTypeCommand && command._name
          ? command._name
          : undefined,
      disabled: command.isEnabled ? !command.isEnabled(state, view) : false,
      onClick: () => {
        command.execute(
          view.state,
          (tr: Transform) => view.dispatch(tr as Transaction),
          view,
          anchor
        );
      },
    };
  }

  /**
   * Returns the live editor state unless the editor has been destroyed.
   * @returns The current editor state, or `undefined` when unavailable.
   */
  private state(): EditorState | undefined {
    const editor = this.editor();
    // A destroyed editor still answers `state` with a stale snapshot but
    // its `view` is a throwing proxy — treat destroyed as no-editor so
    // commands are never evaluated against it (the editor host recreates
    // the editor on input changes; the handle lags one `editorReady`).
    return editor && !editor.isDestroyed ? editor.state : undefined;
  }

  /**
   * Returns the live editor view unless the editor has been destroyed.
   * @returns The current editor view, or `undefined` when unavailable.
   */
  private view(): EditorView | undefined {
    const editor = this.editor();
    return editor && !editor.isDestroyed ? editor.view : undefined;
  }

  /**
   * Parses one declarative toolbar group into renderable command and menu
   * controls, discarding entries that match neither shape.
   * @param group - Declarative toolbar group to parse.
   * @returns The renderable controls in declaration order.
   */
  private parseGroup(group: LicitToolbarGroup): LicitToolbarControl[] {
    const theme = this.theme() ?? 'dark';
    return Object.entries(group)
      .map(([label, entry]): LicitToolbarControl | null => {
        const parsed = parseLabel(label, theme);
        const icon = parsed.icon
          ? (ICON_ALIASES[parsed.icon] ?? parsed.icon)
          : parsed.icon;
        if (Array.isArray(entry)) {
          return {
            key: label,
            icon,
            title: parsed.title ?? label,
            menu: entry,
          };
        }
        if (entry && typeof entry === 'object' && 'execute' in entry) {
          return {
            key: label,
            icon,
            title: parsed.title ?? label,
            command: entry,
          };
        }
        return null;
      })
      .filter((ctrl): ctrl is LicitToolbarControl => ctrl !== null);
  }
}
