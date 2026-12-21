/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { MoColorPickerComponent } from '../../components/color-picker/color-picker.component';
import { LicitColorPromptComponent } from './color-prompt.component';
import type { ColorPromptRequest } from '../ui-host.types';

describe('LicitColorPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The color prompt request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: ColorPromptRequest
  ): Promise<ComponentFixture<LicitColorPromptComponent>> {
    dialogRef = { close: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [LicitColorPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitColorPromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('should create with the default text-color title', async () => {
    const fixture = await create({});
    expect(fixture.componentInstance).toBeTruthy();
    const title = fixture.nativeElement.querySelector('h2');
    expect(title.textContent).toBe('Text color');
  });

  it('should use the highlight title for the highlight variant', async () => {
    const fixture = await create({ variant: 'highlight' });
    const title = fixture.nativeElement.querySelector('h2');
    expect(title.textContent).toBe('Text highlight color');
  });

  it('should use the table title for the table variant', async () => {
    const fixture = await create({ variant: 'table' });
    const title = fixture.nativeElement.querySelector('h2');
    expect(title.textContent).toBe('Table color');
  });

  it('should close with the picked color and variant', async () => {
    const fixture = await create({ variant: 'highlight' });
    fixture.componentInstance['onColor']('#ff0000');
    expect(dialogRef.close).toHaveBeenCalledWith({
      color: '#ff0000',
      selectedOption: 'highlight',
    });
  });

  it('should render the no-color button when showCheckbox is set', async () => {
    const fixture = await create({ showCheckbox: true });
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.licit-prompt__no-color'
    );
    expect(button).toBeTruthy();
    button.click();
    expect(dialogRef.close).toHaveBeenCalledWith({
      color: null,
      selectedOption: 'none',
      selectedPosition: ['Top'],
    });
  });

  it('should toggle border positions through the checkboxes', async () => {
    const fixture = await create({ showCheckbox: true });
    const boxes: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('mat-checkbox input');

    boxes[1].click();
    expect(fixture.componentInstance['positions']()).toEqual([
      'Top',
      'Bottom',
    ]);
    boxes[0].click();
    expect(fixture.componentInstance['positions']()).toEqual(['Bottom']);
  });

  it('should close with positions when the picker emits a color', async () => {
    const fixture = await create({
      showCheckbox: true,
      variant: 'table',
    });
    const picker = fixture.debugElement.query(
      By.directive(MoColorPickerComponent)
    ).componentInstance as MoColorPickerComponent;

    picker.selectedColorChanged.emit('#123456');

    expect(dialogRef.close).toHaveBeenCalledWith({
      color: '#123456',
      selectedOption: 'table',
      selectedPosition: ['Top'],
    });
  });

  it('should omit positions when no-color is used without checkboxes', async () => {
    const fixture = await create({});
    fixture.componentInstance['onNoColor']();
    expect(dialogRef.close).toHaveBeenCalledWith({
      color: null,
      selectedOption: 'none',
      selectedPosition: undefined,
    });
  });

  it('should hide the no-color button without showCheckbox', async () => {
    const fixture = await create({});
    expect(
      fixture.nativeElement.querySelector('.licit-prompt__no-color')
    ).toBeNull();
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
