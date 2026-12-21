/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitImageCropPromptComponent } from './image-crop-prompt.component';
import type { ImageCropPromptRequest } from '../ui-host.types';

describe('LicitImageCropPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The crop request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: ImageCropPromptRequest
  ): Promise<ComponentFixture<LicitImageCropPromptComponent>> {
    dialogRef = { close: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [LicitImageCropPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitImageCropPromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  /**
   * Give the rendered <img> fake natural/display dimensions and report it
   * loaded.
   * @param fixture - The component fixture.
   * @param naturalWidth - The image natural width.
   * @param naturalHeight - The image natural height.
   * @param clientWidth - The rendered CSS width.
   * @param clientHeight - The rendered CSS height.
   */
  function loadImage(
    fixture: ComponentFixture<LicitImageCropPromptComponent>,
    naturalWidth = 960,
    naturalHeight = 480,
    clientWidth = 480,
    clientHeight = 240
  ): void {
    const img: HTMLImageElement = fixture.nativeElement.querySelector('img');
    Object.defineProperty(img, 'naturalWidth', { value: naturalWidth });
    Object.defineProperty(img, 'naturalHeight', { value: naturalHeight });
    Object.defineProperty(img, 'clientWidth', { value: clientWidth });
    Object.defineProperty(img, 'clientHeight', { value: clientHeight });
    img.dispatchEvent(new Event('load'));
    fixture.detectChanges();
  }

  it('should create with the apply button disabled', async () => {
    const fixture = await create({ src: 'x.png' });
    expect(fixture.componentInstance).toBeTruthy();
    const applyButton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'mat-dialog-actions button[mat-flat-button]'
      );
    expect(applyButton.disabled).toBe(true);
  });

  it('should initialize the crop box when the image loads', async () => {
    const fixture = await create({ src: 'x.png' });
    const component = fixture.componentInstance;
    loadImage(fixture);
    expect(component['loaded']()).toBe(true);
    expect(component['displayWidth']()).toBe(480);
    const crop = component['crop']();
    // 60% of the smaller display dimension, centered.
    expect(crop.w).toBeCloseTo(144);
    expect(crop.h).toBeCloseTo(144);
    expect(crop.x).toBeCloseTo(168);
    expect(crop.y).toBeCloseTo(48);
  });

  it('should do nothing on load when the image has no natural size', async () => {
    const fixture = await create({ src: 'x.png' });
    const component = fixture.componentInstance;
    fixture.nativeElement
      .querySelector('img')
      .dispatchEvent(new Event('load'));
    expect(component['loaded']()).toBe(false);
  });

  it('should show an error when the image fails to load', async () => {
    const fixture = await create({ src: 'x.png' });
    const component = fixture.componentInstance;
    fixture.nativeElement
      .querySelector('img')
      .dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(component['error']()).toBe('Unable to load the image.');
    const error = fixture.nativeElement.querySelector(
      '.licit-prompt__error'
    );
    expect(error.textContent).toBe('Unable to load the image.');
  });

  it('should move the crop box on pointer drag', async () => {
    const fixture = await create({ src: 'x.png' });
    const component = fixture.componentInstance;
    loadImage(fixture);
    const box: HTMLElement = fixture.nativeElement.querySelector(
      '.licit-crop__box'
    );
    box.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        clientX: 100,
        clientY: 100,
      })
    );
    const stage: HTMLElement = fixture.nativeElement.querySelector(
      '.licit-crop__stage'
    );
    stage.dispatchEvent(
      new PointerEvent('pointermove', {
        bubbles: true,
        clientX: 110,
        clientY: 120,
      })
    );
    const crop = component['crop']();
    expect(crop.x).toBeCloseTo(178);
    expect(crop.y).toBeCloseTo(68);
    stage.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
  });

  it('should resize the crop box from its handle', async () => {
    const fixture = await create({ src: 'x.png' });
    const component = fixture.componentInstance;
    loadImage(fixture);
    const handle: HTMLElement = fixture.nativeElement.querySelector(
      '.licit-crop__handle'
    );
    handle.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        clientX: 100,
        clientY: 100,
      })
    );
    const stage: HTMLElement = fixture.nativeElement.querySelector(
      '.licit-crop__stage'
    );
    stage.dispatchEvent(
      new PointerEvent('pointermove', {
        bubbles: true,
        clientX: 140,
        clientY: 130,
      })
    );
    const crop = component['crop']();
    expect(crop.w).toBeCloseTo(184);
    expect(crop.h).toBeCloseTo(174);
    stage.dispatchEvent(
      new PointerEvent('pointerleave', { bubbles: true })
    );
  });

  it('should ignore pointermove events after the drag ends', async () => {
    const fixture = await create({ src: 'x.png' });
    const component = fixture.componentInstance;
    loadImage(fixture);
    const before = component['crop']();
    const stage: HTMLElement = fixture.nativeElement.querySelector(
      '.licit-crop__stage'
    );
    stage.dispatchEvent(
      new PointerEvent('pointermove', {
        bubbles: true,
        clientX: 400,
        clientY: 400,
      })
    );
    expect(component['crop']()).toEqual(before);
  });

  it('should close with undefined when the canvas context is missing', async () => {
    const fixture = await create({ src: 'x.png' });
    const component = fixture.componentInstance;
    loadImage(fixture);
    component['apply']();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });

  it('should resolve the crop rect and data URL on apply', async () => {
    const drawImage = vi.fn();
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
    const toDataURL = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValue('data:image/png;base64,AAA');

    const fixture = await create({ src: 'x.png' });
    const component = fixture.componentInstance;
    loadImage(fixture);
    component['apply']();

    expect(dialogRef.close).toHaveBeenCalledWith({
      crop: { x: 336, y: 96, width: 288, height: 288 },
      cropData: { left: 336, top: 96, width: 288, height: 288 },
      croppedBase64: 'data:image/png;base64,AAA',
    });
    getContext.mockRestore();
    toDataURL.mockRestore();
  });

  it('should not resolve when apply is called before load', async () => {
    const fixture = await create({ src: 'x.png' });
    fixture.componentInstance['apply']();
    expect(dialogRef.close).not.toHaveBeenCalled();
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({ src: 'x.png' });
    fixture.componentInstance['cancel']();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
