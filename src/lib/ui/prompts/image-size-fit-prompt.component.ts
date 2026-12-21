/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ChangeDetectionStrategy,
  Component,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import type { ImageSizeFitPromptRequest } from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/** Result resolved by {@link LicitImageSizeFitPromptComponent}. */
export interface ImageSizeFitPromptResult {
  width: number;
  height: number;
}

/**
 * Image size/fit prompt — edit pixel dimensions directly, fit to the
 * container width, or reset to the original size. Resolves
 * {@link ImageSizeFitPromptResult} or `undefined` on cancel.
 */
@Component({
  selector: 'licit-image-size-fit-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Image Size</h2>
    <mat-dialog-content>
      <div class="licit-prompt__row">
        <div class="licit-prompt__field">
          <label for="licit-fit-width">Width (px)</label>
          <input
            id="licit-fit-width"
            type="number"
            min="1"
            [(ngModel)]="width"
            (ngModelChange)="onWidthChange()"
          />
        </div>
        <div class="licit-prompt__field">
          <label for="licit-fit-height">Height (px)</label>
          <input
            id="licit-fit-height"
            type="number"
            min="1"
            [(ngModel)]="height"
          />
        </div>
      </div>
      <div class="licit-prompt__row">
        @if (data.maxWidth) {
          <button mat-button type="button" (click)="fitToContainer()">
            Fit to width ({{ data.maxWidth }}px)
          </button>
        }
        @if (data.canReset && data.originalWidth) {
          <button mat-button type="button" (click)="reset()">
            Reset to original
          </button>
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button type="button" (click)="cancel()">Cancel</button>
      <button
        mat-flat-button
        type="button"
        [disabled]="!width || !height"
        (click)="apply()"
      >
        Apply
      </button>
    </mat-dialog-actions>
  `,
  styles: [PROMPT_DIALOG_STYLES],
})
export class LicitImageSizeFitPromptComponent {
  private readonly dialogRef =
    inject<
      MatDialogRef<LicitImageSizeFitPromptComponent, ImageSizeFitPromptResult>
    >(MatDialogRef);

  /** Request data supplied via {@link MAT_DIALOG_DATA}. */
  protected readonly data =
    inject<ImageSizeFitPromptRequest>(MAT_DIALOG_DATA);

  /** Bound width field. */
  protected width = this.data.width;
  /** Bound height field. */
  protected height = this.data.height;

  /** Keep the aspect ratio when the width changes. */
  protected onWidthChange(): void {
    if (!this.data.width || !this.width) {
      return;
    }
    const ratio = this.data.height / this.data.width;
    this.height = Math.round(this.width * ratio);
  }

  /** Fit the image to the container width, preserving aspect ratio. */
  protected fitToContainer(): void {
    if (!this.data.maxWidth || !this.width) {
      return;
    }
    const ratio = this.height / this.width;
    this.width = this.data.maxWidth;
    this.height = Math.round(this.width * ratio);
  }

  /** Restore the original dimensions when provided. */
  protected reset(): void {
    if (this.data.originalWidth) {
      this.width = this.data.originalWidth;
    }
    if (this.data.originalHeight) {
      this.height = this.data.originalHeight;
    }
  }

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Resolve the chosen size. */
  protected apply(): void {
    this.dialogRef.close({ width: this.width, height: this.height });
  }
}
