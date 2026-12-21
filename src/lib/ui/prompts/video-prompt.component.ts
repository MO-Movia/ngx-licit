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
import type { VideoPromptRequest } from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/**
 * Result resolved by {@link LicitVideoPromptComponent}. Matches the legacy
 * `VideoEditorState` shape consumed by `insertIFrame`.
 */
export interface VideoPromptResult {
  id: string;
  src: string;
  width: number;
  height: number;
  validValue: boolean;
}

/**
 * Video properties prompt (id or URL + dimensions). Resolves
 * {@link VideoPromptResult} or `undefined` on cancel.
 */
@Component({
  selector: 'licit-video-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Insert / Edit Video</h2>
    <mat-dialog-content>
      <div class="licit-prompt__field">
        <label for="licit-video-src">Video URL or embed source</label>
        <input
          id="licit-video-src"
          type="url"
          [(ngModel)]="src"
          placeholder="https://"
        />
      </div>
      <div class="licit-prompt__field">
        <label for="licit-video-id">Video ID (optional)</label>
        <input id="licit-video-id" type="text" [(ngModel)]="id" />
      </div>
      <div class="licit-prompt__row">
        <div class="licit-prompt__field">
          <label for="licit-video-width">Width (px)</label>
          <input
            id="licit-video-width"
            type="number"
            min="1"
            [(ngModel)]="width"
          />
        </div>
        <div class="licit-prompt__field">
          <label for="licit-video-height">Height (px)</label>
          <input
            id="licit-video-height"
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
        [disabled]="!src.trim() && !id.trim()"
        (click)="apply()"
      >
        Apply
      </button>
    </mat-dialog-actions>
  `,
  styles: [PROMPT_DIALOG_STYLES],
})
export class LicitVideoPromptComponent {
  private readonly dialogRef =
    inject<MatDialogRef<LicitVideoPromptComponent, VideoPromptResult>>(
      MatDialogRef
    );
  private readonly data = inject<VideoPromptRequest>(MAT_DIALOG_DATA);

  /** Bound video id field. */
  protected id = this.data.id ?? '';
  /** Bound video source field. */
  protected src = this.data.src ?? '';
  /** Bound width field. */
  protected width = this.data.width ?? 640;
  /** Bound height field. */
  protected height = this.data.height ?? 360;

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Resolve the entered video config. */
  protected apply(): void {
    this.dialogRef.close({
      id: this.id.trim(),
      src: this.src.trim(),
      width: this.width,
      height: this.height,
      validValue: true,
    });
  }
}
