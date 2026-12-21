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
import type { DocLayoutPromptRequest } from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/** A named page size in CSS points (1/72 inch). */
interface PageSize {
  name: string;
  width: number;
  height: number;
}

/** Page-size presets mirroring the legacy doc-layout editor. */
const PAGE_SIZES: PageSize[] = [
  { name: 'Letter', width: 612, height: 792 },
  { name: 'Legal', width: 612, height: 1008 },
  { name: 'A4', width: 595, height: 842 },
  { name: 'A5', width: 420, height: 595 },
  { name: 'Custom', width: 0, height: 0 },
];

/**
 * Document layout prompt (page size + orientation). Resolves the doc attrs
 * (`{width, layout, ...}` merged over `initialValue`) or `undefined` on
 * cancel.
 */
@Component({
  selector: 'licit-doc-layout-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Document Layout</h2>
    <mat-dialog-content>
      <div class="licit-prompt__field">
        <label for="licit-layout-pagesize">Page size</label>
        <select
          id="licit-layout-pagesize"
          [(ngModel)]="pageSizeName"
          (ngModelChange)="onPageSizeChange()"
        >
          @for (size of pageSizes; track size.name) {
            <option [value]="size.name">{{ size.name }}</option>
          }
        </select>
      </div>
      <div class="licit-prompt__row">
        <div class="licit-prompt__field">
          <label for="licit-layout-width">Width (pt)</label>
          <input
            id="licit-layout-width"
            type="number"
            min="1"
            [(ngModel)]="width"
          />
        </div>
        <div class="licit-prompt__field">
          <label for="licit-layout-height">Height (pt)</label>
          <input
            id="licit-layout-height"
            type="number"
            min="1"
            [(ngModel)]="height"
          />
        </div>
      </div>
      <div class="licit-prompt__field">
        <label for="licit-layout-orientation">Layout</label>
        <select id="licit-layout-orientation" [(ngModel)]="layout">
          <option value="portrait">Portrait</option>
          <option value="landscape">Landscape</option>
        </select>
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
export class LicitDocLayoutPromptComponent {
  private readonly dialogRef =
    inject<
      MatDialogRef<LicitDocLayoutPromptComponent, Record<string, unknown>>
    >(MatDialogRef);
  private readonly data = inject<DocLayoutPromptRequest>(MAT_DIALOG_DATA);

  /** Rendered page-size options. */
  protected readonly pageSizes = PAGE_SIZES;

  /** Selected page-size preset name. */
  protected pageSizeName = 'Letter';
  /** Current doc width in points. */
  protected width = 612;
  /** Current doc height in points. */
  protected height = 792;
  /** Current doc layout. */
  protected layout: 'portrait' | 'landscape' = 'portrait';

  constructor() {
    const initial = this.data.initialValue ?? {};
    const initialWidth = this.toNumber(initial['width']);
    const initialLayout = initial['layout'];
    if (initialWidth) {
      this.width = initialWidth;
    }
    if (initialLayout === 'landscape') {
      this.layout = 'landscape';
    }
    const preset = PAGE_SIZES.find((size) => size.width === this.width);
    this.pageSizeName = preset ? preset.name : 'Custom';
    if (preset && this.layout === 'portrait') {
      this.height = preset.height;
    }
  }

  /** Apply the chosen preset's dimensions when a named size is selected. */
  protected onPageSizeChange(): void {
    const preset = PAGE_SIZES.find(
      (size) => size.name === this.pageSizeName
    );
    if (preset && preset.width > 0) {
      this.width = preset.width;
      this.height = preset.height;
    }
  }

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Resolve the layout attrs. */
  protected apply(): void {
    const width =
      this.layout === 'landscape'
        ? Math.max(this.width, this.height)
        : this.width;
    const height =
      this.layout === 'landscape'
        ? Math.min(this.width, this.height)
        : this.height;
    this.dialogRef.close({
      ...(this.data.initialValue ?? {}),
      width,
      height,
      layout: this.layout,
    });
  }

  private toNumber(value: unknown): number | undefined {
    const num = Number(value);
    return Number.isFinite(num) && num > 0 ? num : undefined;
  }
}
