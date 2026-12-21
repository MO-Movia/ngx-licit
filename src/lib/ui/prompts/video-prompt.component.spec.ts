/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitVideoPromptComponent } from './video-prompt.component';
import type { VideoPromptRequest } from '../ui-host.types';

describe('LicitVideoPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The video request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: VideoPromptRequest
  ): Promise<ComponentFixture<LicitVideoPromptComponent>> {
    dialogRef = { close: vi.fn() };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LicitVideoPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitVideoPromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('should create with default dimensions', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    expect(component['id']).toBe('');
    expect(component['src']).toBe('');
    expect(component['width']).toBe(640);
    expect(component['height']).toBe(360);
  });

  it('should pre-populate fields from the request', async () => {
    const fixture = await create({
      id: 'vid',
      src: 'https://x/v.mp4',
      width: 100,
      height: 50,
    });
    const component = fixture.componentInstance;
    expect(component['id']).toBe('vid');
    expect(component['src']).toBe('https://x/v.mp4');
    expect(component['width']).toBe(100);
    expect(component['height']).toBe(50);
  });

  /**
   * Type a value into a rendered input and fire its input event.
   * @param fixture - The component fixture.
   * @param id - The input element id.
   * @param value - The value to enter.
   */
  function typeIn(
    fixture: ComponentFixture<LicitVideoPromptComponent>,
    id: string,
    value: string
  ): void {
    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      `#${id}`
    );
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('should close with the entered video config on apply', async () => {
    const fixture = await create({});
    typeIn(fixture, 'licit-video-src', '  https://x/v.mp4  ');
    typeIn(fixture, 'licit-video-id', ' vid ');
    typeIn(fixture, 'licit-video-width', '320');
    typeIn(fixture, 'licit-video-height', '240');
    fixture.detectChanges();
    const applyButton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'mat-dialog-actions button[mat-flat-button]'
      );
    applyButton.click();
    expect(dialogRef.close).toHaveBeenCalledWith({
      id: 'vid',
      src: 'https://x/v.mp4',
      width: 320,
      height: 240,
      validValue: true,
    });
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({});
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'mat-dialog-actions button'
    );
    button.click();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });

  it('should disable Apply until src or id is entered', async () => {
    const fixture = await create({});
    const applyButton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'mat-dialog-actions button[mat-flat-button]'
      );
    expect(applyButton.disabled).toBe(true);
    typeIn(fixture, 'licit-video-id', 'vid');
    fixture.detectChanges();
    expect(applyButton.disabled).toBe(false);
  });

  it('should also enable Apply when only src is entered', async () => {
    const fixture = await create({});
    typeIn(fixture, 'licit-video-src', 'https://x/v.mp4');
    fixture.detectChanges();
    const applyButton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'mat-dialog-actions button[mat-flat-button]'
      );
    expect(applyButton.disabled).toBe(false);
  });
});
