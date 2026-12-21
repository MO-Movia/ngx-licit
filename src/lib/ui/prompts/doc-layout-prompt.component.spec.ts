/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitDocLayoutPromptComponent } from './doc-layout-prompt.component';
import type { DocLayoutPromptRequest } from '../ui-host.types';

describe('LicitDocLayoutPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The doc layout request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: DocLayoutPromptRequest
  ): Promise<ComponentFixture<LicitDocLayoutPromptComponent>> {
    dialogRef = { close: vi.fn() };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LicitDocLayoutPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitDocLayoutPromptComponent);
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
    fixture: ComponentFixture<LicitDocLayoutPromptComponent>,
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
   * Select an option on a rendered <select> and fire its change event.
   * @param fixture - The component fixture.
   * @param id - The select element id.
   * @param value - The option value to select.
   */
  function select(
    fixture: ComponentFixture<LicitDocLayoutPromptComponent>,
    id: string,
    value: string
  ): void {
    const el: HTMLSelectElement = fixture.nativeElement.querySelector(
      `#${id}`
    );
    el.value = value;
    el.dispatchEvent(new Event('change'));
  }

  /**
   * Click the rendered action button matching the selector.
   * @param fixture - The component fixture.
   * @param selector - The button selector.
   */
  function click(
    fixture: ComponentFixture<LicitDocLayoutPromptComponent>,
    selector: string
  ): void {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      selector
    );
    button.click();
  }

  it('should default to Letter portrait', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    expect(component['pageSizeName']).toBe('Letter');
    expect(component['width']).toBe(612);
    expect(component['height']).toBe(792);
    expect(component['layout']).toBe('portrait');
  });

  it('should adopt a matching preset from initialValue', async () => {
    const fixture = await create({ initialValue: { width: 595 } });
    const component = fixture.componentInstance;
    expect(component['pageSizeName']).toBe('A4');
    expect(component['height']).toBe(842);
  });

  it('should use Custom for an unknown initial width', async () => {
    const fixture = await create({ initialValue: { width: 700 } });
    const component = fixture.componentInstance;
    expect(component['pageSizeName']).toBe('Custom');
    expect(component['height']).toBe(792);
  });

  it('should keep landscape layout and not apply the preset height', async () => {
    const fixture = await create({
      initialValue: { width: 612, layout: 'landscape' },
    });
    const component = fixture.componentInstance;
    expect(component['layout']).toBe('landscape');
    expect(component['pageSizeName']).toBe('Letter');
    expect(component['height']).toBe(792);
  });

  it('should ignore a non-numeric initial width', async () => {
    const fixture = await create({ initialValue: { width: 'wide' } });
    expect(fixture.componentInstance['width']).toBe(612);
    expect(fixture.componentInstance['pageSizeName']).toBe('Letter');
  });

  it('should update dimensions when a named preset is selected', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    select(fixture, 'licit-layout-pagesize', 'Legal');
    expect(component['pageSizeName']).toBe('Legal');
    expect(component['width']).toBe(612);
    expect(component['height']).toBe(1008);
  });

  it('should leave dimensions unchanged when Custom is selected', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    select(fixture, 'licit-layout-pagesize', 'Custom');
    expect(component['pageSizeName']).toBe('Custom');
    expect(component['width']).toBe(612);
    expect(component['height']).toBe(792);
  });

  it('should bind the width, height and orientation controls', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    typeIn(fixture, 'licit-layout-width', '500');
    typeIn(fixture, 'licit-layout-height', '700');
    select(fixture, 'licit-layout-orientation', 'landscape');
    expect(component['width']).toBe(500);
    expect(component['height']).toBe(700);
    expect(component['layout']).toBe('landscape');
  });

  it('should swap width/height for landscape on apply', async () => {
    const fixture = await create({
      initialValue: { width: 595, layout: 'landscape', other: 1 },
    });
    const component = fixture.componentInstance;
    component['height'] = 700;
    click(fixture, 'mat-dialog-actions button[mat-flat-button]');
    expect(dialogRef.close).toHaveBeenCalledWith({
      width: 700,
      height: 595,
      layout: 'landscape',
      other: 1,
    });
  });

  it('should resolve portrait attrs on apply', async () => {
    const fixture = await create({});
    click(fixture, 'mat-dialog-actions button[mat-flat-button]');
    expect(dialogRef.close).toHaveBeenCalledWith({
      width: 612,
      height: 792,
      layout: 'portrait',
    });
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({});
    click(fixture, 'mat-dialog-actions button');
    expect(dialogRef.close).toHaveBeenCalledWith();
  });

  it('should disable Apply when a dimension is missing', async () => {
    const fixture = await create({});
    fixture.componentInstance['width'] = 0;
    fixture.detectChanges();
    const applyButton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'mat-dialog-actions button[mat-flat-button]'
      );
    expect(applyButton.disabled).toBe(true);
  });
});
