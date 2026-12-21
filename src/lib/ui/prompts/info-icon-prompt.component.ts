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
import type { InfoIconPromptRequest } from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/** Icon choices offered by the info-icon prompt. */
const INFO_ICONS = [
  'info-circle',
  'exclamation-triangle',
  'question-circle',
  'check-circle',
  'lightbulb-o',
  'flag',
  'bookmark',
  'star',
];

/** Result resolved by {@link LicitInfoIconPromptComponent}. */
export interface InfoIconPromptResult {
  name: string;
  description: string;
  mode?: string;
}

/**
 * Info-icon create/edit prompt — icon choice plus HTML/text description.
 * Resolves {@link InfoIconPromptResult} or `undefined` on cancel.
 */
@Component({
  selector: 'licit-info-icon-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>
      {{ data.mode === 'edit' ? 'Edit Info Icon' : 'Insert Info Icon' }}
    </h2>
    <mat-dialog-content>
      <div class="licit-prompt__field">
        <span id="licit-info-icon-label">Icon</span>
        <div
          class="licit-info__icons"
          role="radiogroup"
          aria-labelledby="licit-info-icon-label"
        >
          @for (icon of icons; track icon) {
            <button
              type="button"
              role="radio"
              class="licit-info__icon"
              [class.licit-info__icon--active]="name === icon"
              [attr.aria-checked]="name === icon"
              (click)="name = icon"
            >
              <span class="fa fa-{{ icon }}" aria-hidden="true"></span>
              {{ icon }}
            </button>
          }
        </div>
      </div>
      <div class="licit-prompt__field">
        <label for="licit-info-desc">Description</label>
        <textarea
          id="licit-info-desc"
          rows="5"
          [(ngModel)]="description"
        ></textarea>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button type="button" (click)="cancel()">Cancel</button>
      <button
        mat-flat-button
        type="button"
        [disabled]="!name || !description.trim()"
        (click)="apply()"
      >
        {{ data.mode === 'edit' ? 'Update' : 'Insert' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    PROMPT_DIALOG_STYLES,
    `
      .licit-info__icons {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .licit-info__icon {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        padding: 8px;
        border: 1px solid var(--mat-sys-outline);
        border-radius: 4px;
        background: var(--mat-sys-surface);
        font-size: 11px;
        cursor: pointer;
        min-width: 72px;
      }
      .licit-info__icon--active {
        border-color: var(--mat-sys-primary);
        outline: 2px solid var(--mat-sys-primary);
      }
    `,
  ],
})
export class LicitInfoIconPromptComponent {
  private readonly dialogRef =
    inject<
      MatDialogRef<LicitInfoIconPromptComponent, InfoIconPromptResult>
    >(MatDialogRef);

  /** Request data supplied via {@link MAT_DIALOG_DATA}. */
  protected readonly data = inject<InfoIconPromptRequest>(MAT_DIALOG_DATA);

  /** Rendered icon choices. */
  protected readonly icons = INFO_ICONS;

  /** Selected icon name. */
  protected name = '';
  /** Bound description field. */
  protected description = '';

  constructor() {
    const infoIcon = this.data.infoIcon;
    if (this.isRecord(infoIcon)) {
      const name = infoIcon['name'] ?? infoIcon['infoIcon'];
      if (typeof name === 'string') {
        this.name = name;
      }
      const description =
        infoIcon['description'] ?? infoIcon['infoIconDescription'];
      if (typeof description === 'string') {
        this.description = description;
      }
    }
  }

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Resolve the entered info icon. */
  protected apply(): void {
    this.dialogRef.close({
      name: this.name,
      description: this.description,
      mode: this.data.mode ?? 'create',
    });
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
