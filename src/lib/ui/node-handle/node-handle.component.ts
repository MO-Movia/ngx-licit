/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';

/**
 * Trigger handle rendered into a node view's empty anchor container by
 * `attachNodeHandle`. Activation is reported to the feature via
 * `activate`, which receives the rendered element so the feature can
 * anchor a follow-up surface (e.g. {@link EditorUiHost.openMenu}).
 */
@Component({
  selector: 'licit-node-handle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="licit-node-handle__btn"
      [attr.aria-label]="label()"
      [title]="label()"
      (click)="onActivate()"
    >
      @if (icon()) {
        <span
          [class]="'licit-node-handle__icon ' + icon()"
          aria-hidden="true"
        ></span>
      } @else {
        <span class="licit-node-handle__glyph" aria-hidden="true">☰</span>
      }
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }
      .licit-node-handle__btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 20px;
        min-height: 20px;
        padding: 2px;
        border: none;
        border-radius: 3px;
        background: transparent;
        color: var(--licit-node-handle-color, #555);
        font: inherit;
        cursor: pointer;
        opacity: 0.6;
      }
      .licit-node-handle__btn:hover,
      .licit-node-handle__btn:focus-visible {
        opacity: 1;
        background: var(--licit-menu-hover, color-mix(in srgb, var(--mat-sys-on-surface) 8%, transparent));
        outline: none;
      }
      /* caretDown is the library's own hardcoded icon choice for
         dropdown triggers (see openTableCellMenu), so it ships a
         built-in rendering instead of relying on host icon classes — a
         host can still override the visuals through the same class.
         A border triangle keeps the glyph font-independent and inherits
         the trigger's text color. */
      .licit-node-handle__icon.caretDown {
        display: inline-block;
        width: 0;
        height: 0;
        border-left: 4px solid transparent;
        border-right: 4px solid transparent;
        border-top: 5px solid currentColor;
      }
    `,
  ],
})
export class LicitNodeHandleComponent {
  private readonly elementRef = inject(ElementRef);

  /** Accessibility label and tooltip for the trigger. */
  public readonly label = input<string | undefined>(undefined);
  /** Optional icon name rendered by the host's icon classes. */
  public readonly icon = input<string | undefined>(undefined);

  /** Emitted when the trigger is activated, carrying the rendered element. */
  public readonly activate = output<HTMLElement>();

  /** Report activation with the host element as the anchor. */
  protected onActivate(): void {
    this.activate.emit(this.elementRef.nativeElement as HTMLElement);
  }
}
