/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitImageSizeFitPromptComponent } from './image-size-fit-prompt.component';
import type { ImageSizeFitPromptRequest } from '../ui-host.types';

describe('LicitImageSizeFitPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The size-fit request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: ImageSizeFitPromptRequest
  ): Promise<ComponentFixture<LicitImageSizeFitPromptComponent>> {
    dialogRef = { close: vi.fn() };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LicitImageSizeFitPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitImageSizeFitPromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  /**
   * Type a value into a rendered input and fire its input event.
   * @param fixture - The component fixture.
   * @param id - The input element id.
   * @param value - The value to enter.
   */
  function typeIn(
    fixture: ComponentFixture<LicitImageSizeFitPromptComponent>,
    id: string,
    value: string
  ): void {
    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      `#${id}`
    );
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  /**
   * Click the rendered button containing the given text.
   * @param fixture - The component fixture.
   * @param text - Text contained in the button.
   */
  function clickButton(
    fixture: ComponentFixture<LicitImageSizeFitPromptComponent>,
    text: string
  ): void {
    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('button');
    const button = [...buttons].find((b) => b.textContent?.includes(text));
    button?.click();
  }

  it('should create with the request dimensions', async () => {
    const fixture = await create({ width: 200, height: 100 });
    const component = fixture.componentInstance;
    expect(component['width']).toBe(200);
    expect(component['height']).toBe(100);
  });

  it('should preserve the aspect ratio when the width changes', async () => {
    const fixture = await create({ width: 200, height: 100 });
    const component = fixture.componentInstance;
    typeIn(fixture, 'licit-fit-width', '400');
    expect(component['width']).toBe(400);
    expect(component['height']).toBe(200);
  });

  it('should bind the height input directly', async () => {
    const fixture = await create({ width: 200, height: 100 });
    const component = fixture.componentInstance;
    typeIn(fixture, 'licit-fit-height', '150');
    expect(component['height']).toBe(150);
  });

  it('should not adjust height when the base width is missing', async () => {
    const fixture = await create({ width: 0, height: 100 });
    const component = fixture.componentInstance;
    component['width'] = 400;
    component['onWidthChange']();
    expect(component['height']).toBe(100);
  });

  it('should not adjust height when the new width is empty', async () => {
    const fixture = await create({ width: 200, height: 100 });
    const component = fixture.componentInstance;
    component['width'] = 0;
    component['onWidthChange']();
    expect(component['height']).toBe(100);
  });

  it('should fit to the container width', async () => {
    const fixture = await create({
      width: 200,
      height: 100,
      maxWidth: 400,
    });
    const component = fixture.componentInstance;
    clickButton(fixture, 'Fit to width');
    expect(component['width']).toBe(400);
    expect(component['height']).toBe(200);
  });

  it('should render the fit button only when maxWidth is provided', async () => {
    const withMax = await create({ width: 1, height: 1, maxWidth: 50 });
    expect(
      withMax.nativeElement.textContent
    ).toContain('Fit to width (50px)');
  });

  it('should not fit when maxWidth or width is missing', async () => {
    const fixture = await create({ width: 200, height: 100 });
    const component = fixture.componentInstance;
    component['fitToContainer']();
    expect(component['width']).toBe(200);

    const fixture2 = await create({ width: 0, height: 100, maxWidth: 50 });
    const component2 = fixture2.componentInstance;
    component2['fitToContainer']();
    expect(component2['width']).toBe(0);
  });

  it('should reset to the original dimensions', async () => {
    const fixture = await create({
      width: 200,
      height: 100,
      canReset: true,
      originalWidth: 800,
      originalHeight: 400,
    });
    const component = fixture.componentInstance;
    clickButton(fixture, 'Reset to original');
    expect(component['width']).toBe(800);
    expect(component['height']).toBe(400);
  });

  it('should keep dimensions when originals are missing', async () => {
    const fixture = await create({ width: 200, height: 100 });
    const component = fixture.componentInstance;
    component['reset']();
    expect(component['width']).toBe(200);
    expect(component['height']).toBe(100);
  });

  it('should render the reset button only when allowed and available', async () => {
    const fixture = await create({
      width: 1,
      height: 1,
      canReset: true,
      originalWidth: 10,
    });
    expect(fixture.nativeElement.textContent).toContain(
      'Reset to original'
    );

    const fixture2 = await create({
      width: 1,
      height: 1,
      canReset: false,
      originalWidth: 10,
    });
    expect(fixture2.nativeElement.textContent).not.toContain(
      'Reset to original'
    );
  });

  it('should close with the chosen size on apply', async () => {
    const fixture = await create({ width: 200, height: 100 });
    clickButton(fixture, 'Apply');
    expect(dialogRef.close).toHaveBeenCalledWith({
      width: 200,
      height: 100,
    });
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({ width: 200, height: 100 });
    clickButton(fixture, 'Cancel');
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
