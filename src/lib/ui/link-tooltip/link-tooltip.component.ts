/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';

/**
 * Anchored tooltip shown when the caret/hover sits on a link. Displays the
 * link target with Open / Edit / Remove / dismiss affordances. Mounting,
 * positioning and dismissal are handled by `LicitUiHostService`.
 */
@Component({
  selector: 'licit-link-tooltip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="licit-link-tooltip" role="tooltip">
      <a
        class="licit-link-tooltip__href"
        [href]="href()"
        target="_blank"
        rel="noopener noreferrer"
        (click)="$event.preventDefault(); openLink.emit()"
        >{{ displayHref() }}</a
      >
      <span class="licit-link-tooltip__actions">
        <button
          type="button"
          class="licit-link-tooltip__button"
          title="Open link"
          (click)="openLink.emit()"
        >
          Open
        </button>
        <button
          type="button"
          class="licit-link-tooltip__button"
          title="Edit link"
          (click)="editLink.emit()"
        >
          Edit
        </button>
        <button
          type="button"
          class="licit-link-tooltip__button"
          title="Remove link"
          (click)="removeLink.emit()"
        >
          Remove
        </button>
        <button
          type="button"
          class="licit-link-tooltip__button licit-link-tooltip__close"
          title="Dismiss"
          aria-label="Dismiss"
          (click)="cancelTooltip.emit()"
        >
          ✕
        </button>
      </span>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        background: var(--licit-menu-bg, var(--mat-sys-surface-container));
        color: var(--licit-menu-fg, var(--mat-sys-on-surface));
        border: 1px solid var(--licit-menu-border, var(--mat-sys-outline-variant));
        border-radius: 4px;
        box-shadow: 0 2px 8px color-mix(in srgb, var(--mat-sys-scrim) 25%, transparent);
        font-size: 13px;
      }
      .licit-link-tooltip {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        max-width: 360px;
      }
      .licit-link-tooltip__href {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        max-width: 200px;
      }
      .licit-link-tooltip__actions {
        display: flex;
        gap: 4px;
        white-space: nowrap;
      }
      .licit-link-tooltip__button {
        border: none;
        background: transparent;
        color: inherit;
        font: inherit;
        cursor: pointer;
        padding: 2px 4px;
      }
      .licit-link-tooltip__button:hover {
        text-decoration: underline;
      }
    `,
  ],
})
export class LicitLinkTooltipComponent {
  /** The link target displayed in the tooltip. */
  public readonly href = input.required<string>();

  /** Optional cap on the displayed URL length. */
  public readonly maxDisplayLength = input<number>(60);

  /** Displayed (possibly truncated) link target. */
  protected readonly displayHref = computed(() => {
    const value = this.href();
    const max = this.maxDisplayLength();
    return value.length > max ? `${value.slice(0, max)}…` : value;
  });

  /** User chose to open the link. */
  public readonly openLink = output<void>();
  /** User chose to edit the link. */
  public readonly editLink = output<void>();
  /** User chose to remove the link. */
  public readonly removeLink = output<void>();
  /** User dismissed the tooltip. */
  public readonly cancelTooltip = output<void>();
}
