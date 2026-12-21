/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MoColorPickerComponent } from '../../components/color-picker/color-picker.component';
import type { ColorPromptRequest } from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/**
 * Result resolved by {@link LicitColorPromptComponent}. `color` is the picked
 * hex value, `null` when the user picked "no color" (only possible when the
 * request enabled `showCheckbox`). `selectedOption` carries the surface
 * variant back to the caller.
 */
export interface ColorPromptResult {
  color: string | null;
  selectedOption?: string;
  /** Border sides picked when `showCheckbox` was enabled (table borders). */
  selectedPosition?: string[];
}

/**
 * Border sides offered when the request enables `showCheckbox` (table
 * borders) — mirrors the legacy color editor's Top/Bottom/Left/Right
 * checkboxes, with `Top` pre-checked.
 */
const BORDER_SIDES = ['Top', 'Bottom', 'Left', 'Right'] as const;

/**
 * Color prompt wrapping the existing {@link MoColorPickerComponent} palette.
 * Resolves {@link ColorPromptResult} or `undefined` on cancel.
 */
@Component({
  selector: 'licit-color-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MoColorPickerComponent,
  ],
  template: `
    <h2 mat-dialog-title>{{ title }}</h2>
    <mat-dialog-content>
      @if (data.showCheckbox) {
        <div class="licit-prompt__positions">
          @for (side of borderSides; track side) {
            <mat-checkbox
              [checked]="positions().includes(side)"
              (change)="togglePosition(side)"
              >{{ side }}</mat-checkbox
            >
          }
        </div>
      }
      <licit-color-picker
        [runtime]="data.runtime"
        (selectedColorChanged)="onColor($event)"
      ></licit-color-picker>
      @if (data.showCheckbox) {
        <button
          type="button"
          class="licit-prompt__no-color"
          (click)="onNoColor()"
        >
          No color
        </button>
      }
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button type="button" (click)="cancel()">Cancel</button>
    </mat-dialog-actions>
  `,
  styles: [
    PROMPT_DIALOG_STYLES,
    `
      .licit-prompt__no-color {
        display: block;
        margin-top: 8px;
        font: inherit;
      }
      .licit-prompt__positions {
        display: flex;
        gap: 13px;
        margin-top: 4px;
      }
    `,
  ],
})
export class LicitColorPromptComponent {
  /** Request data supplied via {@link MAT_DIALOG_DATA}. */
  protected readonly data = inject<ColorPromptRequest>(MAT_DIALOG_DATA);
  /** Border sides shown when `showCheckbox` is set. */
  protected readonly borderSides = BORDER_SIDES;
  /** Checked border sides — `Top` pre-checked like the legacy editor. */
  protected readonly positions = signal<string[]>(['Top']);
  private readonly dialogRef =
    inject<MatDialogRef<LicitColorPromptComponent, ColorPromptResult>>(
      MatDialogRef
    );

  /** Dialog title derived from the request variant. */
  protected get title(): string {
    if (this.data.variant === 'highlight') {
      return 'Text highlight color';
    }
    if (this.data.variant === 'table') {
      return 'Table color';
    }
    return 'Text color';
  }

  /**
   * Toggle a border side checkbox.
   * @param side - The side toggled.
   */
  protected togglePosition(side: string): void {
    this.positions.update((current) =>
      current.includes(side)
        ? current.filter((pos) => pos !== side)
        : [...current, side]
    );
  }

  /**
   * Close with the picked color.
   * @param color - Picked hex color.
   */
  protected onColor(color: string): void {
    this.dialogRef.close({
      color,
      selectedOption: this.data.variant,
      selectedPosition: this.data.showCheckbox
        ? this.positions()
        : undefined,
    });
  }

  /** Close with a `null` color (the "no color" option). */
  protected onNoColor(): void {
    this.dialogRef.close({
      color: null,
      selectedOption: 'none',
      selectedPosition: this.data.showCheckbox
        ? this.positions()
        : undefined,
    });
  }

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }
}
