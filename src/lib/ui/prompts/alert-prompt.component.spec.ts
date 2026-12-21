/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitAlertPromptComponent } from './alert-prompt.component';
import type { AlertPromptRequest } from '../ui-host.types';

describe('LicitAlertPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The alert request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: AlertPromptRequest | undefined
  ): Promise<ComponentFixture<LicitAlertPromptComponent>> {
    dialogRef = { close: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [LicitAlertPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitAlertPromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('should render the title and content', async () => {
    const fixture = await create({ title: 'Heads up', content: 'Body text' });
    const title = fixture.nativeElement.querySelector('h2');
    const content = fixture.nativeElement.querySelector(
      '.licit-alert__content'
    );
    expect(title.textContent).toBe('Heads up');
    expect(content.textContent).toBe('Body text');
  });

  it('should omit the title when not provided', async () => {
    const fixture = await create({ content: 'Only body' });
    expect(fixture.nativeElement.querySelector('h2')).toBeNull();
  });

  it('should tolerate missing dialog data', async () => {
    const fixture = await create(undefined);
    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.nativeElement.querySelector('h2')).toBeNull();
  });

  it('should close with true when OK is clicked', async () => {
    const fixture = await create({ title: 'T', content: 'C' });
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('button');
    button.click();
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });
});
