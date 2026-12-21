/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

/** Corner identifiers for the resize handles. */
export type ResizeHandleCorner = 'nw' | 'ne' | 'sw' | 'se';

interface DragState {
  corner: ResizeHandleCorner;
  pointerId: number;
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
}

/**
 * Overlay decoration rendered on top of a media container (image / video node
 * view) that provides corner drag handles for resizing. The component's host
 * element is absolutely positioned by `LicitUiHostService` over the container
 * supplied by licit; resizing preserves the media's aspect ratio.
 */
@Component({
  selector: 'licit-resize-box',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (corner of corners; track corner) {
      <span
        class="licit-resize-box__handle licit-resize-box__handle--{{
          corner
        }}"
        role="presentation"
        (pointerdown)="startDrag($event, corner)"
      ></span>
    }
  `,
  styles: [
    `
      :host {
        position: absolute;
        inset: 0;
        border: 1px solid var(--licit-resize-color, var(--mat-sys-primary));
        pointer-events: none;
        z-index: 10;
      }
      .licit-resize-box__handle {
        position: absolute;
        width: 10px;
        height: 10px;
        background: var(--licit-resize-color, var(--mat-sys-primary));
        border: 1px solid var(--mat-sys-on-primary);
        border-radius: 2px;
        pointer-events: auto;
        touch-action: none;
      }
      .licit-resize-box__handle--nw {
        top: -6px;
        left: -6px;
        cursor: nwse-resize;
      }
      .licit-resize-box__handle--ne {
        top: -6px;
        right: -6px;
        cursor: nesw-resize;
      }
      .licit-resize-box__handle--sw {
        bottom: -6px;
        left: -6px;
        cursor: nesw-resize;
      }
      .licit-resize-box__handle--se {
        bottom: -6px;
        right: -6px;
        cursor: nwse-resize;
      }
    `,
  ],
})
export class LicitResizeBoxComponent {
  /** Current media width in pixels. */
  public readonly width = input.required<number>();
  /** Current media height in pixels. */
  public readonly height = input.required<number>();
  /** Minimum permitted width. */
  public readonly minWidth = input<number>(20);
  /** Minimum permitted height. */
  public readonly minHeight = input<number>(20);

  /** Emitted continuously while the user drags a handle. */
  public readonly resizing = output<{ width: number; height: number }>();
  /** Emitted once when a drag gesture ends. */
  public readonly resizeFinished = output<void>();
  /** Emitted when the decoration requests dismissal (Escape key). */
  public readonly dismissRequested = output<void>();

  /** The rendered corner handles. */
  protected readonly corners: ResizeHandleCorner[] = [
    'nw',
    'ne',
    'sw',
    'se',
  ];

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly drag = signal<DragState | undefined>(undefined);

  /**
   * Begin a resize drag from the given corner.
   * @param event - The pointerdown event.
   * @param corner - Which corner handle was grabbed.
   */
  protected startDrag(
    event: PointerEvent,
    corner: ResizeHandleCorner
  ): void {
    event.preventDefault();
    event.stopPropagation();
    this.drag.set({
      corner,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startWidth: this.width(),
      startHeight: this.height(),
    });
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
  }

  /**
   * Track pointer movement during an active drag and emit the clamped size.
   * @param event - The pointermove event.
   */
  @HostListener('pointermove', ['$event'])
  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }
    const dx = this.direction(drag.corner, 'x') * (event.clientX - drag.startX);
    const ratio = drag.startHeight / drag.startWidth;
    const width = Math.max(this.minWidth(), drag.startWidth + dx);
    const size = {
      width: Math.round(width),
      height: Math.round(width * ratio),
    };
    this.resizing.emit(size);
  }

  /**
   * End the active drag on pointerup/cancel.
   * @param event - The pointer event.
   */
  @HostListener('pointerup', ['$event'])
  @HostListener('pointercancel', ['$event'])
  protected onPointerEnd(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }
    this.drag.set(undefined);
    this.resizeFinished.emit();
  }

  /**
   * Dismiss the decoration when Escape is pressed while it is mounted.
   * @param event - The keyboard event.
   */
  @HostListener('document:keydown.escape', ['$event'])
  protected onEscape(event: Event): void {
    event.stopPropagation();
    this.dismissRequested.emit();
  }

  /**
   * Report the component's host element so the service can position it.
   * @returns The native host element.
   */
  public hostElement(): HTMLElement {
    return this.el.nativeElement;
  }

  private direction(corner: ResizeHandleCorner, axis: 'x' | 'y'): number {
    if (axis === 'x') {
      return corner === 'nw' || corner === 'sw' ? -1 : 1;
    }
    return corner === 'nw' || corner === 'ne' ? -1 : 1;
  }
}
