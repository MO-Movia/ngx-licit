/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { LicitResizeBoxComponent } from './resize-box.component';
import type { ResizeHandleCorner } from './resize-box.component';

describe('LicitResizeBoxComponent', () => {
  let fixture: ComponentFixture<LicitResizeBoxComponent>;
  let component: LicitResizeBoxComponent;

  /**
   * Create the resize box with the given size inputs.
   * @param width - Media width.
   * @param height - Media height.
   * @param minWidth - Optional minimum width.
   * @param minHeight - Optional minimum height.
   */
  function create(
    width: number,
    height: number,
    minWidth?: number,
    minHeight?: number
  ): void {
    fixture = TestBed.createComponent(LicitResizeBoxComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('width', width);
    fixture.componentRef.setInput('height', height);
    if (minWidth !== undefined) {
      fixture.componentRef.setInput('minWidth', minWidth);
    }
    if (minHeight !== undefined) {
      fixture.componentRef.setInput('minHeight', minHeight);
    }
    fixture.detectChanges();
  }

  /**
   * Build a pointer event with the fields the drag logic reads.
   * @param type - The DOM event type.
   * @param init - Pointer event init overrides.
   * @returns The pointer event.
   */
  function pointer(
    type: string,
    init: PointerEventInit = {}
  ): PointerEvent {
    return new PointerEvent(type, {
      pointerId: 1,
      bubbles: true,
      ...init,
    });
  }

  /**
   * Grab a rendered corner handle element.
   * @param corner - The corner identifier.
   * @returns The handle element.
   */
  function handle(corner: ResizeHandleCorner): HTMLElement {
    return (fixture.nativeElement as HTMLElement).querySelector(
      `.licit-resize-box__handle--${corner}`
    ) as HTMLElement;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LicitResizeBoxComponent],
    }).compileComponents();
  });

  it('should create and render four corner handles', () => {
    create(200, 100);
    expect(component).toBeTruthy();
    const handles = fixture.nativeElement.querySelectorAll(
      '.licit-resize-box__handle'
    );
    expect(handles.length).toBe(4);
  });

  it('should expose the host element', () => {
    create(200, 100);
    expect(component.hostElement()).toBe(fixture.nativeElement);
  });

  it('should emit resizing while dragging the se corner', () => {
    create(200, 100);
    const sizes: Array<{ width: number; height: number }> = [];
    component.resizing.subscribe((size) => sizes.push(size));

    handle('se').dispatchEvent(
      pointer('pointerdown', { clientX: 100, clientY: 50 })
    );
    fixture.nativeElement.dispatchEvent(
      pointer('pointermove', { clientX: 150, clientY: 50 })
    );

    expect(sizes).toEqual([{ width: 250, height: 125 }]);
  });

  it('should invert the delta for the nw corner', () => {
    create(200, 100);
    const sizes: Array<{ width: number; height: number }> = [];
    component.resizing.subscribe((size) => sizes.push(size));

    handle('nw').dispatchEvent(
      pointer('pointerdown', { clientX: 100, clientY: 50 })
    );
    fixture.nativeElement.dispatchEvent(
      pointer('pointermove', { clientX: 130, clientY: 50 })
    );

    expect(sizes).toEqual([{ width: 170, height: 85 }]);
  });

  it('should clamp the width to minWidth', () => {
    create(200, 100, 50);
    const sizes: Array<{ width: number; height: number }> = [];
    component.resizing.subscribe((size) => sizes.push(size));

    handle('se').dispatchEvent(
      pointer('pointerdown', { clientX: 100, clientY: 50 })
    );
    fixture.nativeElement.dispatchEvent(
      pointer('pointermove', { clientX: -500, clientY: 0 })
    );

    expect(sizes).toEqual([{ width: 50, height: 25 }]);
  });

  it('should ignore pointermove for a different pointer id or no drag', () => {
    create(200, 100);
    const sizes: Array<{ width: number; height: number }> = [];
    component.resizing.subscribe((size) => sizes.push(size));

    // No active drag at all.
    fixture.nativeElement.dispatchEvent(
      pointer('pointermove', { clientX: 150, clientY: 50 })
    );
    expect(sizes.length).toBe(0);

    // Active drag but mismatched pointer id.
    handle('se').dispatchEvent(
      pointer('pointerdown', { clientX: 100, clientY: 50, pointerId: 2 })
    );
    fixture.nativeElement.dispatchEvent(
      pointer('pointermove', { clientX: 150, clientY: 50, pointerId: 3 })
    );
    expect(sizes.length).toBe(0);
  });

  it('should emit resizeFinished and end the drag on pointerup', () => {
    create(200, 100);
    let finished = 0;
    const sizes: Array<{ width: number; height: number }> = [];
    component.resizing.subscribe((size) => sizes.push(size));
    component.resizeFinished.subscribe(() => finished++);

    handle('sw').dispatchEvent(
      pointer('pointerdown', { clientX: 100, clientY: 50 })
    );
    fixture.nativeElement.dispatchEvent(
      pointer('pointerup', { clientX: 100, clientY: 50 })
    );
    expect(finished).toBe(1);

    // Drag state cleared: further moves do nothing.
    fixture.nativeElement.dispatchEvent(
      pointer('pointermove', { clientX: 150, clientY: 50 })
    );
    expect(sizes.length).toBe(0);
  });

  it('should end the drag on pointercancel', () => {
    create(200, 100);
    let finished = 0;
    component.resizeFinished.subscribe(() => finished++);

    handle('ne').dispatchEvent(
      pointer('pointerdown', { clientX: 100, clientY: 50 })
    );
    fixture.nativeElement.dispatchEvent(pointer('pointercancel'));
    expect(finished).toBe(1);
  });

  it('should ignore pointerup for a different pointer id', () => {
    create(200, 100);
    let finished = 0;
    component.resizeFinished.subscribe(() => finished++);

    handle('se').dispatchEvent(
      pointer('pointerdown', { clientX: 0, clientY: 0, pointerId: 2 })
    );
    fixture.nativeElement.dispatchEvent(
      pointer('pointerup', { pointerId: 9 })
    );
    expect(finished).toBe(0);
  });

  it('should emit dismissRequested on document Escape', () => {
    create(200, 100);
    let dismissed = 0;
    component.dismissRequested.subscribe(() => dismissed++);

    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape' })
    );

    expect(dismissed).toBe(1);
  });

  it('should report drag directions per corner and axis', () => {
    create(200, 100);
    const direction = (
      corner: ResizeHandleCorner,
      axis: 'x' | 'y'
    ): number => component['direction'](corner, axis);
    expect(direction('nw', 'x')).toBe(-1);
    expect(direction('sw', 'x')).toBe(-1);
    expect(direction('ne', 'x')).toBe(1);
    expect(direction('se', 'x')).toBe(1);
    expect(direction('nw', 'y')).toBe(-1);
    expect(direction('ne', 'y')).toBe(-1);
    expect(direction('sw', 'y')).toBe(1);
    expect(direction('se', 'y')).toBe(1);
  });
});
