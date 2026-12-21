/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitInfoIconPromptComponent } from './info-icon-prompt.component';
import type { InfoIconPromptRequest } from '../ui-host.types';

describe('LicitInfoIconPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The info-icon request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: InfoIconPromptRequest
  ): Promise<ComponentFixture<LicitInfoIconPromptComponent>> {
    dialogRef = { close: vi.fn() };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LicitInfoIconPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitInfoIconPromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('should show the insert title in create mode', async () => {
    const fixture = await create({} as InfoIconPromptRequest);
    const title = fixture.nativeElement.querySelector('h2');
    expect(title.textContent).toContain('Insert Info Icon');
  });

  it('should show the edit title and Update button in edit mode', async () => {
    const fixture = await create({ mode: 'edit' } as InfoIconPromptRequest);
    const title = fixture.nativeElement.querySelector('h2');
    const applyButton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'mat-dialog-actions button[mat-flat-button]'
      );
    expect(title.textContent).toContain('Edit Info Icon');
    expect(applyButton.textContent).toContain('Update');
  });

  it('should render all icon choices', async () => {
    const fixture = await create({} as InfoIconPromptRequest);
    const icons = fixture.nativeElement.querySelectorAll(
      '.licit-info__icon'
    );
    expect(icons.length).toBe(8);
  });

  it('should seed fields from a name/description record', async () => {
    const fixture = await create({
      infoIcon: { name: 'flag', description: 'note' },
    } as InfoIconPromptRequest);
    const component = fixture.componentInstance;
    expect(component['name']).toBe('flag');
    expect(component['description']).toBe('note');
  });

  it('should seed fields from the alternate infoIcon keys', async () => {
    const fixture = await create({
      infoIcon: {
        infoIcon: 'star',
        infoIconDescription: 'legacy desc',
      },
    } as InfoIconPromptRequest);
    const component = fixture.componentInstance;
    expect(component['name']).toBe('star');
    expect(component['description']).toBe('legacy desc');
  });

  it('should ignore a non-record infoIcon', async () => {
    const fixture = await create({
      infoIcon: 'flag',
    } as InfoIconPromptRequest);
    const component = fixture.componentInstance;
    expect(component['name']).toBe('');
    expect(component['description']).toBe('');
  });

  it('should select an icon on click', async () => {
    const fixture = await create({} as InfoIconPromptRequest);
    const component = fixture.componentInstance;
    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.licit-info__icon');
    buttons[1].click();
    fixture.detectChanges();
    expect(component['name']).toBe('exclamation-triangle');
    expect(buttons[1].classList.contains('licit-info__icon--active')).toBe(
      true
    );
    expect(buttons[1].getAttribute('aria-checked')).toBe('true');
  });

  it('should close with the entered icon on apply', async () => {
    const fixture = await create({} as InfoIconPromptRequest);
    const component = fixture.componentInstance;
    component['name'] = 'star';
    const textarea: HTMLTextAreaElement =
      fixture.nativeElement.querySelector('textarea');
    textarea.value = 'desc';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const applyButton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'mat-dialog-actions button[mat-flat-button]'
      );
    applyButton.click();
    expect(dialogRef.close).toHaveBeenCalledWith({
      name: 'star',
      description: 'desc',
      mode: 'create',
    });
  });

  it('should report edit mode in the result', async () => {
    const fixture = await create({ mode: 'edit' } as InfoIconPromptRequest);
    const component = fixture.componentInstance;
    component['name'] = 'flag';
    component['description'] = 'd';
    component['apply']();
    expect(dialogRef.close).toHaveBeenCalledWith({
      name: 'flag',
      description: 'd',
      mode: 'edit',
    });
  });

  it('should keep the action disabled until icon and description exist', async () => {
    const fixture = await create({} as InfoIconPromptRequest);
    const applyButton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'mat-dialog-actions button[mat-flat-button]'
      );
    expect(applyButton.disabled).toBe(true);
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({} as InfoIconPromptRequest);
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'mat-dialog-actions button'
    );
    button.click();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
