/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import type { ImageCropPromptRequest } from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/** Crop rectangle in natural image pixels. */
export interface ImageCropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Result resolved by {@link LicitImageCropPromptComponent}. */
export interface ImageCropPromptResult {
  crop: ImageCropRect;
  cropData: { left: number; top: number; width: number; height: number };
  croppedBase64: string;
}

const MAX_DISPLAY = 480;
const MIN_CROP = 10;

interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Canvas-based image crop prompt — a functional Angular equivalent of the
 * removed `CropImagePopup`. The crop rectangle is draggable and resizable via
 * its bottom-right handle; applying resolves
 * {@link ImageCropPromptResult} (the crop rect plus the cropped image as a
 * PNG data URL).
 */
@Component({
  selector: 'licit-image-crop-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Crop Image</h2>
    <mat-dialog-content>
      @if (error()) {
        <div class="licit-prompt__error">{{ error() }}</div>
      }
      <div #stage class="licit-crop__stage" [style.width.px]="displayWidth()">
        <img
          #img
          class="licit-crop__img"
          [src]="data.src"
          alt="Crop target"
          draggable="false"
          (load)="onImageLoad()"
          (error)="onImageError()"
        />
        @if (loaded()) {
          <div
            class="licit-crop__box"
            [style.left.px]="crop().x"
            [style.top.px]="crop().y"
            [style.width.px]="crop().w"
            [style.height.px]="crop().h"
            (pointerdown)="startMove($event)"
          >
            <span
              class="licit-crop__handle"
              role="presentation"
              (pointerdown)="startResize($event)"
            ></span>
          </div>
        }
      </div>
      <div class="licit-prompt__hint">
        Drag the box to move it; drag the corner to resize.
      </div>
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button type="button" (click)="cancel()">Cancel</button>
      <button
        mat-flat-button
        type="button"
        [disabled]="!loaded()"
        (click)="apply()"
      >
        Apply
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    PROMPT_DIALOG_STYLES,
    `
      .licit-crop__stage {
        position: relative;
        line-height: 0;
        user-select: none;
        max-width: 100%;
      }
      .licit-crop__img {
        width: 100%;
        display: block;
      }
      .licit-crop__box {
        position: absolute;
        border: 1px solid var(--mat-sys-primary);
        box-shadow: 0 0 0 9999px color-mix(in srgb, var(--mat-sys-scrim) 45%, transparent);
        cursor: move;
        touch-action: none;
      }
      .licit-crop__handle {
        position: absolute;
        right: -6px;
        bottom: -6px;
        width: 12px;
        height: 12px;
        background: var(--mat-sys-primary);
        border: 1px solid var(--mat-sys-on-primary);
        cursor: nwse-resize;
      }
    `,
  ],
})
export class LicitImageCropPromptComponent {
  /** Request data supplied via {@link MAT_DIALOG_DATA}. */
  protected readonly data = inject<ImageCropPromptRequest>(MAT_DIALOG_DATA);

  private readonly dialogRef =
    inject<MatDialogRef<LicitImageCropPromptComponent, ImageCropPromptResult>>(
      MatDialogRef
    );

  private readonly imageEl =
    viewChild<ElementRef<HTMLImageElement>>('img');

  /** Whether the source image finished loading. */
  protected readonly loaded = signal(false);
  /** Load/display error message. */
  protected readonly error = signal('');
  /** Displayed image width in CSS pixels. */
  protected readonly displayWidth = signal(MAX_DISPLAY);
  /** Crop rect in displayed image pixels. */
  protected readonly crop = signal<CropBox>({ x: 0, y: 0, w: 0, h: 0 });

  private scale = 1;
  private dragState?: {
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    box: CropBox;
  };

  /** Initialize the crop box once the image has loaded. */
  protected onImageLoad(): void {
    const img = this.imageEl()?.nativeElement;
    if (!img || !img.naturalWidth) {
      return;
    }
    this.scale =
      Math.min(MAX_DISPLAY, img.naturalWidth) / img.naturalWidth;
    const w = img.naturalWidth * this.scale;
    const h = img.naturalHeight * this.scale;
    this.displayWidth.set(w);
    const size = Math.min(w, h) * 0.6;
    this.crop.set({
      x: (w - size) / 2,
      y: (h - size) / 2,
      w: size,
      h: size,
    });
    this.loaded.set(true);
  }

  /** Surface a friendly error when the source fails to load. */
  protected onImageError(): void {
    this.error.set('Unable to load the image.');
  }

  /**
   * Begin moving the crop box.
   * @param event - The pointerdown event.
   */
  protected startMove(event: PointerEvent): void {
    this.beginDrag(event, 'move');
  }

  /**
   * Begin resizing the crop box.
   * @param event - The pointerdown event.
   */
  protected startResize(event: PointerEvent): void {
    event.stopPropagation();
    this.beginDrag(event, 'resize');
  }

  private beginDrag(event: PointerEvent, mode: 'move' | 'resize'): void {
    event.preventDefault();
    this.dragState = {
      mode,
      startX: event.clientX,
      startY: event.clientY,
      box: { ...this.crop() },
    };
    const stage = (event.target as HTMLElement).closest('.licit-crop__stage');
    stage?.addEventListener('pointermove', this.onPointerMove);
    stage?.addEventListener('pointerup', this.onPointerUp);
    stage?.addEventListener('pointerleave', this.onPointerUp);
  }

  private readonly onPointerMove = (event: Event): void => {
    const drag = this.dragState;
    if (!drag || !(event instanceof PointerEvent)) {
      return;
    }
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const img = this.imageEl()?.nativeElement;
    if (!img) {
      return;
    }
    const bounds = { w: img.clientWidth, h: img.clientHeight };
    if (drag.mode === 'move') {
      this.crop.set({
        ...drag.box,
        x: this.clamp(drag.box.x + dx, 0, bounds.w - drag.box.w),
        y: this.clamp(drag.box.y + dy, 0, bounds.h - drag.box.h),
      });
    } else {
      this.crop.set({
        ...drag.box,
        w: this.clamp(drag.box.w + dx, MIN_CROP, bounds.w - drag.box.x),
        h: this.clamp(drag.box.h + dy, MIN_CROP, bounds.h - drag.box.y),
      });
    }
  };

  private readonly onPointerUp = (): void => {
    this.dragState = undefined;
    const stage = document.querySelector('.licit-crop__stage');
    stage?.removeEventListener('pointermove', this.onPointerMove);
    stage?.removeEventListener('pointerup', this.onPointerUp);
    stage?.removeEventListener('pointerleave', this.onPointerUp);
  };

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Crop the image into an offscreen canvas and resolve the result. */
  protected apply(): void {
    const img = this.imageEl()?.nativeElement;
    if (!img || !this.loaded()) {
      return;
    }
    const box = this.crop();
    const rect: ImageCropRect = {
      x: Math.round(box.x / this.scale),
      y: Math.round(box.y / this.scale),
      width: Math.round(box.w / this.scale),
      height: Math.round(box.h / this.scale),
    };
    const canvas = document.createElement('canvas');
    canvas.width = rect.width;
    canvas.height = rect.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      this.dialogRef.close();
      return;
    }
    ctx.drawImage(
      img,
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      0,
      0,
      rect.width,
      rect.height
    );
    this.dialogRef.close({
      crop: rect,
      cropData: {
        left: rect.x,
        top: rect.y,
        width: rect.width,
        height: rect.height,
      },
      croppedBase64: canvas.toDataURL('image/png'),
    });
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), Math.max(min, max));
  }
}
