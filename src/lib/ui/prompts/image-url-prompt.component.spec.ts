/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitImageUrlPromptComponent } from './image-url-prompt.component';
import { LicitImageInlinePromptComponent } from './image-inline-prompt.component';
import type {
  ImageInlinePromptRequest,
  ImageUrlPromptRequest,
} from '../ui-host.types';

/**
 * Type a value into a rendered control and fire its input event.
 * @param root - The element containing the control.
 * @param id - The control element id.
 * @param value - The value to enter.
 */
function typeIn(root: HTMLElement, id: string, value: string): void {
  const input = root.querySelector<HTMLInputElement>(`#${id}`)!;
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

/**
 * Click the first rendered action button matching the selector.
 * @param root - The element containing the button.
 * @param selector - The button selector.
 */
function clickAction(root: HTMLElement, selector: string): void {
  const button = root.querySelector<HTMLButtonElement>(selector)!;
  button.click();
}

describe('LicitImageUrlPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The image URL request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: ImageUrlPromptRequest
  ): Promise<ComponentFixture<LicitImageUrlPromptComponent>> {
    dialogRef = { close: vi.fn() };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LicitImageUrlPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitImageUrlPromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('should create with empty fields by default', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    expect(component).toBeTruthy();
    expect(component['src']).toBe('');
    expect(component['alt']).toBe('');
    expect(component['title']).toBe('');
  });

  it('should pre-populate fields from the request', async () => {
    const fixture = await create({
      src: 'https://x/img.png',
      alt: 'alt',
      title: 'title',
    });
    const component = fixture.componentInstance;
    expect(component['src']).toBe('https://x/img.png');
    expect(component['alt']).toBe('alt');
    expect(component['title']).toBe('title');
  });

  it('should close with trimmed src and fields on apply', async () => {
    const fixture = await create({});
    const root = fixture.nativeElement as HTMLElement;
    typeIn(root, 'licit-img-src', '  https://x/i.png  ');
    typeIn(root, 'licit-img-alt', 'a');
    typeIn(root, 'licit-img-title', 't');
    fixture.detectChanges();
    clickAction(root, 'mat-dialog-actions button[mat-flat-button]');
    expect(dialogRef.close).toHaveBeenCalledWith({
      src: 'https://x/i.png',
      alt: 'a',
      title: 't',
    });
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({});
    clickAction(
      fixture.nativeElement as HTMLElement,
      'mat-dialog-actions button'
    );
    expect(dialogRef.close).toHaveBeenCalledWith();
  });

  it('should disable Insert until src is entered', async () => {
    const fixture = await create({});
    const applyButton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'mat-dialog-actions button[mat-flat-button]'
      );
    expect(applyButton.disabled).toBe(true);
    typeIn(fixture.nativeElement as HTMLElement, 'licit-img-src', 'https://x');
    fixture.detectChanges();
    expect(applyButton.disabled).toBe(false);
  });
});

describe('LicitImageInlinePromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The inline image request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: ImageInlinePromptRequest
  ): Promise<ComponentFixture<LicitImageInlinePromptComponent>> {
    dialogRef = { close: vi.fn() };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LicitImageInlinePromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitImageInlinePromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('should create with defaults', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    expect(component).toBeTruthy();
    expect(component['src']).toBe('');
    expect(component['width']).toBeUndefined();
    expect(component['height']).toBeUndefined();
  });

  it('should pre-populate fields from the request', async () => {
    const fixture = await create({
      src: 'https://x/i.png',
      alt: 'a',
      title: 't',
      width: 10,
      height: 20,
    });
    const component = fixture.componentInstance;
    expect(component['src']).toBe('https://x/i.png');
    expect(component['alt']).toBe('a');
    expect(component['title']).toBe('t');
    expect(component['width']).toBe(10);
    expect(component['height']).toBe(20);
  });

  it('should close with the edited attrs on apply', async () => {
    const fixture = await create({});
    const root = fixture.nativeElement as HTMLElement;
    typeIn(root, 'licit-iimg-src', ' https://x/i.png ');
    typeIn(root, 'licit-iimg-alt', 'a');
    typeIn(root, 'licit-iimg-title', 't');
    typeIn(root, 'licit-iimg-width', '100');
    typeIn(root, 'licit-iimg-height', '50');
    fixture.detectChanges();
    clickAction(root, 'mat-dialog-actions button[mat-flat-button]');
    expect(dialogRef.close).toHaveBeenCalledWith({
      src: 'https://x/i.png',
      alt: 'a',
      title: 't',
      width: 100,
      height: 50,
    });
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({});
    clickAction(
      fixture.nativeElement as HTMLElement,
      'mat-dialog-actions button'
    );
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
