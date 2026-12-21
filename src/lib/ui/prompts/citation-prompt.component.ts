/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import type { CitationPromptRequest } from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/** Author-role options for the first row's label select. */
const AUTHORS = ['Author', 'Publisher', 'Originator', 'Agency/Organization'];
/** Reference-label options for the first row's second select. */
const IDTYPES = [
  'Reference ID',
  'Document Serial No./Unique identifier',
];
/** Published-date label options. */
const DATES = ['Published', 'Issued', 'Posted'];
const DECLASSYFY_25PERIOD = 'Declassify After 25 years';
const DECLASSYFY_50PERIOD = 'Declassify After 50 years';
const DECLASSYFY_DATE = 'Declassify Date';

/** Declassify label options. */
const DECLASSTYPES = [
  DECLASSYFY_25PERIOD,
  DECLASSYFY_50PERIOD,
  DECLASSYFY_DATE,
];
/** Portion label options for the pages field. */
const PORTIONS = ['Page', 'Paragraph'];

/** Citation field set — mirrors the legacy `Citation` attrs. */
export interface CitationPromptResult {
  overallDocumentCapco?: string;
  author?: string;
  authorTitle?: string;
  referenceId?: string;
  referenceType?: string;
  publishedDate?: string;
  icod?: string;
  documentTitleCapco?: string;
  documentTitle?: string;
  hyperLink?: string;
  dateAccessed?: string;
  overallCitationCAPCO?: string;
  pageTitle?: string;
  extractedInfoCAPCO?: string;
  declassifyDate?: string;
  declassifyDateType?: string;
  descriptionCAPCO?: string;
  description?: string;
  citationObjectRefId?: string;
  pages?: string;
  publishedDateTitle?: string;
  from?: string;
  isCitationObject?: boolean;
  to?: string;
}

/** Citable-material entry rendered in the optional side panel. */
interface CitableMaterialItem {
  id: string;
  title: string;
  author?: string;
  overallClassification?: string;
  publishedDate?: string;
  titleClassification?: string;
}

/** Field names that make up the citation model. */
const CITATION_FIELDS: (keyof CitationPromptResult)[] = [
  'overallDocumentCapco',
  'author',
  'authorTitle',
  'referenceId',
  'referenceType',
  'publishedDate',
  'icod',
  'documentTitleCapco',
  'documentTitle',
  'hyperLink',
  'dateAccessed',
  'overallCitationCAPCO',
  'pageTitle',
  'extractedInfoCAPCO',
  'declassifyDate',
  'declassifyDateType',
  'descriptionCAPCO',
  'description',
  'citationObjectRefId',
  'pages',
  'publishedDateTitle',
  'from',
  'isCitationObject',
  'to',
];

/** Narrowed slice of the host CAPCO service the dialog calls. */
interface CitationCapcoService {
  openManagementDialog(
    selectedCapco?: unknown
  ): Promise<{ portionMarking?: string } | null>;
}

/** `YYYY-MM-DD` — the legacy `toISOString` date format. */
function toISODateString(date: Date): string {
  return (
    date.getUTCFullYear().toString().padStart(4, '0') +
    '-' +
    (date.getUTCMonth() + 1).toString().padStart(2, '0') +
    '-' +
    date.getUTCDate().toString().padStart(2, '0')
  );
}

/**
 * Default source-text preview — a port of the legacy
 * `defaultCitationText` builder, used when the request does not carry a
 * `buildSourceText` function.
 * @param citation - The working citation model.
 * @returns The composed source text.
 */
function defaultCitationText(citation: CitationPromptResult): string {
  return (
    `(${citation.overallCitationCAPCO ?? 'TBD'})` +
    ' ' +
    (citation.author ?? '') +
    ' ' +
    (citation.referenceId ?? '') +
    ' Date ' +
    (citation.publishedDateTitle ?? '') +
    ' ' +
    (citation.publishedDate ?? '') +
    ' ICOD Date ' +
    (citation.icod ?? '') +
    ' ' +
    `(${citation.documentTitleCapco ?? 'TBD'})` +
    ' ' +
    (citation.documentTitle ?? '') +
    ' pp. ' +
    (citation.pages ?? '') +
    ' Extracted information is ' +
    '(' +
    (citation.extractedInfoCAPCO ?? 'TBD') +
    ')' +
    ' Overall document classification is ' +
    '(' +
    (citation.overallDocumentCapco ?? 'TBD') +
    ')' +
    ' Date Accessed ' +
    (citation.dateAccessed ?? '') +
    ' ' +
    (citation.hyperLink ?? '') +
    ' Declassify Date ' +
    (citation.declassifyDate ?? 'TBD')
  );
}

/**
 * Citation create/edit prompt — a field-for-field, position-for-position
 * port of the legacy `CitationDialog`: CAPCO-prefixed labels, select-bound
 * label titles, date inputs, optional Citable Material side panel, and a
 * live source-text preview. Resolves the full citation object or
 * `undefined` on cancel.
 */
@Component({
  selector: 'licit-citation-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatDialogModule],
  template: `
    <mat-dialog-content class="licit-citation-dialog">
      <div class="licit-citation">
        @if (showMaterialPanel()) {
          <div class="licit-citation__materials">
            <h2>Citable Material</h2>
            @if (materials().length === 0) {
              <div class="licit-citation__materials-empty">
                <div>No Material Found</div>
              </div>
            } @else {
              <div class="licit-citation__materials-list">
                @for (item of materials(); track item.id) {
                  <button
                    type="button"
                    class="licit-citation__material"
                    [class.licit-citation__material--active]="
                      item.id === activeMaterial()
                    "
                    (click)="pickMaterial(item)"
                  >
                    <p [title]="item.title">{{ item.title }}</p>
                  </button>
                }
              </div>
            }
          </div>
        }
        <form
          class="licit-citation__form"
          (submit)="$event.preventDefault()"
        >
          <div class="licit-citation__header">
            <div class="licit-citation__field">
              <span
                class="licit-citation__label"
                [title]="capco('overallCitationCAPCO')"
                >(<button
                  type="button"
                  class="licit-citation__capco"
                  [title]="capco('overallCitationCAPCO')"
                  (click)="pickCapco('overallCitationCAPCO')"
                  >{{ capco('overallCitationCAPCO') }}</button
                >) Source Citation</span
              >
            </div>
            <div class="licit-citation__actions">
              <button
                mat-button
                type="button"
                [disabled]="!canSave()"
                (click)="apply()"
              >
                Save
              </button>
              <button mat-button type="button" (click)="cancel()">
                Cancel
              </button>
            </div>
          </div>
          <hr class="licit-citation__hr" />

          <div class="licit-citation__row">
            <div class="licit-citation__field">
              <select
                class="licit-citation__select"
                name="authorTitle"
                [(ngModel)]="citation.authorTitle"
                [ngModelOptions]="{ standalone: true }"
              >
                @for (opt of authors; track opt) {
                  <option [value]="opt">{{ opt }}</option>
                }
              </select>
              <input
                type="text"
                name="author"
                [(ngModel)]="citation.author"
                [ngModelOptions]="{ standalone: true }"
              />
            </div>
            <div class="licit-citation__field">
              <select
                class="licit-citation__select"
                name="referenceType"
                [(ngModel)]="citation.referenceType"
                [ngModelOptions]="{ standalone: true }"
              >
                @for (opt of idTypes; track opt) {
                  <option [value]="opt">{{ opt }}</option>
                }
              </select>
              <input
                type="text"
                name="referenceId"
                [(ngModel)]="citation.referenceId"
                (ngModelChange)="onReferenceId($event)"
                [ngModelOptions]="{ standalone: true }"
              />
            </div>
          </div>

          <div class="licit-citation__row">
            <div class="licit-citation__field">
              <select
                class="licit-citation__select"
                name="publishedDateTitle"
                [(ngModel)]="citation.publishedDateTitle"
                [ngModelOptions]="{ standalone: true }"
              >
                @for (opt of dates; track opt) {
                  <option [value]="opt">{{ opt }}</option>
                }
              </select>
              <input
                type="date"
                name="publishedDate"
                [ngModel]="citation.publishedDate"
                (ngModelChange)="onPublishedDate($event)"
                [ngModelOptions]="{ standalone: true }"
              />
            </div>
            <div class="licit-citation__field">
              <label class="licit-citation__label" for="licit-cite-icod"
                >ICOD</label
              >
              <input
                type="date"
                id="licit-cite-icod"
                name="icod"
                [(ngModel)]="citation.icod"
                [ngModelOptions]="{ standalone: true }"
              />
            </div>
            <div class="licit-citation__field">
              <select
                class="licit-citation__select"
                name="declassifyDateType"
                [ngModel]="declassifyType()"
                (ngModelChange)="onDeclassifyType($event)"
                [ngModelOptions]="{ standalone: true }"
              >
                @for (opt of declassTypes; track opt) {
                  <option [value]="opt">{{ opt }}</option>
                }
              </select>
              <input
                type="date"
                name="declassifyDate"
                [disabled]="declassifyType() !== declassifyDateOption"
                [(ngModel)]="citation.declassifyDate"
                [ngModelOptions]="{ standalone: true }"
              />
            </div>
            <div class="licit-citation__field licit-citation__field--shrink">
              <label
                class="licit-citation__label"
                for="licit-cite-accessed"
                >Date Accessed</label
              >
              <input
                type="date"
                id="licit-cite-accessed"
                name="dateAccessed"
                [(ngModel)]="citation.dateAccessed"
                [ngModelOptions]="{ standalone: true }"
              />
            </div>
          </div>

          <div class="licit-citation__row">
            <div class="licit-citation__field licit-citation__field--wide">
              <label
                class="licit-citation__label"
                for="licit-cite-doctitle"
                [title]="capco('documentTitleCapco')"
                >(<button
                  type="button"
                  class="licit-citation__capco"
                  [title]="capco('documentTitleCapco')"
                  (click)="pickCapco('documentTitleCapco')"
                  >{{ capco('documentTitleCapco') }}</button
                >) Document Title</label
              >
              <input
                type="text"
                id="licit-cite-doctitle"
                name="documentTitle"
                [(ngModel)]="citation.documentTitle"
                [ngModelOptions]="{ standalone: true }"
              />
            </div>
            <div class="licit-citation__field">
              <select
                class="licit-citation__select"
                name="pageTitle"
                [(ngModel)]="citation.pageTitle"
                [ngModelOptions]="{ standalone: true }"
              >
                @for (opt of portions; track opt) {
                  <option [value]="opt">{{ opt }}</option>
                }
              </select>
              <input
                type="text"
                name="pages"
                [(ngModel)]="citation.pages"
                [ngModelOptions]="{ standalone: true }"
              />
            </div>
          </div>

          <div class="licit-citation__row">
            <div class="licit-citation__field">
              <span
                class="licit-citation__label"
                [title]="capco('extractedInfoCAPCO')"
                >(<button
                  type="button"
                  class="licit-citation__capco"
                  [title]="capco('extractedInfoCAPCO')"
                  (click)="pickCapco('extractedInfoCAPCO')"
                  >{{ capco('extractedInfoCAPCO') }}</button
                >) cited portion classification</span
              >
            </div>
            <div class="licit-citation__field">
              <span
                class="licit-citation__label"
                [title]="capco('overallDocumentCapco')"
                >(<button
                  type="button"
                  class="licit-citation__capco"
                  [title]="capco('overallDocumentCapco')"
                  (click)="pickCapco('overallDocumentCapco')"
                  >{{ capco('overallDocumentCapco') }}</button
                >) Overall document classification</span
              >
            </div>
          </div>

          <div class="licit-citation__row licit-citation__row--col">
            <div class="licit-citation__field">
              <label
                class="licit-citation__label"
                for="licit-cite-desc"
                [title]="capco('descriptionCAPCO')"
                >(<button
                  type="button"
                  class="licit-citation__capco"
                  [title]="capco('descriptionCAPCO')"
                  (click)="pickCapco('descriptionCAPCO')"
                  >{{ capco('descriptionCAPCO') }}</button
                >) Description</label
              >
            </div>
            <textarea
              class="licit-citation__textarea"
              id="licit-cite-desc"
              name="description"
              rows="4"
              [attr.data-disabled]="citation.isCitationObject || null"
              [(ngModel)]="citation.description"
              [ngModelOptions]="{ standalone: true }"
            ></textarea>
          </div>

          <div class="licit-citation__row">
            <div class="licit-citation__field">
              <label
                class="licit-citation__label"
                for="licit-cite-hyperlink"
                >Web-accessible hyperlink</label
              >
              <input
                type="text"
                id="licit-cite-hyperlink"
                name="hyperLink"
                [(ngModel)]="citation.hyperLink"
                [ngModelOptions]="{ standalone: true }"
              />
            </div>
          </div>

          <hr class="licit-citation__hr" />
          <textarea
            class="licit-citation__preview"
            name="sourceText"
            readonly
            rows="4"
            [value]="sourceText()"
          ></textarea>
        </form>
      </div>
    </mat-dialog-content>
  `,
  styles: [
    PROMPT_DIALOG_STYLES,
    `
      :host {
        max-width: none;
      }
      .licit-citation-dialog {
        max-height: none;
      }
      .licit-citation {
        display: flex;
        flex-direction: row;
        width: 100%;
        height: 625px;
        max-height: calc(100vh - 140px);
        overflow: hidden;
      }
      .licit-citation__materials {
        display: flex;
        flex-direction: column;
        width: 220px;
        min-width: 180px;
        border-right: 1px solid var(--mat-sys-outline-variant);
        padding: 8px;
        overflow: hidden;
      }
      .licit-citation__materials-list {
        overflow-y: auto;
      }
      .licit-citation__material {
        display: block;
        width: 100%;
        text-align: left;
        background: none;
        border: none;
        padding: 4px;
        cursor: pointer;
        font: inherit;
      }
      .licit-citation__material--active {
        background: var(--mat-sys-secondary-container);
      }
      .licit-citation__material p {
        margin: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .licit-citation__form {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
      }
      .licit-citation__header {
        display: flex;
        font-size: 2em;
      }
      .licit-citation__actions {
        margin-top: -5px;
        flex-grow: 0;
        white-space: nowrap;
      }
      .licit-citation__row {
        display: flex;
      }
      .licit-citation__row--col {
        flex-direction: column;
      }
      .licit-citation__field {
        display: flex;
        flex-direction: column;
        flex-grow: 1;
        margin: 0.5em 0.5em;
        min-width: 0;
      }
      .licit-citation__field--wide {
        flex-grow: 3;
      }
      .licit-citation__field--shrink {
        flex-grow: 0;
      }
      .licit-citation__header .licit-citation__field {
        flex-grow: 1;
      }
      .licit-citation__label {
        font-size: 1em;
        vertical-align: middle;
        width: 100%;
      }
      .licit-citation__header .licit-citation__label {
        font-size: 1em;
      }
      .licit-citation__capco {
        background: transparent;
        border: none;
        color: inherit;
        font-weight: bold;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        padding: 0;
        cursor: pointer;
        font-size: inherit;
      }
      .licit-citation__select {
        width: 100%;
        font: inherit;
      }
      .licit-citation__field input {
        border: 1px solid lightgray;
        height: 1.5em;
        width: 100%;
        box-sizing: border-box;
        font: inherit;
      }
      .licit-citation__field input[type='date'] {
        height: 2.5em;
      }
      .licit-citation__textarea {
        border: 1px solid lightgrey;
        font-family: helvetica;
        font-size: 13px;
        resize: none;
        margin: 0 0.5em;
      }
      .licit-citation__preview {
        border: none;
        font-family: arial, sans-serif;
        font-size: 14px;
        margin: 0 0.5em;
        resize: none;
        background: transparent;
        color: inherit;
      }
      .licit-citation__hr {
        width: 100%;
        margin-bottom: 5px;
        margin-top: 5px;
      }
      .licit-citation__materials-empty {
        color: var(--mat-sys-outline);
      }
    `,
  ],
})
export class LicitCitationPromptComponent {
  private readonly dialogRef =
    inject<
      MatDialogRef<LicitCitationPromptComponent, CitationPromptResult>
    >(MatDialogRef);

  /** Request data supplied via {@link MAT_DIALOG_DATA}. */
  protected readonly data = inject<CitationPromptRequest>(MAT_DIALOG_DATA);

  /** Select-option groups. */
  protected readonly authors = AUTHORS;
  protected readonly idTypes = IDTYPES;
  protected readonly dates = DATES;
  protected readonly declassTypes = DECLASSTYPES;
  protected readonly portions = PORTIONS;
  /** Option that unlocks the free declassify date input. */
  protected readonly declassifyDateOption = DECLASSYFY_DATE;

  /** Editable citation model. */
  protected readonly citation: CitationPromptResult = {};

  /** Citable-material entries for the side panel. */
  protected readonly materials = signal<CitableMaterialItem[]>([]);
  /** Whether the side panel renders (legacy: only when a list is passed). */
  protected readonly showMaterialPanel = signal(false);
  /** Id of the material entry last applied. */
  protected readonly activeMaterial = signal<string | null>(null);
  /** Live source-text preview. */
  protected readonly sourceText = signal('');

  private readonly capcoService = this.narrowCapcoService(
    this.data.capcoService
  );
  private readonly buildSourceText = this.narrowBuilder(
    this.data.buildSourceText
  );

  constructor() {
    const citation = this.data.citation;
    if (this.isRecord(citation)) {
      for (const key of CITATION_FIELDS) {
        const value = citation[key];
        if (typeof value === 'string' || typeof value === 'boolean') {
          this.citation[key] = value as never;
        }
      }
      this.citation.dateAccessed = this.isoDate(
        this.citation.dateAccessed ?? ''
      );
      this.citation.icod = this.isoDate(this.citation.icod ?? '');
      this.citation.declassifyDate = this.isoDate(
        this.citation.declassifyDate ?? ''
      );
      this.citation.publishedDate = this.isoDate(
        this.citation.publishedDate ?? ''
      );
    }
    if (this.data.referenceId) {
      this.citation.referenceId = this.data.referenceId;
    }
    this.citation.authorTitle ??= 'Author';
    this.citation.publishedDateTitle ??= 'Published';
    this.citation.declassifyDateType ??= DECLASSYFY_25PERIOD;
    this.citation.pageTitle ??= 'Page';

    const materials = this.narrowMaterials(this.data.citableMaterial);
    if (materials) {
      this.showMaterialPanel.set(true);
      this.materials.set(materials);
    }
    this.refreshSourceText();
  }

  /** The declassify label select's effective value. */
  protected declassifyType(): string {
    return this.citation.declassifyDateType ?? DECLASSYFY_25PERIOD;
  }

  /** CAPCO text for a field, `TBD`/`N/A` defaults like the legacy dialog. */
  protected capco(
    field:
      | 'overallCitationCAPCO'
      | 'documentTitleCapco'
      | 'extractedInfoCAPCO'
      | 'overallDocumentCapco'
      | 'descriptionCAPCO'
  ): string {
    return (
      this.citation[field] ??
      (field === 'descriptionCAPCO' ? 'N/A' : 'TBD')
    );
  }

  /** Whether the Save button can commit. */
  protected canSave(): boolean {
    return !!this.citation.referenceId?.trim();
  }

  /**
   * Reference-id edits also mirror into `citationObjectRefId` (the legacy
   * citation-object back-reference).
   * @param value - The new reference id.
   */
  protected onReferenceId(value: string): void {
    this.citation.referenceId = value;
    this.citation.citationObjectRefId = value;
    this.refreshSourceText();
  }

  /**
   * Published-date edits fill `icod` when empty and recompute
   * `declassifyDate` (published + 25/50y) while a period option is selected.
   * @param value - The new `YYYY-MM-DD` date.
   */
  protected onPublishedDate(value: string): void {
    this.citation.publishedDate = value;
    this.citation.icod ??= value;
    if (!this.citation.icod) {
      this.citation.icod = value;
    }
    if (value && this.declassifyType() !== DECLASSYFY_DATE) {
      this.citation.declassifyDate = this.offsetYears(
        value,
        this.declassifyType() === DECLASSYFY_25PERIOD ? 25 : 50
      );
    }
    this.refreshSourceText();
  }

  /**
   * Declassify-type edits recompute `declassifyDate` from the published
   * date while a period option is selected.
   * @param value - The chosen option.
   */
  protected onDeclassifyType(value: string): void {
    this.citation.declassifyDateType = value;
    if (this.citation.publishedDate && value !== DECLASSYFY_DATE) {
      this.citation.declassifyDate = this.offsetYears(
        this.citation.publishedDate,
        value === DECLASSYFY_25PERIOD ? 25 : 50
      );
    }
    this.refreshSourceText();
  }

  /**
   * Open the host CAPCO management dialog and store the chosen portion
   * marking on the field.
   * @param field - The CAPCO field to update.
   */
  protected pickCapco(field: keyof CitationPromptResult): void {
    const service = this.capcoService;
    if (!service) {
      return;
    }
    void service.openManagementDialog().then((val) => {
      if (val?.portionMarking) {
        this.citation[field] = val.portionMarking as never;
        this.refreshSourceText();
      }
    });
  }

  /**
   * Apply a citable-material entry's metadata to the citation.
   * @param item - The picked material.
   */
  protected pickMaterial(item: CitableMaterialItem): void {
    this.activeMaterial.set(item.id);
    this.citation.documentTitle = item.title;
    this.citation.author = item.author;
    this.citation.publishedDate = this.isoDate(item.publishedDate ?? '');
    this.citation.overallDocumentCapco = item.overallClassification;
    this.citation.documentTitleCapco = item.titleClassification;
    this.refreshSourceText();
  }

  /** Recompute the readonly preview from the builder (or the default). */
  protected refreshSourceText(): void {
    const builder = this.buildSourceText ?? defaultCitationText;
    this.sourceText.set(builder(this.citation));
  }

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Resolve the entered citation. */
  protected apply(): void {
    this.dialogRef.close({ ...this.citation });
  }

  /**
   * Recompute a declassify date `years` past a `YYYY-MM-DD` date.
   * @param date - The base date.
   * @param years - Whole years to add.
   * @returns The offset `YYYY-MM-DD` date.
   */
  private offsetYears(date: string, years: number): string {
    const parsed = new Date(date);
    parsed.setUTCFullYear(parsed.getUTCFullYear() + years);
    return toISODateString(parsed);
  }

  /**
   * Normalize an ISO(-ish) date string to the `YYYY-MM-DD` a date input
   * displays.
   * @param value - The raw stored date.
   * @returns The trimmed date portion.
   */
  private isoDate(value: string): string {
    return value.length >= 10 ? value.slice(0, 10) : value;
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }

  private narrowCapcoService(
    value: unknown
  ): CitationCapcoService | undefined {
    if (
      this.isRecord(value) &&
      typeof value['openManagementDialog'] === 'function'
    ) {
      return value as unknown as CitationCapcoService;
    }
    return undefined;
  }

  private narrowBuilder(
    value: unknown
  ): ((citation: CitationPromptResult) => string) | undefined {
    return typeof value === 'function'
      ? (value as (citation: CitationPromptResult) => string)
      : undefined;
  }

  private narrowMaterials(value: unknown): CitableMaterialItem[] | undefined {
    if (!Array.isArray(value)) {
      return undefined;
    }
    return value.filter(
      (item): item is CitableMaterialItem =>
        this.isRecord(item) && typeof item['id'] === 'string'
    );
  }
}
