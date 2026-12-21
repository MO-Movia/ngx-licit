/**
 * @license MIT
 * @copyright Copyright 2025 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ElementRef,
  AfterViewInit,
  OnDestroy,
  Component,
  HostListener,
  ChangeDetectionStrategy,
  NgZone,
  computed,
  input,
  output,
  effect,
  inject,
  untracked,
  viewChild,
} from '@angular/core';
import type { ComponentRef, OutputRefSubscription } from '@angular/core';

// Licit stuff
import { createLicitEditor } from '@modusoperandi/licit-tiptap/licit';
import type { PluginEntry ,
  LicitProps,
  LicitHandle,
  LicitSession,
} from '@modusoperandi/licit-tiptap/licit';
import type { LicitDocument } from './models/licit-document';
import { repairDoc, isDirty } from '@modusoperandi/licit-tiptap/utils';
import {
  migrateImportedMarks,
  type LicitDocumentJSON,
} from '@modusoperandi/licit-tiptap/import';
import { JSONContent } from '@tiptap/core';
import { EditorRuntime } from './models/editor-runtime';
import {
  LinkToolCategory,
  LinkToolItem,
  LinkToolSaveEvent,
  MoLinkToolComponent,
} from './components/link-tool';
import {
  TableEditorDialogComponent,
  TableEditorDialogData,
  TableEditorResult,
} from './components/table-editor-dialog';
import { DynamicDialogService } from './dynamic-ui';
import { LicitUiHostService } from './ui';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';

/**
 * Default behavior is to fill area
 */
export const FILL = '100%';
/**
 * CSS class applied to the editable area of the editor.
 */
export const EDITOR = '.ltt-prosemirror-editor';
/**
 * CSS class applied to the wrapper around the editable area
 */
export const FRAME = '.ltt-editor-frame-body';
/**
 * CSS class applied to the scrollable wrapper around the editable area.
 */
export const FRAME_SCROLL = '.ltt-editor-frame-body-scroll';

/**
 * Migrates legacy mark names (`em`/`strong`/`underline`/`strike` and
 * v1-only marks the schema dropped) to the `combinedStyle` mark before
 * {@link repairDoc} fixes node-level issues. `repairDoc` deliberately
 * leaves mark migration to callers — without it the schema rejects the
 * document (`no mark type em in this schema`) and the editor renders
 * empty. The input is cloned because `migrateImportedMarks` mutates in
 * place and `doc` may be store-owned.
 * @param doc the document json to migrate and repair
 * @returns a valid version of the Licit document
 */
function repairMigratedDoc(doc: LicitDocument): LicitDocument {
  return repairDoc(
    migrateImportedMarks(
      structuredClone(doc) as unknown as LicitDocumentJSON
    ) as LicitDocument
  );
}

/**
 * Angular wrapper around the headless Licit editor.
 * @since 0.3.0
 */
@Component({
  selector: 'licit-editor',
  template: ` <div #editorHost class="licit-editor__host"></div> `,
  styleUrls: ['./editor.component.scss'],
  // Changes from here down are handled by the editor's own DOM
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LicitEditorComponent implements AfterViewInit, OnDestroy {
  /**
   * host for the Licit editor session
   */
  private session?: LicitSession;
  private lastRenderedDoc?: LicitDocument;
  private lastRenderedDocKey?: string;
  private readonly editorHostEl =
    viewChild.required<ElementRef<HTMLDivElement>>('editorHost');

  /**
   * Contains the current editor instance.
   */
  public licit?: LicitHandle;

  /**
   * Event fired when Licit Editor declares itself ready.
   */
  readonly editorReady = output<LicitHandle>();

  /**
   * Event fired when Licit Editor declares itself ready.
   * @since 0.3.8
   */
  readonly editorChange = output<{
    data: LicitDocument;
    isEmpty: boolean;
  }>();

  // #region Licit Properties
  /**
   * Show or hide prosemirror dev tools (flaky operation)
   */
  debug = input<boolean>(false);

  /**
   * Setter for use in read-only mode to set content.
   * For use when FormsModule|ReactiveFormsModule are not needed.
   */
  doc = input.required<LicitDocument>();

  /**
   * wether the editor should try to fix minor mistakes in the json. Default true.
   *
   * If set to false, you are responsible for handling {@link repairDoc} as nessesary.
   */
  repair = input(true);

  /**
   * Id of the collaborative document
   * (requires collaboration server)
   */
  docID = input<string>('');

  /**
   * Document Type
   */
  docType = input<string>();

  /**
   * Sets embedded property of the editor.
   *
   * @param embedded The new value to set.
   */
  embedded = input<boolean>(true);

  /**
   * Sets height property of the editor.
   *
   * @param height The new value to set.
   */
  height = input<string>();

  /**
   * Sets readOnly property of the editor.
   *
   * @param readOnly The new value to set.
   */
  readOnly = input<boolean>(true);

  /**
   * Sets width property of the editor.
   *
   * @param width The new value to set.
   */
  width = input<string>();

  /**
   * Theme for the editor.
   * Default supported is 'light' or 'dark'.
   */
  theme = input<string>('dark');

  /**
   * Sets plugins to use for current instance
   */
  plugins = input<PluginEntry[]>([]);

  /**
   * Sets the referenced json.
   *
   * @param reference The new value to set.
   */
  reference = input<string>();

  /**
   * If the editor contents have been saved.
   * If set, this value will be used for the unload guard. If not set guard will check if the editor contents are dirty.
   * Set to false to disable unload guard.
   * Does not affect navigation within the app.
   * To prevent navigation within the app use a route guard with {@link isDirty} or your `saved` value.
   *
   * Note that editor plugins may have modified the document without user input.
   *
   * @param saved If the current document is saved.
   */
  saved = input<boolean | undefined | null>(undefined);

  /**
   * Editor properties.
   */
  private readonly props = computed<LicitProps>(() => ({
    // Document used to initialize editor
    data: this.repair() ? repairMigratedDoc(this.doc()) : this.doc(),
    // When true, enables some debugging features in editor.
    debug: this.debug(),
    // Disables the control.
    disabled: false,
    // When collaboration is enabled, identifies server session.
    // This wrapper is not for collaborative editing.
    docID: this.docID(),
    // Default embedded to true
    embedded: this.embedded(),
    // The height of the editor.
    // height: FILL,
    // Called by editor when a change happens.
    onChange: (data: JSONContent, isEmpty: boolean) => {
      Object.assign(this.props, { data });
      this.editorChange.emit({ data: data as LicitDocument, isEmpty });
    },
    // When true editor will not show toolbar.
    readOnly: this.readOnly(),
    // Called by licit when the editor is ready.
    onReady: (licit: LicitHandle) => {
      this.licit = licit;
      this.editorReady.emit(this.licit);
    },
    // Width of the editor
    // width: FILL,
    // Runtime for uploading images
    // Typing issues between different runtime definitions prevent proper fix. Fix once all Licit Type issues are resolved.
    runtime: this.runtime(),
    // Plugins for editor
    // Enable ObjectIdPlugin and CustomstylePlugin by default
    plugins: this.plugins(),
    height: this.height(),
    width: this.width(),
    theme: this.theme(),
  }));
  //#endregion

  private applyLinkFromTool?: (href?: string, linkDisplayText?: string) => void;
  private closeLinkToolCallback?: () => void;
  private linkToolRef?: ComponentRef<MoLinkToolComponent>;
  private linkToolSubscriptions: OutputRefSubscription[] = [];
  private tableEditorDialogRef?: MatDialogRef<
    TableEditorDialogComponent,
    TableEditorResult | undefined
  >;
  private readonly ngZone = inject(NgZone);
  private readonly dialogService = inject(DynamicDialogService);
  private readonly materialDialog = inject(MatDialog);
  private readonly uiHost = inject(LicitUiHostService);
  readonly runtime = input<EditorRuntime>();
  private readonly el = inject(ElementRef);

  /**
   * Instances get constructed by angular
   *
   * @param runtime Implementation of licit runtime.
   * @param el Host element provided by angular.
   */
  constructor() {
    effect(() => {
      const runtime = this.runtime();
      // Register the Angular host-UI implementation so headless licit-tiptap
      // can reach it via getEditorRuntime(state)?.ui.
      runtime?.setUiHost?.(this.uiHost);
      this.uiHost.setRuntime(runtime);
      runtime?.setlinkCallback?.(
        (link, popupString, applyLink, closeLinkTool, linkItems) => {
          this.ngZone.run(() => {
            this.openLinkTool(
              link,
              popupString,
              applyLink,
              closeLinkTool,
              linkItems
            );
          });
        }
      );
      runtime?.setTableEditorCallback?.(
        (data, applyTableEditorResult, closeTableEditor) => {
          this.ngZone.run(() => {
            this.openTableEditorDialog(
              data,
              applyTableEditorResult,
              closeTableEditor
            );
          });
        }
      );
    });
    effect(() => {
      const reference = this.reference();
      if (reference) {
        this.licit?.insertJSON(JSON.parse(reference) as JSONContent);
      }
    });
    effect(() => {
      // Structural inputs — a change requires a fresh editor session.
      // Read them explicitly so the effect does not track the non-
      // structural props (readOnly/runtime), which apply in place.
      this.doc();
      this.repair();
      this.debug();
      this.docID();
      this.embedded();
      this.plugins();
      this.height();
      this.width();
      this.theme();
      untracked(() => this.renderLicit());
    });
    effect(() => {
      // Non-structural props — `session.update` applies them without
      // destroying the editor, so toggling edit mode keeps the document,
      // history, and selection intact (and no stale editor handle leaks
      // into the toolbar between destroy and re-ready).
      const next: Partial<LicitProps> = {
        readOnly: this.readOnly(),
        runtime: this.runtime(),
      };
      untracked(() => this.session?.update(next));
    });
  }

  ngAfterViewInit(): void {
    this.renderLicit(true);
  }

  private renderLicit(_recreate = true): void {
    const host = this.editorHostEl()?.nativeElement;

    if (!host) {
      return;
    }

    const currentDoc = this.doc();
    const currentDocKey = this.getDocumentKey(currentDoc);
    const sameDocument = currentDocKey
      ? this.lastRenderedDocKey === currentDocKey
      : this.lastRenderedDoc === currentDoc;
    const scrollPosition =
      this.session && sameDocument ? this.getScrollPosition(host) : undefined;
    this.session?.destroy();
    this.session = createLicitEditor(host, this.props());
    this.lastRenderedDoc = currentDoc;
    this.lastRenderedDocKey = currentDocKey;
    if (scrollPosition) {
      this.restoreScrollPosition(host, scrollPosition);
    }
  }

  private getDocumentKey(doc: LicitDocument): string | undefined {
    return doc?.content?.[0]?.attrs?.objectId;
  }

  private getScrollPosition(
    host: HTMLElement
  ): { left: number; top: number } | undefined {
    const scroller = host.querySelector<HTMLElement>(FRAME_SCROLL);
    if (!scroller || (!scroller.scrollLeft && !scroller.scrollTop)) {
      return undefined;
    }
    return { left: scroller.scrollLeft, top: scroller.scrollTop };
  }

  private restoreScrollPosition(
    host: HTMLElement,
    position: { left: number; top: number }
  ): void {
    const scroller = host.querySelector<HTMLElement>(FRAME_SCROLL);
    if (!scroller) {
      return;
    }
    scroller.scrollLeft = position.left;
    scroller.scrollTop = position.top;
  }

  protected closeLinkTool(): void {
    this.dialogService.close();
  }

  private finalizeLinkTool(): void {
    this.linkToolSubscriptions.forEach((subscription) =>
      subscription.unsubscribe()
    );
    this.linkToolSubscriptions = [];
    this.linkToolRef = undefined;
    this.applyLinkFromTool = undefined;
    const closeLinkToolCallback = this.closeLinkToolCallback;
    this.closeLinkToolCallback = undefined;
    closeLinkToolCallback?.();
    this.licit?.editorView?.focus();
  }

  protected onLinkToolSave(event: LinkToolSaveEvent): void {
    const href = event.url ?? event.target?.id;
    this.applyLinkFromTool?.(href, event.linkDisplayText);
    this.closeLinkTool();
  }

  private openLinkTool(
    link: string,
    popupString: string,
    applyLink?: (href?: string, linkDisplayText?: string) => void,
    closeLinkTool?: () => void,
    linkItems?: Record<LinkToolCategory, LinkToolItem[]>
  ): void {
    this.dialogService.close();
    this.applyLinkFromTool = applyLink;
    this.closeLinkToolCallback = closeLinkTool;
    this.linkToolRef = this.dialogService.open(MoLinkToolComponent, {
      data: {
        highlightedText: popupString || this.getSelectedText(),
        initialUrl: link ?? '',
        ...(linkItems ? { linkItems } : {}),
      },
    });
    this.linkToolSubscriptions = [
      this.linkToolRef.instance.saveLink.subscribe((event) =>
        this.onLinkToolSave(event)
      ),
      this.linkToolRef.instance.closeTool.subscribe(() => this.closeLinkTool()),
    ];
    this.linkToolRef.onDestroy(() => this.finalizeLinkTool());
  }

  private getSelectedText(): string {
    const editorView = this.licit?.editorView;
    if (!editorView) {
      return '';
    }

    const { doc, selection } = editorView.state;
    return doc.textBetween(selection.from, selection.to, ' ');
  }

  private openTableEditorDialog(
    data: TableEditorDialogData,
    applyTableEditorResult?: (result: TableEditorResult) => void,
    closeTableEditor?: () => void
  ): void {
    this.tableEditorDialogRef?.close();
    this.tableEditorDialogRef = this.materialDialog.open(
      TableEditorDialogComponent,
      {
        data,
        width: '900px',
        maxWidth: 'calc(100vw - 32px)',
        autoFocus: false,
        restoreFocus: false,
      }
    );
    this.tableEditorDialogRef.afterClosed().subscribe((result) => {
      this.tableEditorDialogRef = undefined;
      if (result) {
        applyTableEditorResult?.(result);
      } else {
        closeTableEditor?.();
      }
      this.licit?.editorView?.focus();
    });
  }

  /**
   * Called by angular to clean up component.
   */
  ngOnDestroy() {
    this.dialogService.close();
    this.tableEditorDialogRef?.close();
    this.uiHost.destroyAllSurfaces();
    // Clean up the editor session
    this.session?.destroy();
  }

  /**
   * Checks if the editor contains unsaved edits. Usefull for Route Guard function.
   * @returns True if document is loaded and contians edits.
   */
  isDirty(): boolean {
    return isDirty(this.licit?.editor?.state.doc);
  }

  /**
   * Listens for click events on component.
   *
   * @param target HTML element that was clicked.
   */
  @HostListener('click', ['$event.target'])
  protected onComponentClick(target?: EventTarget | null): void {
    // Click is outside editor area but inside the frame.
    if (
      target instanceof Element &&
      !target?.closest(EDITOR) &&
      target?.closest(FRAME)
    ) {
      // Return focus to the editor with cursor at end of document.
      // A kludge here to get editorView because of a regression bug.
      this.licit?.goToEnd();
    }
  }

  /**
   * Handler to prevent unloading the page if the document is dirty.
   * @param event fired
   * @returns true if document is dirty
   */
  @HostListener('window:beforeunload', ['$event'])
  protected beforeUnloadHander(event: BeforeUnloadEvent) {
    if (this.saved() ?? (this.readOnly() || !this.isDirty())) {
      return false;
    }
    event.preventDefault();
    return true;
  }
}
