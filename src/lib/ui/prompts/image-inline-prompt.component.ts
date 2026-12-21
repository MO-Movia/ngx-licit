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
import type { ImageInlinePromptRequest } from '../ui-host.types';
import type { ImagePromptResult } from './image-url-prompt.component';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/**
 * Inline image editor (URL/alt/title/size). Resolves
 * {@link ImagePromptResult} or `undefined` on cancel.
 */
@Component({
  selector: 'licit-image-inline-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Image Properties</h2>
    <mat-dialog-content>
      <div class="licit-prompt__field">
        <label for="licit-iimg-src">Image URL</label>
        <input id="licit-iimg-src" type="url" required [(ngModel)]="src" />
      </div>
      <div class="licit-prompt__row">
        <div class="licit-prompt__field">
          <label for="licit-iimg-alt">Alt text</label>
          <input id="licit-iimg-alt" type="text" [(ngModel)]="alt" />
        </div>
        <div class="licit-prompt__field">
          <label for="licit-iimg-title">Title</label>
          <input id="licit-iimg-title" type="text" [(ngModel)]="title" />
        </div>
      </div>
      <div class="licit-prompt__row">
        <div class="licit-prompt__field">
          <label for="licit-iimg-width">Width (px)</label>
          <input
            id="licit-iimg-width"
            type="number"
            min="1"
            [(ngModel)]="width"
          />
        </div>
        <div class="licit-prompt__field">
          <label for="licit-iimg-height">Height (px)</label>
          <input
            id="licit-iimg-height"
            type="number"
            min="1"
            [(ngModel)]="height"
          />
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button type="button" (click)="cancel()">Cancel</button>
      <button
        mat-flat-button
        type="button"
        [disabled]="!src.trim()"
        (click)="apply()"
      >
        Apply
      </button>
    </mat-dialog-actions>
  `,
  styles: [PROMPT_DIALOG_STYLES],
})
export class LicitImageInlinePromptComponent {
  private readonly dialogRef =
    inject<MatDialogRef<LicitImageInlinePromptComponent, ImagePromptResult>>(
      MatDialogRef
    );
  private readonly data = inject<ImageInlinePromptRequest>(MAT_DIALOG_DATA);

  /** Bound image URL field. */
  protected src = this.data.src ?? '';
  /** Bound alt text field. */
  protected alt = this.data.alt ?? '';
  /** Bound title field. */
  protected title = this.data.title ?? '';
  /** Bound width field. */
  protected width = this.data.width;
  /** Bound height field. */
  protected height = this.data.height;

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Resolve the edited image attrs. */
  protected apply(): void {
    this.dialogRef.close({
      src: this.src.trim(),
      alt: this.alt,
      title: this.title,
      width: this.width,
      height: this.height,
    });
  }
}
