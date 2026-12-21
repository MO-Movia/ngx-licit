/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitJsonEditorPromptComponent } from './json-editor-prompt.component';
import type { JsonEditorPromptRequest } from '../ui-host.types';

describe('LicitJsonEditorPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The JSON editor request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: JsonEditorPromptRequest | undefined
  ): Promise<ComponentFixture<LicitJsonEditorPromptComponent>> {
    dialogRef = { close: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [LicitJsonEditorPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitJsonEditorPromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('should pre-fill the textarea with formatted JSON', async () => {
    const fixture = await create({ json: { a: 1 } });
    expect(fixture.componentInstance['text']).toBe('{\n  "a": 1\n}');
  });

  it('should default to an empty object when no json is provided', async () => {
    const fixture = await create(undefined);
    expect(fixture.componentInstance['text']).toBe('{}');
  });

  it('should close with the parsed JSON on apply', async () => {
    const fixture = await create({});
    const textarea: HTMLTextAreaElement =
      fixture.nativeElement.querySelector('textarea');
    textarea.value = '{"b":2}';
    textarea.dispatchEvent(new Event('input'));
    const saveButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      'mat-dialog-actions button[mat-flat-button]'
    );
    saveButton.click();
    expect(dialogRef.close).toHaveBeenCalledWith({ json: { b: 2 } });
  });

  it('should surface a parse error and stay open on invalid JSON', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    component['text'] = '{invalid';
    component['apply']();
    fixture.detectChanges();
    expect(dialogRef.close).not.toHaveBeenCalled();
    const error = fixture.nativeElement.querySelector(
      '.licit-prompt__error'
    );
    expect(error.textContent).toContain('Invalid JSON');
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({});
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'mat-dialog-actions button'
    );
    button.click();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
