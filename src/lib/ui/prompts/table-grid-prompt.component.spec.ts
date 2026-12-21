/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { LicitTableGridPromptComponent } from './table-grid-prompt.component';

describe('LicitTableGridPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };
  let fixture: ComponentFixture<LicitTableGridPromptComponent>;
  let component: LicitTableGridPromptComponent;

  beforeEach(async () => {
    dialogRef = { close: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [LicitTableGridPromptComponent],
      providers: [{ provide: MatDialogRef, useValue: dialogRef }],
    }).compileComponents();

    fixture = TestBed.createComponent(LicitTableGridPromptComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and render the minimum 5x5 grid', () => {
    expect(component).toBeTruthy();
    const cells = fixture.nativeElement.querySelectorAll(
      '.licit-grid__cell'
    );
    expect(cells.length).toBe(25);
  });

  it('should expand the grid one row/column past the hovered selection', () => {
    component['hover'](6, 7);
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll('.licit-grid__row');
    expect(rows.length).toBe(7);
    expect(
      rows[0].querySelectorAll('.licit-grid__cell').length
    ).toBe(8);
  });

  it('should let the grid grow to arbitrary sizes via manual input', () => {
    component['onManualRows']({
      target: { value: '12' },
    } as unknown as Event);
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll('.licit-grid__row');
    expect(rows.length).toBe(13);
  });

  it('should update the previewed size on hover', () => {
    component['hover'](3, 4);
    fixture.detectChanges();
    const hint = fixture.nativeElement.querySelector('.licit-prompt__hint');
    expect(hint.textContent).toContain('3 × 4');
  });

  it('should mark cells inside the previewed rectangle active', () => {
    component['hover'](2, 2);
    expect(component['isActive'](0, 0)).toBe(true);
    expect(component['isActive'](1, 1)).toBe(true);
    expect(component['isActive'](2, 0)).toBe(false);
    expect(component['isActive'](0, 2)).toBe(false);
  });

  it('should close with the picked size on click', () => {
    const cells: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.licit-grid__cell');
    // 5-column grid: row index 2, column index 1 → 3 x 2.
    cells[11].click();
    expect(dialogRef.close).toHaveBeenCalledWith({ rows: 3, cols: 2 });
  });

  it('should update the hover state on mouseenter and focus', () => {
    const cells: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.licit-grid__cell');
    cells[12].dispatchEvent(new MouseEvent('mouseenter'));
    expect(component['hoverRows']()).toBe(3);
    expect(component['hoverCols']()).toBe(3);

    cells[0].dispatchEvent(new FocusEvent('focus'));
    expect(component['hoverRows']()).toBe(1);
    expect(component['hoverCols']()).toBe(1);
  });

  it('should sync both manual inputs through the template listeners', () => {
    const inputs: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('.licit-grid__form input');
    inputs[0].value = '4';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = '6';
    inputs[1].dispatchEvent(new Event('input'));

    expect(component['rowText']()).toBe('4');
    expect(component['colText']()).toBe('6');
    expect(component['hoverRows']()).toBe(4);
    expect(component['hoverCols']()).toBe(6);
  });

  it('should reject invalid manual dimensions without changing the preview', () => {
    const inputs: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('.licit-grid__form input');
    for (const value of ['abc', '0', '101']) {
      inputs[0].value = value;
      inputs[0].dispatchEvent(new Event('input'));
      expect(component['hoverRows']()).toBe(1);
    }
    inputs[1].value = '0';
    inputs[1].dispatchEvent(new Event('input'));

    expect(component['hoverCols']()).toBe(1);
    expect(component['canInsert']()).toBe(false);
  });

  it('should submit valid manual dimensions through the form', () => {
    const inputs: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('.licit-grid__form input');
    inputs[0].value = '20';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = '30';
    inputs[1].dispatchEvent(new Event('input'));

    const form: HTMLFormElement = fixture.nativeElement.querySelector('form');
    form.dispatchEvent(new Event('submit', { cancelable: true }));

    expect(dialogRef.close).toHaveBeenCalledWith({ rows: 20, cols: 30 });
  });

  it('should not submit invalid manual dimensions', () => {
    component['rowText'].set('0');
    component['colText'].set('3');
    component['submitManual']();
    component['rowText'].set('2');
    component['colText'].set('101');
    component['submitManual']();

    expect(dialogRef.close).not.toHaveBeenCalled();
  });
});
