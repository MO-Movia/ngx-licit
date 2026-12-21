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
import { FormsModule } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import type { JsonEditorPromptRequest } from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/** Result resolved by {@link LicitJsonEditorPromptComponent}. */
export interface JsonEditorPromptResult {
  json: unknown;
}

/**
 * Raw JSON editor prompt — a textarea pre-populated with the request's JSON
 * value; the text must parse before saving. Resolves `{json}` or `undefined`
 * on cancel.
 */
@Component({
  selector: 'licit-json-editor-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Edit JSON</h2>
    <mat-dialog-content>
      @if (error()) {
        <div class="licit-prompt__error">{{ error() }}</div>
      }
      <div class="licit-prompt__field">
        <textarea
          class="licit-json-editor__textarea"
          rows="16"
          spellcheck="false"
          [(ngModel)]="text"
          aria-label="JSON source"
        ></textarea>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button type="button" (click)="cancel()">Cancel</button>
      <button mat-flat-button type="button" (click)="apply()">Save</button>
    </mat-dialog-actions>
  `,
  styles: [
    PROMPT_DIALOG_STYLES,
    `
      .licit-json-editor__textarea {
        font-family: monospace;
        min-width: 480px;
      }
    `,
  ],
})
export class LicitJsonEditorPromptComponent {
  private readonly dialogRef =
    inject<
      MatDialogRef<LicitJsonEditorPromptComponent, JsonEditorPromptResult>
    >(MatDialogRef);

  /** Bound JSON text. */
  protected text: string;
  /** Parse error message. */
  protected readonly error = signal('');

  constructor() {
    const data = inject<JsonEditorPromptRequest>(MAT_DIALOG_DATA);
    this.text =
      data?.json === undefined
        ? '{}'
        : JSON.stringify(data.json, null, 2) ?? '{}';
  }

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Validate and resolve the parsed JSON. */
  protected apply(): void {
    try {
      const json: unknown = JSON.parse(this.text);
      this.dialogRef.close({ json });
    } catch {
      this.error.set('Invalid JSON — please fix the syntax and try again.');
    }
  }
}
