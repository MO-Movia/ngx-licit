/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitCitationSearchPromptComponent } from './citation-search-prompt.component';
import type { CitationSearchResult } from './citation-search-prompt.component';
import type { CitationSearchPromptRequest } from '../ui-host.types';

/** Shape of the MAT_DIALOG_DATA accepted by the search prompt. */
interface SearchPromptData {
  req?: CitationSearchPromptRequest;
  search?: (
    query: string,
    req: CitationSearchPromptRequest
  ) => Promise<CitationSearchResult[]>;
}

describe('LicitCitationSearchPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The search configuration supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: SearchPromptData | undefined
  ): Promise<ComponentFixture<LicitCitationSearchPromptComponent>> {
    dialogRef = { close: vi.fn() };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LicitCitationSearchPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(
      LicitCitationSearchPromptComponent
    );
    fixture.detectChanges();
    return fixture;
  }

  it('should create without a search delegate', async () => {
    const fixture = await create(undefined);
    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.componentInstance['results']().length).toBe(0);
  });

  /**
   * Type a query into the rendered search input.
   * @param fixture - The component fixture.
   * @param value - The query text.
   */
  function typeQuery(
    fixture: ComponentFixture<LicitCitationSearchPromptComponent>,
    value: string
  ): void {
    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      'input[type=search]'
    );
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  /**
   * Click the rendered button containing the given text.
   * @param fixture - The component fixture.
   * @param text - Text contained in the button.
   */
  function clickButton(
    fixture: ComponentFixture<LicitCitationSearchPromptComponent>,
    text: string
  ): void {
    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('button');
    const button = [...buttons].find((b) => b.textContent?.includes(text));
    button?.click();
  }

  it('should run the search delegate and render results', async () => {
    const req = {} as CitationSearchPromptRequest;
    const search = vi
      .fn()
      .mockResolvedValue([
        { referenceId: 'r1', label: 'First' },
        { referenceId: 'r2', label: 'Second' },
      ]);
    const fixture = await create({ req, search });
    const component = fixture.componentInstance;
    typeQuery(fixture, 'query');
    clickButton(fixture, 'Search');
    expect(component['searching']()).toBe(true);
    await fixture.whenStable();
    expect(component['searching']()).toBe(false);
    expect(search).toHaveBeenCalledWith('query', req);
    expect(component['results']().length).toBe(2);
    fixture.detectChanges();
    const rows: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.licit-cite-search__result');
    expect(rows.length).toBe(2);
    // Clicking a row resolves the result.
    rows[0].click();
    expect(dialogRef.close).toHaveBeenCalledWith({
      referenceId: 'r1',
      label: 'First',
    });
  });

  it('should clear results when the delegate rejects', async () => {
    const req = {} as CitationSearchPromptRequest;
    const search = vi.fn().mockRejectedValue(new Error('boom'));
    const fixture = await create({ req, search });
    const component = fixture.componentInstance;
    component['query'] = 'q';
    component['search']();
    await fixture.whenStable();
    expect(component['results']()).toEqual([]);
    expect(component['searching']()).toBe(false);
  });

  it('should not search without a delegate, req, or query', async () => {
    const search = vi.fn().mockResolvedValue([]);
    const req = {} as CitationSearchPromptRequest;

    // No delegate.
    const fixture = await create({ req });
    const component = fixture.componentInstance;
    component['query'] = 'q';
    component['search']();
    expect(component['searching']()).toBe(false);

    // No req.
    const fixture2 = await create({ search });
    const component2 = fixture2.componentInstance;
    component2['query'] = 'q';
    component2['search']();
    expect(search).not.toHaveBeenCalled();

    // Blank query.
    const fixture3 = await create({ req, search });
    const component3 = fixture3.componentInstance;
    component3['query'] = '   ';
    component3['search']();
    expect(search).not.toHaveBeenCalled();
  });

  it('should trigger search on Enter in the query input', async () => {
    const req = {} as CitationSearchPromptRequest;
    const search = vi.fn().mockResolvedValue([]);
    const fixture = await create({ req, search });
    typeQuery(fixture, 'q');
    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      'input[type=search]'
    );
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(search).toHaveBeenCalledWith('q', req);
    await fixture.whenStable();
  });

  it('should close with the picked result', async () => {
    const fixture = await create(undefined);
    const item = { referenceId: 'r1', label: 'First' };
    fixture.componentInstance['pick'](item);
    expect(dialogRef.close).toHaveBeenCalledWith(item);
  });

  it('should close with the raw query on useQuery', async () => {
    const fixture = await create(undefined);
    typeQuery(fixture, '  typed-ref  ');
    fixture.detectChanges();
    clickButton(fixture, 'Use value');
    expect(dialogRef.close).toHaveBeenCalledWith({
      referenceId: 'typed-ref',
    });
  });

  it('should keep Use value disabled for a blank query', async () => {
    const fixture = await create(undefined);
    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('button');
    const useButton = [...buttons].find((b) =>
      b.textContent?.includes('Use value')
    );
    expect(useButton?.disabled).toBe(true);
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create(undefined);
    clickButton(fixture, 'Cancel');
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
