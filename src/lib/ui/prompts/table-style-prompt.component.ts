/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ChangeDetectionStrategy,
  Component,
  inject,
} from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { NgStyle } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';
import type {
  TableStyleMenuEntry,
  TableStylePromptRequest,
} from '../ui-host.types';

/**
 * Table style prompt — a filterable list of the document's custom table
 * styles with a small preview per row. Resolves the selected `styleName`
 * string, or `undefined` on cancel.
 */
@Component({
  selector: 'licit-table-style-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatDialogModule, NgStyle],
  template: `
    <h2 mat-dialog-title>Table Style</h2>
    <mat-dialog-content>
      <input
        class="licit-prompt__input"
        type="search"
        placeholder="Search styles"
        aria-label="Search table styles"
        [value]="filter"
        (input)="onFilter($event)"
      />
      <div class="licit-tablestyle__list" role="listbox">
        @for (entry of visibleEntries(); track entry.styleName) {
          <button
            type="button"
            role="option"
            class="licit-tablestyle__row"
            [class.licit-tablestyle__row--active]="
              entry.styleName === data.selectedStyleName
            "
            [attr.aria-selected]="
              entry.styleName === data.selectedStyleName
            "
            (click)="select(entry)"
          >
            <span class="licit-tablestyle__name">{{ entry.styleName }}</span>
            @if (entry.level) {
              <span
                class="licit-tablestyle__level"
                [class.licit-tablestyle__level--bold]="entry.boldNumbering"
                >{{ entry.level }}</span
              >
            }
            @if (entry.bulletSymbol) {
              <span
                class="licit-tablestyle__bullet"
                [style.color]="entry.bulletColor"
                >{{ entry.bulletSymbol }}</span
              >
            }
            <span
              class="licit-tablestyle__sample"
              [ngStyle]="entry.previewStyle"
              >AaBbCcDd</span
            >
          </button>
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button type="button" (click)="cancel()">Cancel</button>
    </mat-dialog-actions>
  `,
  styles: [
    PROMPT_DIALOG_STYLES,
    `
      .licit-tablestyle__list {
        display: flex;
        flex-direction: column;
        gap: 2px;
        max-height: 320px;
        overflow: auto;
        margin-top: 8px;
      }
      .licit-tablestyle__row {
        display: flex;
        align-items: baseline;
        gap: 10px;
        width: 100%;
        padding: 6px 8px;
        border: none;
        background: transparent;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .licit-tablestyle__row:hover {
        background: var(--mat-sys-surface-container);
      }
      .licit-tablestyle__row--active {
        background: var(--mat-sys-primary-container);
      }
      .licit-tablestyle__name {
        min-width: 140px;
      }
      .licit-tablestyle__level--bold {
        font-weight: bold;
      }
      .licit-tablestyle__sample {
        margin-left: auto;
        opacity: 0.8;
      }
    `,
  ],
})
export class LicitTableStylePromptComponent {
  private readonly dialogRef =
    inject<MatDialogRef<LicitTableStylePromptComponent, string | undefined>>(
      MatDialogRef
    );
  protected readonly data = inject<TableStylePromptRequest>(MAT_DIALOG_DATA);

  /** Current search filter text. */
  protected filter = '';

  /**
   * Entries matching the current filter.
   * @returns The visible style entries.
   */
  protected visibleEntries(): TableStyleMenuEntry[] {
    const term = this.filter.trim().toLowerCase();
    if (!term) {
      return this.data.styles;
    }
    return this.data.styles.filter((entry) =>
      entry.styleName.toLowerCase().includes(term)
    );
  }

  /**
   * Track the search filter.
   * @param event - The input event.
   */
  protected onFilter(event: Event): void {
    this.filter = (event.target as HTMLInputElement).value;
  }

  /**
   * Resolve the chosen style name.
   * @param entry - The clicked entry.
   */
  protected select(entry: TableStyleMenuEntry): void {
    this.dialogRef.close(entry.styleName);
  }

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }
}
