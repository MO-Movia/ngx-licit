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
import type {
  ImageUrlPromptRequest,
} from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/** Result resolved by the image URL / inline image prompts. */
export interface ImagePromptResult {
  src: string;
  alt?: string;
  title?: string;
  width?: number;
  height?: number;
}

/**
 * "Insert image by URL" prompt. Resolves {@link ImagePromptResult} or
 * `undefined` on cancel.
 */
@Component({
  selector: 'licit-image-url-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Insert Image</h2>
    <mat-dialog-content>
      <div class="licit-prompt__field">
        <label for="licit-img-src">Image URL</label>
        <input
          id="licit-img-src"
          type="url"
          required
          [(ngModel)]="src"
          placeholder="https://"
        />
      </div>
      <div class="licit-prompt__field">
        <label for="licit-img-alt">Alt text</label>
        <input id="licit-img-alt" type="text" [(ngModel)]="alt" />
      </div>
      <div class="licit-prompt__field">
        <label for="licit-img-title">Title</label>
        <input id="licit-img-title" type="text" [(ngModel)]="title" />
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
        Insert
      </button>
    </mat-dialog-actions>
  `,
  styles: [PROMPT_DIALOG_STYLES],
})
export class LicitImageUrlPromptComponent {
  private readonly dialogRef =
    inject<MatDialogRef<LicitImageUrlPromptComponent, ImagePromptResult>>(
      MatDialogRef
    );
  private readonly data = inject<ImageUrlPromptRequest>(MAT_DIALOG_DATA);

  /** Bound image URL field. */
  protected src = this.data.src ?? '';
  /** Bound alt text field. */
  protected alt = this.data.alt ?? '';
  /** Bound title field. */
  protected title = this.data.title ?? '';

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Resolve the entered image. */
  protected apply(): void {
    this.dialogRef.close({
      src: this.src.trim(),
      alt: this.alt,
      title: this.title,
    });
  }
}
