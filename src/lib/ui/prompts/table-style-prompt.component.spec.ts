/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitTableStylePromptComponent } from './table-style-prompt.component';
import type {
  TableStyleMenuEntry,
  TableStylePromptRequest,
} from '../ui-host.types';

const STYLES: TableStyleMenuEntry[] = [
  { styleName: 'Alpha' },
  {
    styleName: 'Beta',
    level: '1.',
    boldNumbering: true,
    bulletSymbol: '•',
    bulletColor: '#ff0000',
    previewStyle: { fontWeight: 'bold' },
  },
  { styleName: 'Gamma', level: 'a)' },
];

describe('LicitTableStylePromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The table style request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: TableStylePromptRequest
  ): Promise<ComponentFixture<LicitTableStylePromptComponent>> {
    dialogRef = { close: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [LicitTableStylePromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitTableStylePromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('should create and render all entries', async () => {
    const fixture = await create({ styles: STYLES });
    const rows = fixture.nativeElement.querySelectorAll(
      '.licit-tablestyle__row'
    );
    expect(rows.length).toBe(3);
  });

  it('should mark the selected style row active', async () => {
    const fixture = await create({
      styles: STYLES,
      selectedStyleName: 'Beta',
    });
    const active = fixture.nativeElement.querySelector(
      '.licit-tablestyle__row--active'
    );
    expect(active.textContent).toContain('Beta');
    expect(active.getAttribute('aria-selected')).toBe('true');
  });

  it('should render level and bullet affordances when present', async () => {
    const fixture = await create({ styles: STYLES });
    const rows = fixture.nativeElement.querySelectorAll(
      '.licit-tablestyle__row'
    );
    const beta = rows[1];
    const level = beta.querySelector('.licit-tablestyle__level');
    const bullet = beta.querySelector('.licit-tablestyle__bullet');
    expect(level.textContent).toBe('1.');
    expect(
      level.classList.contains('licit-tablestyle__level--bold')
    ).toBe(true);
    expect(bullet.textContent).toBe('•');
    // Alpha has neither level nor bullet.
    expect(rows[0].querySelector('.licit-tablestyle__level')).toBeNull();
    expect(rows[0].querySelector('.licit-tablestyle__bullet')).toBeNull();
    // Gamma renders a non-bold level.
    const gammaLevel = rows[2].querySelector('.licit-tablestyle__level');
    expect(
      gammaLevel.classList.contains('licit-tablestyle__level--bold')
    ).toBe(false);
  });

  it('should filter the visible entries', async () => {
    const fixture = await create({ styles: STYLES });
    const component = fixture.componentInstance;
    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      'input[type=search]'
    );
    input.value = 'alp';
    input.dispatchEvent(new Event('input'));
    expect(component['visibleEntries']()).toEqual([STYLES[0]]);
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll(
      '.licit-tablestyle__row'
    );
    expect(rows.length).toBe(1);
  });

  it('should return all entries for a blank filter', async () => {
    const fixture = await create({ styles: STYLES });
    const component = fixture.componentInstance;
    component['filter'] = '   ';
    expect(component['visibleEntries']()).toEqual(STYLES);
  });

  it('should close with the style name when a row is clicked', async () => {
    const fixture = await create({ styles: STYLES });
    const rows: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.licit-tablestyle__row');
    rows[2].click();
    expect(dialogRef.close).toHaveBeenCalledWith('Gamma');
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({ styles: STYLES });
    fixture.componentInstance['cancel']();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
