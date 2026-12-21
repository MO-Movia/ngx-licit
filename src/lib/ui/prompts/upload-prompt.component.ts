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
import { MatButtonModule } from '@angular/material/button';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/** Configuration supplied to {@link LicitUploadPromptComponent}. */
export interface UploadPromptData {
  title?: string;
  label?: string;
  accept?: string;
}

/**
 * Generic file-pick prompt used for image and video uploads. The dialog
 * resolves the picked `File`; the host service performs the actual upload
 * through the registered runtime (or falls back to a data URL).
 */
@Component({
  selector: 'licit-upload-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>{{ data.title ?? 'Upload' }}</h2>
    <mat-dialog-content>
      <div class="licit-prompt__field">
        <label for="licit-upload-file">{{ data.label ?? 'File' }}</label>
        <input
          id="licit-upload-file"
          type="file"
          [accept]="data.accept ?? '*/*'"
          (change)="onFile($event)"
        />
      </div>
      @if (fileName) {
        <div class="licit-prompt__hint">{{ fileName }}</div>
      }
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button type="button" (click)="cancel()">Cancel</button>
      <button
        mat-flat-button
        type="button"
        [disabled]="!file"
        (click)="apply()"
      >
        Upload
      </button>
    </mat-dialog-actions>
  `,
  styles: [PROMPT_DIALOG_STYLES],
})
export class LicitUploadPromptComponent {
  private readonly dialogRef =
    inject<MatDialogRef<LicitUploadPromptComponent, File>>(MatDialogRef);

  /** Dialog configuration supplied via {@link MAT_DIALOG_DATA}. */
  protected readonly data =
    inject<UploadPromptData>(MAT_DIALOG_DATA, { optional: true }) ?? {};

  /** Picked file. */
  protected file?: File;
  /** Picked file name shown beneath the input. */
  protected fileName = '';

  /**
   * Store the file picked by the input.
   * @param event - The input change event.
   */
  protected onFile(event: Event): void {
    const inputEl = event.target;
    if (!(inputEl instanceof HTMLInputElement)) {
      return;
    }
    this.file = inputEl.files?.[0];
    this.fileName = this.file?.name ?? '';
  }

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Resolve the picked file. */
  protected apply(): void {
    if (this.file) {
      this.dialogRef.close(this.file);
    }
  }
}
