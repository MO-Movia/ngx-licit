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
import type { AlertPromptRequest } from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/**
 * Simple modal alert prompt (title + content). Resolves `true` when the user
 * acknowledges the alert; `undefined` when dismissed via backdrop/Escape.
 */
@Component({
  selector: 'licit-alert-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatDialogModule],
  template: `
    @if (data.title) {
      <h2 mat-dialog-title>{{ data.title }}</h2>
    }
    <mat-dialog-content>
      <p class="licit-alert__content">{{ data.content }}</p>
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-flat-button type="button" (click)="ok()">OK</button>
    </mat-dialog-actions>
  `,
  styles: [
    PROMPT_DIALOG_STYLES,
    `
      .licit-alert__content {
        white-space: pre-wrap;
      }
    `,
  ],
})
export class LicitAlertPromptComponent {
  /** Request data supplied via {@link MAT_DIALOG_DATA}. */
  protected readonly data =
    inject<AlertPromptRequest>(MAT_DIALOG_DATA, { optional: true }) ?? {};

  private readonly dialogRef =
    inject<MatDialogRef<LicitAlertPromptComponent, boolean>>(MatDialogRef);

  /** Acknowledge the alert. */
  protected ok(): void {
    this.dialogRef.close(true);
  }
}
