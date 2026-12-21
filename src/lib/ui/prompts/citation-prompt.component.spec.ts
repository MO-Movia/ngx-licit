/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitCitationPromptComponent } from './citation-prompt.component';
import type { CitationPromptRequest } from '../ui-host.types';

describe('LicitCitationPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The citation request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: CitationPromptRequest
  ): Promise<ComponentFixture<LicitCitationPromptComponent>> {
    dialogRef = { close: vi.fn() };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LicitCitationPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitCitationPromptComponent);
    fixture.detectChanges();
    return fixture;
  }

  /**
   * Query a rendered field control by its `name` attribute.
   * @param fixture - The component fixture.
   * @param name - The control name.
   * @returns The control element.
   */
  function field<T extends HTMLElement>(
    fixture: ComponentFixture<LicitCitationPromptComponent>,
    name: string
  ): T {
    const el: T | null = fixture.nativeElement.querySelector(
      `[name="${name}"]`
    );
    expect(el).toBeTruthy();
    return el as T;
  }

  /**
   * Set a control value and fire the input event ngModel listens for.
   * @param fixture - The component fixture.
   * @param name - The control name.
   * @param value - The value to enter.
   */
  function typeIn(
    fixture: ComponentFixture<LicitCitationPromptComponent>,
    name: string,
    value: string
  ): void {
    const input = field<HTMLInputElement>(fixture, name);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  /**
   * Choose a select value and fire the change event ngModel listens for.
   * @param fixture - The component fixture.
   * @param name - The control name.
   * @param value - The value to select.
   */
  function select(
    fixture: ComponentFixture<LicitCitationPromptComponent>,
    name: string,
    value: string
  ): void {
    const input = field<HTMLSelectElement>(fixture, name);
    input.value = value;
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  it('should render the legacy field set in create mode', async () => {
    const fixture = await create({ mode: 'create' } as CitationPromptRequest);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Source Citation');
    expect(el.textContent).toContain('cited portion classification');
    expect(el.textContent).toContain('Overall document classification');
    expect(el.textContent).toContain('Description');
    expect(el.textContent).toContain('Web-accessible hyperlink');
    expect(el.textContent).toContain('Date Accessed');
    expect(el.textContent).toContain('ICOD');
    for (const name of [
      'author',
      'authorTitle',
      'referenceId',
      'referenceType',
      'publishedDate',
      'publishedDateTitle',
      'icod',
      'declassifyDate',
      'declassifyDateType',
      'dateAccessed',
      'documentTitle',
      'pages',
      'pageTitle',
      'description',
      'hyperLink',
      'sourceText',
    ]) {
      field(fixture, name);
    }
  });

  it('should seed fields from the citation record', async () => {
    const fixture = await create({
      mode: 'modify',
      citation: {
        documentTitle: 'Title',
        author: 'Author',
        publishedDate: '2020-01-01',
        hyperLink: 'https://x',
        description: 'Desc',
        referenceId: 'citeref',
        authorTitle: 'Publisher',
      },
    } as CitationPromptRequest);
    const citation = fixture.componentInstance['citation'];
    expect(citation.referenceId).toBe('citeref');
    expect(citation.documentTitle).toBe('Title');
    expect(citation.author).toBe('Author');
    expect(citation.publishedDate).toBe('2020-01-01');
    expect(citation.hyperLink).toBe('https://x');
    expect(citation.description).toBe('Desc');
    expect(citation.authorTitle).toBe('Publisher');
  });

  it('should keep the request referenceId over the citation one', async () => {
    const fixture = await create({
      mode: 'modify',
      referenceId: 'explicit',
      citation: { referenceId: 'citeref' },
    } as CitationPromptRequest);
    expect(fixture.componentInstance['citation'].referenceId).toBe(
      'explicit'
    );
  });

  it('should apply legacy defaults when the citation is not a record', async () => {
    const fixture = await create({
      mode: 'create',
      citation: 'nope',
    } as CitationPromptRequest);
    const citation = fixture.componentInstance['citation'];
    expect(citation.authorTitle).toBe('Author');
    expect(citation.publishedDateTitle).toBe('Published');
    expect(citation.declassifyDateType).toBe('Declassify After 25 years');
    expect(citation.pageTitle).toBe('Page');
  });

  it('should sync citationObjectRefId and compute ICOD/declassify on published date', async () => {
    const fixture = await create({ mode: 'create' } as CitationPromptRequest);
    typeIn(fixture, 'referenceId', 'ref-1');
    typeIn(fixture, 'publishedDate', '2020-06-15');
    const citation = fixture.componentInstance['citation'];
    expect(citation.citationObjectRefId).toBe('ref-1');
    expect(citation.icod).toBe('2020-06-15');
    expect(citation.declassifyDate).toBe('2045-06-15');
  });

  it('should enable the declassify date input only for the date option', async () => {
    const fixture = await create({ mode: 'create' } as CitationPromptRequest);
    const input = field<HTMLInputElement>(fixture, 'declassifyDate');
    expect(input.disabled).toBe(true);
    fixture.componentInstance['onDeclassifyType']('Declassify Date');
    expect(fixture.componentInstance['citation'].declassifyDateType).toBe(
      'Declassify Date'
    );
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(field<HTMLInputElement>(fixture, 'declassifyDate').disabled).toBe(
      false
    );
  });

  it('should apply a CAPCO pick through the service', async () => {
    const openManagementDialog = vi
      .fn()
      .mockResolvedValue({ portionMarking: 'S' });
    const fixture = await create({
      mode: 'create',
      capcoService: { openManagementDialog },
    } as unknown as CitationPromptRequest);
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.licit-citation__header .licit-citation__capco'
    );
    button.click();
    await fixture.whenStable();
    expect(openManagementDialog).toHaveBeenCalled();
    expect(fixture.componentInstance['citation'].overallCitationCAPCO).toBe(
      'S'
    );
  });

  it('should show the citable material panel only when a list is passed', async () => {
    const fixture = await create({ mode: 'create' } as CitationPromptRequest);
    expect(
      fixture.nativeElement.querySelector('.licit-citation__materials')
    ).toBeNull();
    const withMaterials = await create({
      mode: 'create',
      citableMaterial: [
        {
          id: 'm1',
          title: 'Doc A',
          author: 'Ann',
          publishedDate: '2021-02-03',
          overallClassification: 'U',
          titleClassification: 'U',
        },
      ],
    } as unknown as CitationPromptRequest);
    const item: HTMLButtonElement =
      withMaterials.nativeElement.querySelector(
        '.licit-citation__material'
      );
    item.click();
    const citation = withMaterials.componentInstance['citation'];
    expect(citation.documentTitle).toBe('Doc A');
    expect(citation.author).toBe('Ann');
    expect(citation.overallDocumentCapco).toBe('U');
  });

  it('should close with the citation on apply', async () => {
    const fixture = await create({ mode: 'create' } as CitationPromptRequest);
    typeIn(fixture, 'referenceId', 'ref');
    typeIn(fixture, 'documentTitle', 'T');
    typeIn(fixture, 'author', 'A');
    typeIn(fixture, 'hyperLink', 'https://x');
    typeIn(fixture, 'description', 'D');
    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.licit-citation__actions button');
    buttons[0].click();
    expect(dialogRef.close).toHaveBeenCalledWith(
      expect.objectContaining({
        referenceId: 'ref',
        citationObjectRefId: 'ref',
        documentTitle: 'T',
        author: 'A',
        hyperLink: 'https://x',
        description: 'D',
      })
    );
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({ mode: 'create' } as CitationPromptRequest);
    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.licit-citation__actions button');
    buttons[1].click();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });

  it('should disable Save until a reference ID is entered', async () => {
    const fixture = await create({ mode: 'create' } as CitationPromptRequest);
    const save: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.licit-citation__actions button'
    );
    expect(save.disabled).toBe(true);
    typeIn(fixture, 'referenceId', 'ref');
    expect(
      fixture.nativeElement.querySelector('.licit-citation__actions button')
        .disabled
    ).toBe(false);
  });

  it('should bind the remaining selects and inputs through the template', async () => {
    const fixture = await create({ mode: 'create' } as CitationPromptRequest);
    select(fixture, 'authorTitle', 'Publisher');
    select(
      fixture,
      'referenceType',
      'Document Serial No./Unique identifier'
    );
    select(fixture, 'publishedDateTitle', 'Issued');
    select(fixture, 'declassifyDateType', 'Declassify Date');
    typeIn(fixture, 'icod', '2022-01-02');
    typeIn(fixture, 'declassifyDate', '2032-02-03');
    typeIn(fixture, 'dateAccessed', '2024-03-04');
    select(fixture, 'pageTitle', 'Paragraph');
    typeIn(fixture, 'pages', '12');

    expect(fixture.componentInstance['citation']).toMatchObject({
      authorTitle: 'Publisher',
      referenceType: 'Document Serial No./Unique identifier',
      publishedDateTitle: 'Issued',
      declassifyDateType: 'Declassify Date',
      icod: '2022-01-02',
      declassifyDate: '2032-02-03',
      dateAccessed: '2024-03-04',
      pageTitle: 'Paragraph',
      pages: '12',
    });

    const form: HTMLFormElement = fixture.nativeElement.querySelector('form');
    form.dispatchEvent(new Event('submit', { cancelable: true }));
  });

  it('should render the empty state for an empty citable-material list', async () => {
    const fixture = await create({
      mode: 'create',
      citableMaterial: [],
    } as unknown as CitationPromptRequest);
    expect(
      fixture.nativeElement.querySelector('.licit-citation__materials-empty')
        .textContent
    ).toContain('No Material Found');
  });

  it('should apply CAPCO picks from every CAPCO button', async () => {
    const openManagementDialog = vi
      .fn()
      .mockResolvedValue({ portionMarking: 'U' });
    const fixture = await create({
      mode: 'create',
      capcoService: { openManagementDialog },
    } as unknown as CitationPromptRequest);
    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.licit-citation__capco');
    expect(buttons.length).toBe(5);

    for (const button of buttons) {
      button.click();
    }
    await fixture.whenStable();

    expect(fixture.componentInstance['citation']).toMatchObject({
      overallCitationCAPCO: 'U',
      documentTitleCapco: 'U',
      extractedInfoCAPCO: 'U',
      overallDocumentCapco: 'U',
      descriptionCAPCO: 'U',
    });
  });

  it('should ignore missing CAPCO services and empty CAPCO responses', async () => {
    const withoutService = await create({
      mode: 'create',
    } as CitationPromptRequest);
    expect(() =>
      withoutService.componentInstance['pickCapco']('overallCitationCAPCO')
    ).not.toThrow();

    const openManagementDialog = vi.fn().mockResolvedValue({});
    const fixture = await create({
      mode: 'create',
      capcoService: { openManagementDialog },
    } as unknown as CitationPromptRequest);
    fixture.componentInstance['pickCapco']('overallCitationCAPCO');
    await fixture.whenStable();
    expect(
      fixture.componentInstance['citation'].overallCitationCAPCO
    ).toBeUndefined();
  });

  it('should use a custom source-text builder when provided', async () => {
    const fixture = await create({
      mode: 'create',
      buildSourceText: (citation: { referenceId?: string }) =>
        `custom:${citation.referenceId}`,
    } as unknown as CitationPromptRequest);
    typeIn(fixture, 'referenceId', 'ref-9');
    expect(fixture.componentInstance['sourceText']()).toBe('custom:ref-9');
  });

  it('should handle published-date and declassify edge cases', async () => {
    const fixture = await create({
      mode: 'create',
      citation: { icod: '' },
    } as CitationPromptRequest);
    const component = fixture.componentInstance;

    component['onPublishedDate']('2020-01-01');
    expect(component['citation'].icod).toBe('2020-01-01');
    expect(component['citation'].declassifyDate).toBe('2045-01-01');

    component['onDeclassifyType']('Declassify After 50 years');
    expect(component['citation'].declassifyDate).toBe('2070-01-01');

    component['onDeclassifyType']('Declassify Date');
    const previous = component['citation'].declassifyDate;
    component['onPublishedDate']('2021-01-01');
    expect(component['citation'].declassifyDate).toBe(previous);

    component['citation'].publishedDate = '';
    component['onDeclassifyType']('Declassify After 25 years');
    expect(component['citation'].declassifyDate).toBe(previous);

    component['onPublishedDate']('');
    expect(component['citation'].publishedDate).toBe('');
  });
});
