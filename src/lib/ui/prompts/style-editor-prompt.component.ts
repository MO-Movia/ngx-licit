/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NgStyle } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import type { StyleEditorPromptRequest } from '../ui-host.types';
import { PROMPT_DIALOG_STYLES } from './prompt-dialog.styles';

/**
 * Result resolved by {@link LicitStyleEditorPromptComponent} — a licit
 * `Style`-shaped object (`{styleName, mode, description, styles}`) using the
 * legacy `CustomStyleEditor` attribute keys.
 */
export interface StyleEditorPromptResult {
  styleName: string;
  mode: 'create' | 'edit';
  description: string;
  styles: Record<string, unknown>;
}

/** Editable custom-style attributes (legacy licit `Style['styles']` keys). */
interface StyleAttrs {
  fontName?: string;
  fontSize?: string;
  strong?: boolean;
  em?: boolean;
  underline?: boolean;
  strike?: boolean;
  super?: boolean;
  color?: string;
  textHighlight?: string;
  align?: string;
  lineHeight?: string;
  paragraphSpacingBefore?: string;
  paragraphSpacingAfter?: string;
  boldPartial?: boolean;
  boldSentence?: boolean;
  selectedStyleMode?: string;
  toc?: boolean;
  tot?: boolean;
  tof?: boolean;
  isHidden?: boolean;
  isList?: boolean;
  styleLevel?: number;
  hasNumbering?: boolean;
  hasBullet?: boolean;
  boldNumbering?: boolean;
  hideNumbering?: boolean;
  hideCapco?: boolean;
  contNumber?: boolean;
  numberingStyle?: string;
  prefixValue?: string;
  bulletLevel?: string;
  isLevelbased?: boolean;
  indent?: string;
  isHangingIndent?: boolean;
  indentPosition?: string;
  nextLineStyleName?: string;
}

/** A custom style offered in the picker. */
export interface CustomStyleOption {
  styleName: string;
  styles?: Record<string, unknown>;
  description?: string;
}

const RESERVED_STYLE_NONE = 'Normal';

const FONT_PT_SIZES = [
  6, 6.5, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 30, 36, 48, 60, 72, 90,
];

const FONT_TYPE_NAMES = [
  'Aclonica',
  'Acme',
  'Alegreya',
  'Arial',
  'Arial Black',
  'Georgia',
  'Tahoma',
  'Times New Roman',
  'Times',
  'Verdana',
  'Courier New',
];

const LINE_SPACINGS = ['Single', '1.15', '1.5', 'Double'];

const LEVEL_VALUES = [
  'None',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
];

const NUMBERING_STYLES = [
  { label: '1.', value: 'decimal' },
  { label: '1)', value: 'decimal-parenthesis' },
  { label: '(1)', value: 'decimal-bracket' },
  { label: 'A.', value: 'upper-alpha-period' },
  { label: 'A)', value: 'upper-alpha-parenthesis' },
  { label: '(A)', value: 'upper-alpha-bracket' },
  { label: 'a)', value: 'lower-alpha-parenthesis' },
  { label: '(a)', value: 'lower-alpha-bracket' },
  { label: 'a.', value: 'lower-alpha' },
  { label: 'i.', value: 'lower-roman' },
];

const BULLET_POINTS = [
  { key: '25CF', symbol: '● ', color: '#000000' },
  { key: '25CB', symbol: '○ ', color: '#000000' },
  { key: '2B9A', symbol: '⮚ ', color: '#000000' },
  { key: '2713', symbol: '✓ ', color: '#000000' },
  { key: '272A', symbol: '✪ ', color: '#0000FF' },
  { key: '272A272A', symbol: '✪✪ ', color: '#0000FF' },
];

const SAMPLE_TEXT = `Sample Text Sample Text Sample Text Sample Text Sample Text Sample Text Sample Text Sample.
Sample Text Sample Text Sample Text Sample Text Sample Text`;

type StyleMode = 'none' | 'toc' | 'tot' | 'tof';
type FormattingChoice = 'none' | 'numbering' | 'bullet';
type NextLineChoice = 'continue' | 'none' | 'other';

/**
 * Custom-style editor prompt — a layout-faithful Angular port of the legacy
 * React `CustomStyleEditor`: name/description fields, a live preview pane, and
 * collapsible Font / Paragraph / Hierarchy / Style Settings accordion sections
 * inside a bordered, scrollable attributes area. Resolves
 * {@link StyleEditorPromptResult} or `undefined` on cancel.
 */
@Component({
  selector: 'licit-style-editor-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    NgStyle,
  ],
  template: `
    <h2 mat-dialog-title>
      {{ data.mode === 'edit' ? 'Edit Style' : 'Create Style' }}
    </h2>
    <mat-dialog-content class="licit-style">
      <div class="licit-style__layout">
        <div class="licit-style__main">
      @if (data.mode === 'edit' && customStyles().length) {
        <p class="licit-style__label">Styles:</p>
        <select
          class="licit-style__input"
          aria-label="Select a style to edit"
          (change)="onSelectCustomStyle($event)"
        >
          <option value="" disabled selected>-- select a style --</option>
          @for (style of customStyles(); track style.styleName) {
            <option [value]="style.styleName">{{ style.styleName }}</option>
          }
        </select>
      }
      <p class="licit-style__label">
        Style Name:
        @if (nameExists()) {
          <span class="licit-prompt__error">Style name already exists</span>
        }
      </p>
      <input
        id="licit-style-name"
        class="licit-style__input"
        data-cy="cyStyleName"
        type="text"
        required
        [(ngModel)]="styleName"
      />
      <p class="licit-style__label">Description:</p>
      <input
        id="licit-style-desc"
        class="licit-style__input"
        type="text"
        [(ngModel)]="description"
      />
      <p class="licit-style__label">Preview:</p>
      <div class="licit-style__preview">
        <div class="licit-style__preview-page">
          <div class="licit-style__preview-para">
            Paragraph Paragraph Paragraph Paragraph Paragraph Paragraph
            Paragraph Paragraph Paragraph Paragraph
          </div>
          @if (attrs.super) {
          <sup class="licit-style__preview-sample" [ngStyle]="previewStyles">
            @if (previewPrefix; as prefix) {
              <strong [style.color]="prefix.color">{{ prefix.text }}</strong>
            }
            @if (previewLead; as lead) {
              <strong>{{ lead }}</strong>
            }
            {{ previewRest }}
          </sup>
        } @else {
          <div class="licit-style__preview-sample" [ngStyle]="previewStyles">
            @if (previewPrefix; as prefix) {
              <strong [style.color]="prefix.color">{{ prefix.text }}</strong>
            }
            @if (previewLead; as lead) {
              <strong>{{ lead }}</strong>
            }
            {{ previewRest }}
          </div>
        }
          <div class="licit-style__preview-para">
            Paragraph Paragraph Paragraph Paragraph Paragraph Paragraph
            Paragraph Paragraph Paragraph Paragraph Paragraph Paragraph
            Paragraph Paragraph Paragraph Paragraph
          </div>
        </div>
      </div>
        </div>
        <div class="licit-style__side">
          <p class="licit-style__label">Style Attributes:</p>
          <div class="licit-style__attrs">
        <div class="licit-style__section">
          <button
            type="button"
            class="licit-style__acc"
            (click)="toggleSection('font')"
          >
            <mat-icon>text_format</mat-icon>
            <span>Font</span>
            <mat-icon class="licit-style__chevron">{{
              sectionOpen('font') ? 'expand_less' : 'expand_more'
            }}</mat-icon>
          </button>
          <div class="licit-style__panel" [hidden]="!sectionOpen('font')">
            <div class="licit-style__row">
              <select
                id="licit-style-font"
                class="licit-style__input licit-style__grow"
                data-cy="cyStyleFont"
                [(ngModel)]="attrs.fontName"
              >
                @for (font of fontTypeNames; track font) {
                  <option [value]="font">{{ font }}</option>
                }
              </select>
              <select
                id="licit-style-size"
                class="licit-style__input licit-style__narrow"
                data-cy="cyStyleFontSize"
                [(ngModel)]="attrs.fontSize"
              >
                @for (size of fontPtSizes; track size) {
                  <option [value]="size">{{ size }}</option>
                }
              </select>
            </div>
            <div class="licit-style__marks">
              <button
                type="button"
                class="licit-style__mark"
                [class.active]="attrs.strong"
                title="Bold"
                (click)="attrs.strong = !attrs.strong"
              >
                <mat-icon data-cy="cyStyleBold">format_bold</mat-icon>
              </button>
              <button
                type="button"
                class="licit-style__mark"
                [class.active]="attrs.em"
                title="Italic"
                (click)="attrs.em = !attrs.em"
              >
                <mat-icon>format_italic</mat-icon>
              </button>
              <button
                type="button"
                class="licit-style__mark"
                [class.active]="attrs.underline"
                title="Underline"
                (click)="attrs.underline = !attrs.underline"
              >
                <mat-icon>format_underline</mat-icon>
              </button>
              <button
                type="button"
                class="licit-style__mark"
                title="Text color"
                (click)="colorInput.click()"
              >
                <mat-icon [style.color]="attrs.color || 'var(--mat-sys-on-surface-variant)'"
                  >format_color_text</mat-icon
                >
                <input
                  #colorInput
                  type="color"
                  class="licit-style__hidden-color"
                  [value]="toHex(attrs.color)"
                  (change)="attrs.color = colorInput.value"
                />
              </button>
              <button
                type="button"
                class="licit-style__mark"
                title="Highlight color"
                (click)="highlightInput.click()"
              >
                <mat-icon [style.color]="attrs.textHighlight || 'var(--mat-sys-on-surface-variant)'"
                  >border_color</mat-icon
                >
                <input
                  #highlightInput
                  type="color"
                  class="licit-style__hidden-color"
                  [value]="toHex(attrs.textHighlight)"
                  (change)="attrs.textHighlight = highlightInput.value"
                />
              </button>
            </div>
            <div class="licit-style__row licit-style__center">
              <label>
                <input type="checkbox" [(ngModel)]="attrs.boldPartial" />
                Bold the
              </label>
              <label>
                <input
                  type="radio"
                  name="licit-boldscope"
                  [disabled]="!attrs.boldPartial"
                  [checked]="attrs.boldSentence"
                  (change)="attrs.boldSentence = true"
                />
                First Sentence
              </label>
              <label>
                <input
                  type="radio"
                  name="licit-boldscope"
                  [disabled]="!attrs.boldPartial"
                  [checked]="!attrs.boldSentence"
                  (change)="attrs.boldSentence = false"
                />
                First Word
              </label>
            </div>
            <div class="licit-style__row licit-style__spread">
              @for (
                mode of ['none', 'toc', 'tot', 'tof'];
                track mode;
                let i = $index
              ) {
                <label>
                  <input
                    type="radio"
                    name="licit-stylemode"
                    [checked]="styleMode === mode"
                    (change)="onStyleModeChange(mode)"
                  />
                  {{ ['None', 'TOC', 'Table', 'Figure'][i] }}
                </label>
              }
            </div>
          </div>
        </div>

        <div class="licit-style__section">
          <button
            type="button"
            class="licit-style__acc"
            (click)="toggleSection('paragraph')"
          >
            <mat-icon>format_textdirection_l_to_r</mat-icon>
            <span>Paragraph</span>
            <mat-icon class="licit-style__chevron">{{
              sectionOpen('paragraph') ? 'expand_less' : 'expand_more'
            }}</mat-icon>
          </button>
          <div class="licit-style__panel" [hidden]="!sectionOpen('paragraph')">
            <div class="licit-style__marks">
              @for (
                align of ['left', 'center', 'right', 'justify'];
                track align
              ) {
                <button
                  type="button"
                  class="licit-style__mark"
                  [class.active]="attrs.align === align"
                  [title]="'Align ' + align"
                  (click)="attrs.align = align"
                >
                  <mat-icon>{{ 'format_align_' + align }}</mat-icon>
                </button>
              }
            </div>
            <p class="licit-style__label">Line Spacing:</p>
            <select
              id="licit-style-line"
              class="licit-style__input"
              [(ngModel)]="attrs.lineHeight"
            >
              @for (spacing of lineSpacings; track spacing) {
                <option [value]="spacing">{{ spacing }}</option>
              }
            </select>
            <p class="licit-style__label">Paragraph Spacing:</p>
            <div class="licit-style__row licit-style__center">
              <span>Before:</span>
              <input
                id="licit-style-before"
                class="licit-style__input licit-style__narrow"
                data-cy="cyStyleBeforeSpace"
                type="text"
                [(ngModel)]="attrs.paragraphSpacingBefore"
              />
              <span>pts</span>
              <span class="licit-style__gap">After:</span>
              <input
                id="licit-style-after"
                class="licit-style__input licit-style__narrow"
                data-cy="cyStyleAfterSpace"
                type="text"
                [(ngModel)]="attrs.paragraphSpacingAfter"
              />
              <span>pts</span>
            </div>
          </div>
        </div>

        <div class="licit-style__section">
          <button
            type="button"
            class="licit-style__acc"
            [disabled]="isNormal"
            (click)="toggleSection('hierarchy')"
          >
            <mat-icon>account_tree</mat-icon>
            <span>Hierarchy</span>
            <mat-icon class="licit-style__chevron">{{
              sectionOpen('hierarchy') ? 'expand_less' : 'expand_more'
            }}</mat-icon>
          </button>
          <div class="licit-style__panel" [hidden]="!sectionOpen('hierarchy')">
            <div class="licit-style__col">
              <label>
                <input
                  type="radio"
                  name="licit-hierarchy"
                  [checked]="userDefinedSelected"
                  [disabled]="isNormal"
                  (change)="onHierarchyKindChange('userDefined')"
                />
                User-defined Numbering/Bullets
              </label>
              <label>
                <input
                  type="radio"
                  name="licit-hierarchy"
                  [checked]="listStyleSelected"
                  [disabled]="isNormal || attrs.tot || attrs.tof"
                  (change)="onHierarchyKindChange('listStyle')"
                />
                List-style (Auto Numbering)
              </label>
            </div>
            <div class="licit-style__row licit-style__center licit-style__indent">
              <span>Level:</span>
              <select
                id="licit-style-level"
                class="licit-style__input licit-style__narrow"
                data-cy="cyStyleLevel"
                [disabled]="attrs.isList || isNormal || attrs.tot || attrs.tof"
                (change)="onLevelChange($event)"
                [value]="levelValue"
              >
                @for (level of levelValues; track level) {
                  <option [value]="level">{{ level }}</option>
                }
              </select>
            </div>
            <fieldset class="licit-style__fieldset">
              <legend>Formatting</legend>
              <label>
                <input
                  type="radio"
                  name="licit-formatting"
                  [checked]="!attrs.hasNumbering && !attrs.hasBullet"
                  [disabled]="attrs.isList || isNormal || attrs.tot || attrs.tof"
                  (change)="onFormattingChange('none')"
                />
                None
              </label>
              <label>
                <input
                  type="radio"
                  name="licit-formatting"
                  [checked]="attrs.hasNumbering"
                  [disabled]="numberingRadioDisabled"
                  (change)="onFormattingChange('numbering')"
                />
                Numbering
              </label>
              <div class="licit-style__sub">
                <label>
                  <input
                    type="checkbox"
                    [disabled]="numberingOptionsDisabled"
                    [(ngModel)]="attrs.hideNumbering"
                  />
                  Hide Numbering
                </label>
                <label>
                  <input
                    type="checkbox"
                    [disabled]="numberingOptionsDisabled"
                    [(ngModel)]="attrs.boldNumbering"
                  />
                  Bold
                </label>
                <span>
                  Format:
                  <select
                    class="licit-style__input"
                    [disabled]="numberingOptionsDisabled"
                    [(ngModel)]="attrs.numberingStyle"
                  >
                    @for (fmt of numberingStyles; track fmt.value) {
                      <option [value]="fmt.value">{{ fmt.label }}</option>
                    }
                  </select>
                </span>
                <span>
                  Prefix:
                  <input
                    class="licit-style__input licit-style__narrow"
                    type="text"
                    [disabled]="numberingOptionsDisabled"
                    [(ngModel)]="attrs.prefixValue"
                  />
                </span>
              </div>
              <label>
                <input
                  type="radio"
                  name="licit-formatting"
                  [checked]="attrs.hasBullet"
                  [disabled]="bulletRadioDisabled"
                  (change)="onFormattingChange('bullet')"
                />
                Bullet
                <select
                  class="licit-style__input licit-style__narrow"
                  [disabled]="bulletOptionsDisabled"
                  [(ngModel)]="attrs.bulletLevel"
                >
                  @for (bullet of bulletPoints; track bullet.key) {
                    <option [value]="bullet.key">{{ bullet.symbol }}</option>
                  }
                </select>
              </label>
            </fieldset>
            <fieldset class="licit-style__fieldset">
              <legend>Figure / Table Numbering</legend>
              <label>
                <input
                  type="checkbox"
                  data-cy="cyStyleContNumb"
                  [disabled]="contNumberDisabled"
                  [(ngModel)]="attrs.contNumber"
                />
                Continue Numbering
              </label>
            </fieldset>
            <p class="licit-style__label">Indenting:</p>
            <div class="licit-style__row licit-style__center">
              <label>
                <input
                  type="radio"
                  name="licit-indenting"
                  [disabled]="attrs.isList || isNormal"
                  [checked]="attrs.isLevelbased"
                  (change)="attrs.isLevelbased = true"
                />
                Level-based
              </label>
              <label>
                <input
                  type="radio"
                  name="licit-indenting"
                  [disabled]="attrs.isList || isNormal"
                  [checked]="!attrs.isLevelbased"
                  (change)="attrs.isLevelbased = false"
                />
                Specified
              </label>
              <select
                id="licit-style-indent"
                class="licit-style__input licit-style__narrow"
                data-cy="cyStyleIndent"
                [disabled]="attrs.isList || isNormal"
                [(ngModel)]="attrs.indent"
              >
                @for (level of levelValues; track level) {
                  <option [value]="level">{{ level }}</option>
                }
              </select>
            </div>
            <div class="licit-style__row licit-style__center">
              <label>
                <input
                  id="licit-hanging-indent"
                  type="checkbox"
                  [checked]="attrs.isHangingIndent"
                  (change)="onHangingIndentChange($event)"
                />
                Hanging Indent
              </label>
              <span class="licit-style__gap">
                Indent position:
                <input
                  class="licit-style__input licit-style__narrow"
                  type="text"
                  [disabled]="!attrs.isHangingIndent"
                  [(ngModel)]="attrs.indentPosition"
                />
                inches
              </span>
            </div>
          </div>
        </div>

        <div class="licit-style__section">
          <button
            type="button"
            class="licit-style__acc"
            (click)="toggleSection('settings')"
          >
            <span>Style Settings</span>
            <mat-icon class="licit-style__chevron">{{
              sectionOpen('settings') ? 'expand_less' : 'expand_more'
            }}</mat-icon>
          </button>
          <div class="licit-style__panel" [hidden]="!sectionOpen('settings')">
            <p class="licit-style__label">Select style for next line:</p>
            <div class="licit-style__row licit-style__center">
              <label>
                <input
                  type="radio"
                  name="licit-nextline"
                  [disabled]="attrs.tot || attrs.tof"
                  [checked]="continueThisStyleSelected"
                  (change)="onNextLineStyle('continue')"
                />
                Continue this style
              </label>
              <label>
                <input
                  type="radio"
                  name="licit-nextline"
                  [checked]="nextLineNoneSelected"
                  (change)="onNextLineStyle('none')"
                />
                None
              </label>
              <label>
                <input
                  type="radio"
                  name="licit-nextline"
                  [disabled]="attrs.tot || attrs.tof"
                  [checked]="otherStyleSelected"
                  (change)="onNextLineStyle('other')"
                />
                Select style
              </label>
              @if (otherStyleSelected) {
                <select
                  class="licit-style__input"
                  [(ngModel)]="attrs.nextLineStyleName"
                >
                  @for (style of customStyles(); track style.styleName) {
                    <option [value]="style.styleName">
                      {{ style.styleName }}
                    </option>
                  }
                </select>
              }
            </div>
          </div>
        </div>
          </div>
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button data-cy="cyStyleCancel" type="button" (click)="cancel()">Cancel</button>
      <button
        mat-flat-button
        data-cy="cyStyleSave"
        type="button"
        [disabled]="!styleName.trim() || nameExists()"
        (click)="apply()"
      >
        Save
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    PROMPT_DIALOG_STYLES,
    `
      :host {
        max-width: 760px;
      }
      mat-dialog-content.licit-style {
        max-height: 75vh;
      }
      .licit-style__layout {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        align-items: flex-start;
      }
      .licit-style__main {
        flex: 1 1 280px;
        min-width: 0;
        max-height: 68vh;
        overflow-y: auto;
      }
      .licit-style__side {
        flex: 1 1 320px;
        min-width: 0;
        max-height: 68vh;
        display: flex;
        flex-direction: column;
      }
      .licit-style__label {
        font-weight: 600;
        margin: 10px 0 4px;
      }
      .licit-style__input {
        font: inherit;
        padding: 4px 6px;
        border: 1px solid var(--mat-sys-outline);
        border-radius: 3px;
        background: var(--mat-sys-surface);
        color: var(--mat-sys-on-surface);
        box-sizing: border-box;
      }
      input.licit-style__input,
      select.licit-style__input {
        width: 100%;
      }
      .licit-style__grow {
        flex: 1;
      }
      .licit-style__preview {
        background: var(--mat-sys-surface);
        border: 1px solid var(--mat-sys-outline);
        height: 215px;
        overflow: auto;
        padding: 8px;
      }
      .licit-style__preview-page {
        background: var(
          --ltt-content-body-background-color,
          var(--mat-sys-on-surface)
        );
        box-shadow:
          0 3px 6px color-mix(in srgb, var(--mat-sys-scrim) 16%, transparent),
          0 3px 6px color-mix(in srgb, var(--mat-sys-scrim) 23%, transparent);
        box-sizing: border-box;
        color: var(--ltt-content-font-color, var(--mat-sys-neutral10));
        margin: 0 auto;
        padding: 8px;
      }
      .licit-style__preview-para {
        color: color-mix(
          in srgb,
          var(--ltt-content-font-color, var(--mat-sys-neutral10)) 35%,
          transparent
        );
        font-size: 11px;
      }
      .licit-style__preview-sample {
        margin: 2px 0;
        white-space: pre-wrap;
      }
      .licit-style__attrs {
        align-content: flex-start;
        border: 1px solid var(--mat-sys-outline);
        display: flex;
        flex: 1;
        flex-wrap: wrap;
        min-height: 329px;
        overflow: hidden auto;
      }
      .licit-style__section {
        border: 1px solid var(--mat-sys-outline-variant);
        flex: 1 1 300px;
        min-width: 0;
      }
      .licit-style__acc {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
        padding: 8px;
        border: 0;
        background: var(--mat-sys-surface-container);
        color: var(--mat-sys-on-surface);
        font: inherit;
        font-weight: 600;
        text-align: left;
        cursor: pointer;
      }
      .licit-style__acc:hover:not(:disabled) {
        background: var(--mat-sys-surface-container-high);
      }
      .licit-style__acc:disabled {
        color: var(--mat-sys-outline);
        cursor: default;
      }
      .licit-style__acc mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
      .licit-style__chevron {
        margin-left: auto;
      }
      .licit-style__panel {
        padding: 8px;
      }
      .licit-style__row {
        display: flex;
        gap: 10px;
        margin-bottom: 8px;
      }
      .licit-style__row label,
      .licit-style__sub label,
      .licit-style__col label {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-weight: 400;
      }
      .licit-style__center {
        align-items: center;
      }
      .licit-style__spread {
        justify-content: space-between;
        align-items: center;
      }
      .licit-style__col {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin-bottom: 8px;
      }
      .licit-style__indent {
        padding-left: 22px;
      }
      .licit-style__gap {
        margin-left: 24px;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .licit-style__marks {
        display: flex;
        gap: 4px;
        margin: 4px 0 10px;
      }
      .licit-style__mark {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        padding: 0;
        border: 1px solid transparent;
        border-radius: 3px;
        background: transparent;
        color: var(--mat-sys-on-surface-variant);
        cursor: pointer;
      }
      .licit-style__mark:hover {
        background: var(--mat-sys-surface-container-high);
      }
      .licit-style__mark.active {
        background: var(--mat-sys-surface-container-highest);
        border-color: var(--mat-sys-outline);
      }
      .licit-style__mark mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        line-height: 18px;
      }
      .licit-style__hidden-color {
        position: absolute;
        inset: 0;
        opacity: 0;
        pointer-events: none;
      }
      .licit-style__sub {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        margin: 4px 0 8px 20px;
      }
      .licit-style__sub select,
      .licit-style__sub input {
        width: auto;
      }
      .licit-style__fieldset {
        border: 1px solid var(--mat-sys-outline);
        border-radius: 3px;
        margin: 0 0 10px;
        padding: 4px 8px 8px;
      }
      .licit-style__fieldset legend {
        font-size: 12px;
        font-weight: 600;
        padding: 0 4px;
      }
      input.licit-style__narrow,
      select.licit-style__narrow {
        width: 72px;
      }
    `,
  ],
})
export class LicitStyleEditorPromptComponent {
  private readonly dialogRef = inject<
    MatDialogRef<LicitStyleEditorPromptComponent, StyleEditorPromptResult>
  >(MatDialogRef, { optional: true });
  private readonly cdr = inject(ChangeDetectorRef);

  /** Request supplied via {@link MAT_DIALOG_DATA} when opened as a dialog. */
  private readonly dialogData = inject<StyleEditorPromptRequest>(
    MAT_DIALOG_DATA,
    { optional: true }
  );

  /** Request supplied as an input when embedded in a page (no dialog). */
  readonly request = input<StyleEditorPromptRequest>();

  /** Style names omitted from the "Styles:" picker. */
  readonly excludeStyleNames = input<readonly string[]>([]);

  /**
   * Custom styles supplied by the host page for the "Styles:" picker. When
   * provided (including an empty array), it takes precedence over the
   * synchronous style list in the prompt request.
   */
  readonly styleOptions = input<readonly CustomStyleOption[]>();

  /** Emitted on save when embedded without a {@link MatDialogRef}. */
  readonly saved = output<StyleEditorPromptResult>();
  /** Emitted on cancel when embedded without a {@link MatDialogRef}. */
  readonly cancelled = output<void>();
  /** Emitted whenever a style is loaded into the form (init or picker). */
  readonly styleSelected = output<CustomStyleOption>();

  /** Effective prompt request: dialog data, or the inline input. */
  protected get data(): StyleEditorPromptRequest {
    return this.dialogData ?? this.request() ?? { mode: 'create' };
  }

  /** Bound style name field. */
  protected styleName = this.data.styleName ?? '';
  /** Bound description field. */
  protected description = '';
  /** Editable style attrs using the legacy licit `Style['styles']` keys. */
  protected attrs: StyleAttrs = {};
  /** Selected hierarchy radio (`userDefined` / `listStyle`). */
  protected selectedStyle: 'userDefined' | 'listStyle' = 'userDefined';
  /** Whether the "Select style" next-line radio is chosen. */
  protected otherStyleSelected = false;
  /** Whether the hierarchy radios leave formatting choices disabled. */
  protected isRadioDisabled = false;
  /** Custom styles available in the picker. */
  protected readonly customStyles = signal<CustomStyleOption[]>([]);

  protected readonly fontTypeNames = FONT_TYPE_NAMES;
  protected readonly fontPtSizes = FONT_PT_SIZES;
  protected readonly lineSpacings = LINE_SPACINGS;
  protected readonly levelValues = LEVEL_VALUES;
  protected readonly numberingStyles = NUMBERING_STYLES;
  protected readonly bulletPoints = BULLET_POINTS;

  private readonly openSections = new Set<string>([
    'font',
    'paragraph',
    'hierarchy',
    'settings',
  ]);

  constructor() {
    if (this.dialogData) {
      this.initFromRequest(this.dialogData);
    } else {
      effect(() => this.initFromRequest(this.request() ?? { mode: 'create' }));
    }
    effect(() => {
      const options = this.styleOptions();
      if (options !== undefined) {
        this.applyStyleOptions(options);
      }
    });
  }

  /** (Re)initialize the form from a request (dialog data or inline input). */
  private initFromRequest(data: StyleEditorPromptRequest): void {
    this.styleName = data.styleName ?? '';
    this.description = '';
    this.attrs = {};
    this.selectedStyle = 'userDefined';
    this.otherStyleSelected = false;
    this.isRadioDisabled = false;
    const style = data.style;
    if (this.isRecord(style)) {
      const inner = style['styles'];
      if (this.isRecord(inner)) {
        this.attrs = { ...inner };
      }
      const name = style['styleName'];
      if (typeof name === 'string' && name) {
        this.styleName = name;
      }
      const description = style['description'];
      if (typeof description === 'string') {
        this.description = description;
      }
    }
    const styles = data.styles;
    if (this.isRecord(styles) && !Array.isArray(styles)) {
      // Backwards-compatible embedded form: `styles` may carry the edited
      // style attrs directly. Dialog requests use `styles` for the full
      // custom-style list instead.
      this.attrs = { ...this.attrs, ...(styles as StyleAttrs) };
    }
    this.normalizeAttrs();
    this.applyDefaults();
    this.otherStyleSelected =
      this.attrs.nextLineStyleName !== undefined &&
      this.attrs.nextLineStyleName !== RESERVED_STYLE_NONE &&
      this.attrs.nextLineStyleName !== this.styleName;
    if (this.attrs.hasNumbering || this.attrs.isList) {
      this.selectedStyle = this.attrs.isList ? 'listStyle' : 'userDefined';
    }
    this.loadCustomStyles();
    this.styleSelected.emit({
      styleName: this.styleName,
      styles: { ...this.attrs },
      description: this.description,
    });
    this.cdr.markForCheck();
  }

  /** Whether the style name is the reserved "Normal" style. */
  protected get isNormal(): boolean {
    return this.styleName === RESERVED_STYLE_NONE;
  }

  /** The currently effective style-mode radio value. */
  protected get styleMode(): StyleMode {
    if (this.attrs.toc) {
      return 'toc';
    }
    if (this.attrs.tot) {
      return 'tot';
    }
    if (this.attrs.tof) {
      return 'tof';
    }
    return 'none';
  }

  /** Legacy `checkCondition`: true when a formatting feature can't apply. */
  private checkCondition(mainCondition: boolean | undefined): boolean {
    const level = this.attrs.styleLevel;
    return (
      !mainCondition ||
      level === 0 ||
      level === undefined ||
      (level === 1 && this.attrs.isList === true)
    );
  }

  /** Whether the numbering sub-options (hide/bold/format/prefix) are off. */
  protected get numberingOptionsDisabled(): boolean {
    return (
      this.checkCondition(this.attrs.hasNumbering) ||
      this.isNormal ||
      this.attrs.tot === true ||
      this.attrs.tof === true
    );
  }

  /** Whether the "Numbering" formatting radio is disabled. */
  protected get numberingRadioDisabled(): boolean {
    const level = this.attrs.styleLevel;
    return (
      level === undefined ||
      this.isRadioDisabled ||
      level === 0 ||
      (level === 1 && this.attrs.isList === true) ||
      this.isNormal
    );
  }

  /** Whether the "Bullet" formatting radio is disabled. */
  protected get bulletRadioDisabled(): boolean {
    return (
      this.isRadioDisabled ||
      this.attrs.isList === true ||
      this.isNormal ||
      this.attrs.tot === true ||
      this.attrs.tof === true
    );
  }

  /** Whether the bullet character select is disabled. */
  protected get bulletOptionsDisabled(): boolean {
    return this.checkCondition(this.attrs.hasBullet) || this.isNormal;
  }

  /** Whether "Continue Numbering" is disabled (needs Table/Figure mode). */
  protected get contNumberDisabled(): boolean {
    return this.isNormal || !(this.attrs.tot || this.attrs.tof);
  }

  /** Whether the "User-defined Numbering/Bullets" radio is checked. */
  protected get userDefinedSelected(): boolean {
    if (this.attrs.hasNumbering || this.attrs.isList) {
      return !this.attrs.isList;
    }
    return this.selectedStyle === 'userDefined';
  }

  /** Whether the "List-style (Auto Numbering)" radio is checked. */
  protected get listStyleSelected(): boolean {
    if (this.attrs.hasNumbering || this.attrs.isList) {
      return this.attrs.isList === true;
    }
    return this.selectedStyle === 'listStyle';
  }

  /** Whether the "Continue this style" next-line radio is checked. */
  protected get continueThisStyleSelected(): boolean {
    return (
      !(this.attrs.tot || this.attrs.tof) &&
      this.attrs.nextLineStyleName?.toLowerCase() ===
        this.styleName.toLowerCase() &&
      !this.otherStyleSelected
    );
  }

  /** Whether the "None" next-line radio is checked. */
  protected get nextLineNoneSelected(): boolean {
    return (
      this.attrs.tot === true ||
      this.attrs.tof === true ||
      this.attrs.nextLineStyleName?.toLowerCase() ===
        RESERVED_STYLE_NONE.toLowerCase()
    );
  }

  /** The Level select's display value (`'None'` when `styleLevel` is 0). */
  protected get levelValue(): string {
    const level = this.attrs.styleLevel;
    return level === undefined || level === 0 ? 'None' : `${level}`;
  }

  /** Whether a custom style already uses the entered name (create mode). */
  protected nameExists(): boolean {
    if (this.data.mode === 'edit') {
      return false;
    }
    return this.customStyles().some(
      (style) =>
        style.styleName.toLowerCase() === this.styleName.trim().toLowerCase()
    );
  }

  /** Whether the given accordion section is expanded. */
  protected sectionOpen(section: string): boolean {
    return this.openSections.has(section);
  }

  /** Toggle an accordion section's expanded state. */
  protected toggleSection(section: string): void {
    if (this.openSections.has(section)) {
      this.openSections.delete(section);
    } else {
      this.openSections.add(section);
    }
  }

  /** Apply host-supplied styles to the pickers, honoring exclusions. */
  private applyStyleOptions(options: readonly CustomStyleOption[]): void {
    const excluded = new Set(this.excludeStyleNames());
    this.customStyles.set(
      options.filter((option) => !excluded.has(option.styleName)),
    );
    this.syncNextLineStyleSelection();
  }

  /** Normalize licit `Style`-shaped values for the picker list. */
  private normalizeStyleOptions(
    styles: readonly unknown[]
  ): CustomStyleOption[] {
    return styles.filter(this.isRecord).map((style) => ({
      styleName:
        typeof style['styleName'] === 'string' ? style['styleName'] : '',
      styles: this.isRecord(style['styles']) ? style['styles'] : undefined,
      description:
        typeof style['description'] === 'string'
          ? style['description']
          : undefined,
    }));
  }

  /** Align the next-line picker value with the normalized style list. */
  private syncNextLineStyleSelection(): void {
    const next = this.attrs.nextLineStyleName;
    if (next !== undefined) {
      const match = this.customStyles().find(
        (style) => style.styleName.toLowerCase() === `${next}`.toLowerCase()
      );
      if (match) {
        this.attrs = { ...this.attrs, nextLineStyleName: match.styleName };
      }
      this.otherStyleSelected =
        this.attrs.nextLineStyleName !== RESERVED_STYLE_NONE &&
        this.attrs.nextLineStyleName !== this.styleName;
    }
  }

  /** Load the synchronous custom-style list supplied with the request. */
  private loadCustomStyles(): void {
    if (this.styleOptions() !== undefined) {
      return;
    }
    const styles = this.data.styles;
    if (Array.isArray(styles)) {
      this.applyStyleOptions(this.normalizeStyleOptions(styles));
    }
  }

  /** Load a style chosen from the "Styles:" picker into the form. */
  protected onSelectCustomStyle(event: Event): void {
    const select = event.target;
    if (!(select instanceof HTMLSelectElement)) {
      return;
    }
    const style = this.customStyles().find(
      (option) => option.styleName === select.value
    );
    if (!style) {
      return;
    }
    if (style.styles) {
      this.attrs = { ...(style.styles as StyleAttrs) };
    }
    this.styleName = style.styleName;
    if (style.description !== undefined) {
      this.description = style.description;
    }
    this.styleSelected.emit(style);
  }

  /** Apply the legacy `handleList` side-effects for the hierarchy radios. */
  protected onHierarchyKindChange(kind: 'userDefined' | 'listStyle'): void {
    this.selectedStyle = kind;
    const isList = kind === 'listStyle';
    this.attrs = {
      ...this.attrs,
      isList,
      styleLevel: 1,
      contNumber: isList ? false : this.attrs.contNumber,
    };
    this.isRadioDisabled = false;
  }

  /** Apply the legacy `onLevelChange` side-effects for the Level select. */
  protected onLevelChange(event: Event): void {
    const select = event.target;
    if (!(select instanceof HTMLSelectElement)) {
      return;
    }
    const isNone = select.value === 'None';
    const level = isNone ? 0 : Number(select.value);
    this.attrs = {
      ...this.attrs,
      styleLevel: level,
      contNumber:
        isNone || level !== 2 ? false : this.attrs.contNumber,
      hasNumbering: isNone ? false : this.attrs.hasNumbering,
      hasBullet: isNone ? false : this.attrs.hasBullet,
    };
  }

  /** Apply the legacy formatting-radio side-effects. */
  protected onFormattingChange(choice: FormattingChoice): void {
    if (choice === 'none') {
      this.attrs = {
        ...this.attrs,
        hasNumbering: false,
        boldNumbering: false,
        contNumber: false,
        hasBullet: false,
        hideNumbering: false,
      };
      return;
    }
    if (choice === 'numbering') {
      this.attrs = {
        ...this.attrs,
        hasNumbering: true,
        hasBullet: false,
        numberingStyle: this.attrs.numberingStyle || 'decimal',
        contNumber:
          this.attrs.styleLevel === 2 ? this.attrs.contNumber : false,
        nextLineStyleName: this.styleName,
      };
      this.otherStyleSelected = false;
      return;
    }
    this.attrs = {
      ...this.attrs,
      hasBullet: true,
      bulletLevel: this.attrs.bulletLevel || '25CF',
      hasNumbering: false,
      nextLineStyleName: this.styleName,
      boldNumbering: false,
      contNumber: false,
      hideNumbering: false,
    };
    this.otherStyleSelected = false;
  }

  /** Apply the legacy TOC/Table/Figure/None style-mode side-effects. */
  protected onStyleModeChange(mode: string): void {
    const updates: StyleAttrs = {
      selectedStyleMode: mode,
      toc: mode === 'toc',
      tot: mode === 'tot',
      tof: mode === 'tof',
      contNumber: false,
      styleLevel: mode === 'tot' || mode === 'tof' ? 2 : 0,
      nextLineStyleName: RESERVED_STYLE_NONE,
    };
    if (mode === 'none' || mode === 'toc') {
      updates.hasNumbering = false;
    }
    if (mode === 'tot' || mode === 'tof') {
      updates.hasNumbering = true;
    }
    updates.prefixValue =
      mode === 'tot' ? 'TABLE ' : mode === 'tof' ? 'FIGURE ' : '';
    this.attrs = { ...this.attrs, ...updates };
    this.otherStyleSelected = false;
  }

  /** Apply the legacy next-line-style radio side-effects. */
  protected onNextLineStyle(choice: NextLineChoice): void {
    if (choice === 'continue') {
      if (this.attrs.tot || this.attrs.tof) {
        return;
      }
      this.otherStyleSelected = false;
      this.attrs = { ...this.attrs, nextLineStyleName: this.styleName };
      return;
    }
    if (choice === 'none') {
      this.otherStyleSelected = false;
      this.attrs = {
        ...this.attrs,
        nextLineStyleName: RESERVED_STYLE_NONE,
      };
      return;
    }
    this.otherStyleSelected = true;
    const first = this.customStyles()[0];
    if (first) {
      this.attrs = { ...this.attrs, nextLineStyleName: first.styleName };
    }
  }

  /** Clear the hanging-indent position when the checkbox is unchecked. */
  protected onHangingIndentChange(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    this.attrs = {
      ...this.attrs,
      isHangingIndent: input.checked,
      indentPosition: input.checked ? this.attrs.indentPosition : '',
    };
  }

  /** Normalize a CSS color to `#rrggbb` for the native color inputs. */
  protected toHex(color: string | undefined): string {
    if (!color) {
      return '#000000';
    }
    if (color.startsWith('#')) {
      return color;
    }
    const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color);
    if (!match) {
      return '#000000';
    }
    const toHexPart = (part: string): string =>
      Number(part).toString(16).padStart(2, '0');
    return `#${toHexPart(match[1])}${toHexPart(match[2])}${toHexPart(match[3])}`;
  }

  /** Inline styles for the preview sample text (legacy `buildStyle`). */
  protected get previewStyles(): Record<string, string> {
    const style: Record<string, string> = {};
    const attrs = this.attrs;
    if (attrs.fontName) {
      style['font-family'] = attrs.fontName;
    }
    if (attrs.fontSize) {
      style['font-size'] = `${attrs.fontSize}px`;
    }
    if (attrs.strong) {
      style['font-weight'] = 'bold';
    }
    if (attrs.color) {
      style['color'] = attrs.color;
    }
    const decoration = [
      attrs.underline ? 'underline' : '',
      attrs.strike ? 'line-through' : '',
    ]
      .filter(Boolean)
      .join(' ');
    if (decoration) {
      style['text-decoration'] = decoration;
    }
    if (attrs.em) {
      style['font-style'] = 'italic';
    }
    if (attrs.textHighlight) {
      style['background-color'] = attrs.textHighlight;
    }
    if (attrs.align) {
      style['text-align'] = attrs.align;
    }
    if (attrs.lineHeight) {
      style['line-height'] = this.lineSpacingValue(attrs.lineHeight);
    }
    if (attrs.paragraphSpacingBefore) {
      style['margin-top'] = `${attrs.paragraphSpacingBefore}px`;
    }
    if (attrs.paragraphSpacingAfter) {
      style['margin-bottom'] = `${attrs.paragraphSpacingAfter}px`;
    }
    const indent = attrs.isLevelbased
      ? this.attrs.styleLevel
      : Number(attrs.indent);
    if (indent) {
      style['margin-left'] = `${Number(indent) * 2}px`;
    }
    if (attrs.boldPartial) {
      style['font-weight'] = 'normal';
    }
    return style;
  }

  /** Numbering/bullet prefix rendered before the preview sample text. */
  protected get previewPrefix():
    | { text: string; color?: string }
    | undefined {
    const attrs = this.attrs;
    const level = attrs.styleLevel ?? 0;
    if (level > 0 && attrs.hasBullet) {
      const bullet =
        this.bulletPoints.find((point) => point.key === attrs.bulletLevel) ??
        this.bulletPoints[0];
      return { text: bullet.symbol, color: bullet.color };
    }
    if (level > 0 && (attrs.hasNumbering || attrs.isList)) {
      return { text: this.numberingLevel(level) };
    }
    return undefined;
  }

  /** The bolded leading segment of the preview (Bold first sentence/word). */
  protected get previewLead(): string | undefined {
    if (!this.attrs.boldPartial) {
      return undefined;
    }
    if (this.attrs.boldSentence) {
      const [first] = SAMPLE_TEXT.split('.');
      return `${first}.`;
    }
    const [first] = SAMPLE_TEXT.split(' ');
    return first;
  }

  /** The non-bolded remainder of the preview sample text. */
  protected get previewRest(): string {
    const lead = this.previewLead;
    if (lead === undefined) {
      return SAMPLE_TEXT;
    }
    if (this.attrs.boldSentence) {
      return SAMPLE_TEXT.split('.').slice(1).join('.');
    }
    return ` ${SAMPLE_TEXT.split(' ').slice(1).join(' ')}`;
  }

  /** Build the preview numbering string (legacy `getNumberingLevel`). */
  private numberingLevel(level: number): string {
    const prefix = this.attrs.prefixValue ?? '';
    const style = this.attrs.numberingStyle ?? 'decimal';
    const buildLevel = (value: string, trailingDot = false): string =>
      `${prefix}${Array(level).fill(value).join('.')}${
        trailingDot && level === 1 ? '.' : ''
      } `;
    switch (style) {
      case 'decimal-period':
      case 'decimal':
        return buildLevel('1', true);
      case 'decimal-parenthesis':
        return buildLevel('1)');
      case 'decimal-bracket':
        return buildLevel('(1)');
      case 'upper-alpha-period':
        return buildLevel('A', true);
      case 'upper-alpha-parenthesis':
        return buildLevel('A)');
      case 'upper-alpha-bracket':
        return buildLevel('(A)');
      case 'lower-alpha-parenthesis':
        return buildLevel('a)');
      case 'lower-alpha-bracket':
        return buildLevel('(a)');
      default: {
        const counter =
          style === 'lower-alpha' ? 'a' : style === 'lower-roman' ? 'i' : '1';
        return `${prefix}${Array(level).fill(counter).join('.')}${
          level === 1 ? '.' : ''
        } `;
      }
    }
  }

  /** Map a line-spacing label to its CSS value (preview only). */
  private lineSpacingValue(lineSpacing: string): string {
    switch (lineSpacing) {
      case '1.15':
        return '1.15';
      case '1.5':
        return '1.5';
      case 'Double':
        return '2';
      default:
        return '1';
    }
  }

  /**
   * Snap stored attribute values to the canonical spelling of the option
   * lists via case-insensitive comparison, so selects always show a value.
   */
  private normalizeAttrs(): void {
    const attrs = this.attrs;
    attrs.fontName = this.snapToOption(attrs.fontName, FONT_TYPE_NAMES);
    attrs.fontSize = this.snapToOption(
      attrs.fontSize,
      FONT_PT_SIZES.map(String)
    );
    attrs.align = this.snapToOption(attrs.align, [
      'left',
      'center',
      'right',
      'justify',
    ]);
    attrs.lineHeight = this.snapToOption(attrs.lineHeight, LINE_SPACINGS);
    attrs.numberingStyle = this.snapToOption(
      attrs.numberingStyle,
      NUMBERING_STYLES.map((fmt) => fmt.value)
    );
    attrs.bulletLevel = this.snapToOption(
      attrs.bulletLevel,
      BULLET_POINTS.map((bullet) => bullet.key)
    );
    attrs.indent = this.snapToOption(attrs.indent, LEVEL_VALUES);
    const level: unknown = attrs.styleLevel;
    if (typeof level === 'string' && /^-?\d+$/.test(level.trim())) {
      attrs.styleLevel = Number(level);
    }
    const next = attrs.nextLineStyleName;
    if (
      typeof next === 'string' &&
      ['none', RESERVED_STYLE_NONE.toLowerCase()].includes(next.toLowerCase())
    ) {
      attrs.nextLineStyleName = RESERVED_STYLE_NONE;
    }
  }

  /**
   * Case-insensitively match `value` against `options`; returns the canonical
   * option, the trimmed input when unmatched, or `undefined` when empty.
   */
  private snapToOption(
    value: string | number | boolean | undefined,
    options: readonly string[]
  ): string | undefined {
    if (value === undefined || value === '') {
      return undefined;
    }
    const text = String(value).trim();
    return (
      options.find(
        (option) => option.toLowerCase() === text.toLowerCase()
      ) ?? text
    );
  }

  /** Seed legacy create-mode defaults for any missing attributes. */
  private applyDefaults(): void {
    const attrs = this.attrs;
    attrs.align ??= 'left';
    attrs.selectedStyleMode ??= 'none';
    attrs.fontName ??= 'Arial';
    attrs.fontSize ??= '11';
    attrs.lineHeight ??= '1.5';
    attrs.paragraphSpacingBefore ??= '0';
    attrs.paragraphSpacingAfter ??= '0';
    attrs.bulletLevel ??= '25CF';
    attrs.indent ??= 'None';
    attrs.indentPosition ??= '0';
    attrs.prefixValue ??= '';
    attrs.isLevelbased ??= true;
    attrs.isHangingIndent ??= false;
    attrs.hideNumbering ??= false;
    attrs.hasBullet ??= false;
    attrs.hideCapco ??= false;
    attrs.contNumber ??= false;
    attrs.numberingStyle ??= 'decimal';
    attrs.nextLineStyleName ??= RESERVED_STYLE_NONE;
    if (this.data.mode !== 'edit') {
      attrs.boldNumbering ??= true;
      attrs.boldSentence ??= true;
      attrs.toc ??= false;
      attrs.tof ??= false;
      attrs.tot ??= false;
      attrs.isHidden ??= false;
    }
  }

  /** Dismiss without a result. */
  protected cancel(): void {
    if (this.dialogRef) {
      this.dialogRef.close();
    } else {
      this.cancelled.emit();
    }
  }

  /** Resolve the edited style, dropping empty attributes. */
  protected apply(): void {
    const styles: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(this.attrs)) {
      if (value !== undefined && value !== '' && value !== false) {
        styles[key] = value;
      }
    }
    const result: StyleEditorPromptResult = {
      styleName: this.styleName.trim(),
      mode: this.data.mode ?? 'create',
      description: this.description,
      styles,
    };
    if (this.dialogRef) {
      this.dialogRef.close(result);
    } else {
      this.saved.emit(result);
    }
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
