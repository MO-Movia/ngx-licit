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
import type { CitationSearchPromptRequest } from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/** A single citation search result row. */
export interface CitationSearchResult {
  referenceId: string;
  label: string;
}

/**
 * Citation source search prompt — query input plus a selectable results list.
 * The results are supplied through `data`-free configuration on the component
 * inputs is not possible for dialogs, so the component accepts an optional
 * `search` delegate injected via `MAT_DIALOG_DATA` when a host provides one;
 * otherwise it resolves the typed reference ID directly.
 *
 * Resolves the chosen `CitationSearchResult`/`{referenceId}` or `undefined`
 * on cancel.
 */
@Component({
  selector: 'licit-citation-search-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Find Citation Source</h2>
    <mat-dialog-content>
      <div class="licit-prompt__field">
        <label for="licit-cite-search">Search</label>
        <input
          id="licit-cite-search"
          type="search"
          [(ngModel)]="query"
          (keydown.enter)="search()"
        />
      </div>
      @if (searching()) {
        <div class="licit-prompt__hint">Searching…</div>
      }
      @if (results().length) {
        <ul class="licit-cite-search__results">
          @for (item of results(); track item.referenceId) {
            <li>
              <button
                type="button"
                class="licit-cite-search__result"
                (click)="pick(item)"
              >
                <strong>{{ item.referenceId }}</strong> — {{ item.label }}
              </button>
            </li>
          }
        </ul>
      }
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button type="button" (click)="cancel()">Cancel</button>
      <button mat-button type="button" (click)="search()">Search</button>
      <button
        mat-flat-button
        type="button"
        [disabled]="!query.trim()"
        (click)="useQuery()"
      >
        Use value
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    PROMPT_DIALOG_STYLES,
    `
      .licit-cite-search__results {
        list-style: none;
        margin: 0;
        padding: 0;
        max-height: 240px;
        overflow-y: auto;
      }
      .licit-cite-search__result {
        display: block;
        width: 100%;
        padding: 6px 8px;
        border: none;
        background: transparent;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .licit-cite-search__result:hover {
        background: color-mix(in srgb, var(--mat-sys-on-surface) 8%, transparent);
      }
    `,
  ],
})
export class LicitCitationSearchPromptComponent {
  private readonly dialogRef =
    inject<MatDialogRef<LicitCitationSearchPromptComponent, unknown>>(
      MatDialogRef
    );

  /** Bound query text. */
  protected query = '';
  /** Current result rows. */
  protected readonly results = signal<CitationSearchResult[]>([]);
  /** Whether a search delegate is running. */
  protected readonly searching = signal(false);

  private readonly searchDelegate?: (
    query: string,
    req: CitationSearchPromptRequest
  ) => Promise<CitationSearchResult[]>;
  private readonly req?: CitationSearchPromptRequest;

  constructor() {
    const data = inject<{
      req?: CitationSearchPromptRequest;
      search?: (
        query: string,
        req: CitationSearchPromptRequest
      ) => Promise<CitationSearchResult[]>;
    }>(MAT_DIALOG_DATA, { optional: true });
    this.req = data?.req;
    this.searchDelegate = data?.search;
  }

  /** Run the configured search delegate, if any. */
  protected search(): void {
    if (!this.searchDelegate || !this.req || !this.query.trim()) {
      return;
    }
    this.searching.set(true);
    this.searchDelegate(this.query.trim(), this.req)
      .then((items) => this.results.set(items))
      .catch(() => this.results.set([]))
      .finally(() => this.searching.set(false));
  }

  /**
   * Resolve a picked result row.
   * @param item - The chosen result.
   */
  protected pick(item: CitationSearchResult): void {
    this.dialogRef.close(item);
  }

  /** Resolve the raw query as a reference ID. */
  protected useQuery(): void {
    this.dialogRef.close({ referenceId: this.query.trim() });
  }

  /** Dismiss without a result. */
  protected cancel(): void {
    this.dialogRef.close();
  }
}
