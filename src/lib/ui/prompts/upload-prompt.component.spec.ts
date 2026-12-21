/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitUploadPromptComponent } from './upload-prompt.component';
import type { UploadPromptData } from './upload-prompt.component';

describe('LicitUploadPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - Optional upload configuration supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: UploadPromptData | undefined
  ): Promise<ComponentFixture<LicitUploadPromptComponent>> {
    dialogRef = { close: vi.fn() };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LicitUploadPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitUploadPromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  /**
   * Build a change event carrying the given files.
   * @param files - The files to expose on the input.
   * @returns The fake event.
   */
  function fileEvent(files: File[] | null): Event {
    const input = document.createElement('input');
    input.type = 'file';
    Object.defineProperty(input, 'files', { value: files });
    return { target: input } as unknown as Event;
  }

  it('should create with default labels when data is missing', async () => {
    const fixture = await create(undefined);
    expect(fixture.componentInstance).toBeTruthy();
    const title = fixture.nativeElement.querySelector('h2');
    const label = fixture.nativeElement.querySelector('label');
    const input: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type=file]');
    expect(title.textContent).toBe('Upload');
    expect(label.textContent).toBe('File');
    expect(input.accept).toBe('*/*');
  });

  it('should render the configured title, label and accept', async () => {
    const fixture = await create({
      title: 'Upload Image',
      label: 'Image file',
      accept: 'image/*',
    });
    const title = fixture.nativeElement.querySelector('h2');
    const label = fixture.nativeElement.querySelector('label');
    const input: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type=file]');
    expect(title.textContent).toBe('Upload Image');
    expect(label.textContent).toBe('Image file');
    expect(input.accept).toBe('image/*');
  });

  it('should store the picked file and show its name', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    const file = new File(['x'], 'pic.png', { type: 'image/png' });
    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      'input[type=file]'
    );
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(component['file']).toBe(file);
    const hint = fixture.nativeElement.querySelector('.licit-prompt__hint');
    expect(hint.textContent).toBe('pic.png');
  });

  it('should ignore events from non-input targets', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    component['onFile']({ target: {} } as unknown as Event);
    expect(component['file']).toBeUndefined();
    expect(component['fileName']).toBe('');
  });

  it('should clear the file name when the selection is empty', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    component['onFile'](fileEvent(null));
    expect(component['file']).toBeUndefined();
    expect(component['fileName']).toBe('');
  });

  it('should close with the file on apply', async () => {
    const fixture = await create({});
    const file = new File(['x'], 'pic.png');
    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      'input[type=file]'
    );
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'mat-dialog-actions button[mat-flat-button]'
    );
    button.click();
    expect(dialogRef.close).toHaveBeenCalledWith(file);
  });

  it('should not close on apply when no file was picked', async () => {
    const fixture = await create({});
    fixture.componentInstance['apply']();
    expect(dialogRef.close).not.toHaveBeenCalled();
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({});
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'mat-dialog-actions button'
    );
    button.click();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });

  it('should enable the Upload button once a file is picked', async () => {
    const fixture = await create({});
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'mat-dialog-actions button[mat-flat-button]'
    );
    expect(button.disabled).toBe(true);
    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      'input[type=file]'
    );
    Object.defineProperty(input, 'files', {
      value: [new File(['x'], 'a.png')],
    });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
  });
});
