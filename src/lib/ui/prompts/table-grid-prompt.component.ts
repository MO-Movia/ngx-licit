/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/** Smallest grid dimension shown regardless of selection (legacy parity). */
const MIN_GRID_SIZE = 5;
/** Largest dimension accepted through the picker (legacy parity). */
const MAX_INPUT_SIZE = 100;

/**
 * Parses a manual rows/columns entry. Returns the dimension when it is a
 * whole number inside `1..MAX_INPUT_SIZE`, `null` otherwise.
 * @param raw - The raw input value.
 * @returns The parsed dimension or `null` when invalid.
 */
function parseDimension(raw: string): number | null {
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value < 1 || value > MAX_INPUT_SIZE) {
    return null;
  }
  return value;
}

/** Result resolved by {@link LicitTableGridPromptComponent}. */
export interface TableGridPromptResult {
  rows: number;
  cols: number;
}

/**
 * Table grid-size picker. The user hovers the grid to preview a table size
 * and clicks to choose it. Like the legacy picker, the grid always renders
 * one row/column beyond the current selection so it expands on hover up to
 * any size; the manual inputs also accept arbitrary dimensions and the
 * hovered size fills them for reference. Resolves `{rows, cols}` or
 * `undefined` on cancel.
 */
@Component({
  selector: 'licit-table-grid-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <mat-dialog-content>
      <form
        class="licit-grid__form"
        (submit)="$event.preventDefault(); submitManual()"
      >
        <label>
          Rows
          <input
            type="number"
            min="1"
            [attr.max]="maxInputSize"
            [value]="rowText()"
            (input)="onManualRows($event)"
          />
        </label>
        <span class="licit-grid__times">×</span>
        <label>
          Columns
          <input
            type="number"
            min="1"
            [attr.max]="maxInputSize"
            [value]="colText()"
            (input)="onManualCols($event)"
          />
        </label>
        <button
          mat-button
          type="submit"
          [disabled]="!canInsert()"
        >
          Insert
        </button>
      </form>
      <div class="licit-prompt__hint">
        {{ hoverRows() }} × {{ hoverCols() }}
      </div>
      <div class="licit-grid" role="grid" aria-label="Table size">
        @for (row of rows(); track row) {
          <div class="licit-grid__row" role="row">
            @for (col of cols(); track col) {
              <button
                type="button"
                role="gridcell"
                class="licit-grid__cell"
                [class.licit-grid__cell--active]="isActive(row, col)"
                [attr.aria-label]="row + 1 + ' x ' + (col + 1)"
                (mouseenter)="hover(row + 1, col + 1)"
                (focus)="hover(row + 1, col + 1)"
                (click)="pick(row + 1, col + 1)"
              ></button>
            }
          </div>
        }
      </div>
    </mat-dialog-content>
  `,
  styles: [
    PROMPT_DIALOG_STYLES,
    `
      .licit-grid {
        max-height: 45vh;
        max-width: 75vw;
        overflow: auto;
        width: max-content;
      }
      .licit-grid__row {
        display: flex;
        gap: 2px;
        margin-bottom: 2px;
      }
      .licit-grid__cell {
        width: 18px;
        height: 18px;
        border: 1px solid var(--mat-sys-outline);
        background: var(--mat-sys-surface);
        padding: 0;
        cursor: pointer;
      }
      .licit-grid__cell--active {
        background: var(--mat-sys-primary);
        border-color: var(--mat-sys-primary);
      }
      .licit-grid__form {
        display: flex;
        align-items: center;
        gap: 8px;
        border-top: 1px solid var(--mat-sys-outline-variant);
        margin-top: 8px;
        padding-top: 8px;
      }
      .licit-grid__form label {
        display: flex;
        align-items: center;
        gap: 6px;
        font: inherit;
      }
      .licit-grid__form input {
        width: 56px;
        font: inherit;
      }
    `,
  ],
})
export class LicitTableGridPromptComponent {
  private readonly dialogRef =
    inject<
      MatDialogRef<LicitTableGridPromptComponent, TableGridPromptResult>
    >(MatDialogRef);

  /**
   * Row indices rendered in the grid — grows one row past the current
   * selection (and past manual entries) so any size is reachable, capped at
   * `MAX_INPUT_SIZE`. Never shrinks below `MIN_GRID_SIZE`.
   */
  protected readonly rows = computed(() =>
    Array.from(
      {
        length: Math.min(
          MAX_INPUT_SIZE,
          Math.max(MIN_GRID_SIZE, this.hoverRows() + 1)
        ),
      },
      (_v, i) => i
    )
  );
  /** Column indices rendered in the grid — same expansion as `rows`. */
  protected readonly cols = computed(() =>
    Array.from(
      {
        length: Math.min(
          MAX_INPUT_SIZE,
          Math.max(MIN_GRID_SIZE, this.hoverCols() + 1)
        ),
      },
      (_v, i) => i
    )
  );

  /** Largest dimension accepted through the manual inputs. */
  protected readonly maxInputSize = MAX_INPUT_SIZE;

  /** Currently previewed row count. */
  protected readonly hoverRows = signal(1);
  /** Currently previewed column count. */
  protected readonly hoverCols = signal(1);
  /** Manual rows entry — mirrors the preview while grid-hovering. */
  protected readonly rowText = signal('1');
  /** Manual columns entry — mirrors the preview while grid-hovering. */
  protected readonly colText = signal('1');

  /**
   * Whether the cell is inside the previewed rectangle.
   * @param row - Zero-based row index.
   * @param col - Zero-based column index.
   * @returns True when highlighted.
   */
  protected isActive(row: number, col: number): boolean {
    return row < this.hoverRows() && col < this.hoverCols();
  }

  /**
   * Update the previewed size.
   * @param rows - One-based row count.
   * @param cols - One-based column count.
   */
  protected hover(rows: number, cols: number): void {
    this.hoverRows.set(rows);
    this.hoverCols.set(cols);
    this.rowText.set(String(rows));
    this.colText.set(String(cols));
  }

  /**
   * Sync the preview from the manual rows input.
   * @param event - The input event.
   */
  protected onManualRows(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.rowText.set(raw);
    const parsed = parseDimension(raw);
    if (parsed !== null) {
      this.hoverRows.set(parsed);
    }
  }

  /**
   * Sync the preview from the manual columns input.
   * @param event - The input event.
   */
  protected onManualCols(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.colText.set(raw);
    const parsed = parseDimension(raw);
    if (parsed !== null) {
      this.hoverCols.set(parsed);
    }
  }

  /**
   * Whether both manual entries parse inside `1..MAX_INPUT_SIZE`.
   * @returns True when the Insert button can commit.
   */
  protected canInsert(): boolean {
    return (
      parseDimension(this.rowText()) !== null &&
      parseDimension(this.colText()) !== null
    );
  }

  /**
   * Commit the manual entries — supports sizes beyond the visible grid,
   * like the legacy picker's 100×100 cap.
   */
  protected submitManual(): void {
    const rows = parseDimension(this.rowText());
    const cols = parseDimension(this.colText());
    if (rows !== null && cols !== null) {
      this.dialogRef.close({ rows, cols });
    }
  }

  /**
   * Resolve the chosen size.
   * @param rows - One-based row count.
   * @param cols - One-based column count.
   */
  protected pick(rows: number, cols: number): void {
    this.dialogRef.close({ rows, cols });
  }
}
