/**
 * @license MIT
 * @copyright Copyright 2025 Modus Operandi Inc. All Rights Reserved.
 */

// Licit doesn't export types in any way that can be used here for
// intellisense.  I've copied and modified these definitions from
// @modusoperandi/licit/dist/types/Types.js.flow version 0.0.20
//
// Custom styles are not part of the editor runtime: licit-tiptap owns them
// in custom-style plugin state. The `Style` type remains here only for the
// host persistence API below (`SimpleRuntime`), which loads/saves the values
// outside the editor.

import type { Style } from '@modusoperandi/licit-tiptap/plugins/custom-styles';
// import type { GlossaryService } from '@modusoperandi/licit-tiptap/plugins/glossary'
import type { EditorRuntime as RCService } from '@modusoperandi/licit-tiptap/plugins/copy-images';
import type { EditorRuntime as MMService } from '@modusoperandi/licit-tiptap/plugins/multimedia';
import { RecentColor } from './recent-color';
import type {
  LinkToolCategory,
  LinkToolItem,
} from '../components/link-tool';
import type {
  TableEditorDialogData,
  TableEditorResult,
} from '../components/table-editor-dialog';
import type { LicitNode } from './licit-document';
import type { EditorUiHost } from '../ui/ui-host.types';

export interface EditorRuntime
  extends // GlossaryService,
    RCService,
    MMService {
  /**
   * Video upload (lives on `EditorVideoRuntime` in licit-tiptap's
   * multimedia plugin — mirrored here so hosts can use it).
   */
  uploadVideo?: (obj: Blob) => Promise<{ src: string }>;
  /**
   * Host-supplied UI surfaces read by headless licit-tiptap via
   * `getEditorRuntime(state)?.ui`. Registered by `LicitEditorComponent`
   * through {@link setUiHost}.
   */
  ui?: EditorUiHost;
  /**
   * Register the {@link EditorUiHost} implementation on this runtime.
   */
  setUiHost?: (uiHost: EditorUiHost) => void;
  setlinkCallback?: (
    linkcallback: (
      link: string,
      popupString: string,
      applyLink?: (href?: string, linkDisplayText?: string) => void,
      closeLinkTool?: () => void,
      linkItems?: Record<LinkToolCategory, LinkToolItem[]>
    ) => void
  ) => void;
  openLinkDialog?: (
    link: string,
    popupString: string,
    applyLink?: (href?: string, linkDisplayText?: string) => void,
    closeLinkTool?: () => void,
    linkItems?: Record<LinkToolCategory, LinkToolItem[]>
  ) => void;
  setTableEditorCallback?: (
    callback: (
      data: TableEditorDialogData,
      applyTableEditorResult?: (result: TableEditorResult) => void,
      closeTableEditor?: () => void
    ) => void
  ) => void;
  openTableEditorDialog?: (
    data: TableEditorDialogData,
    applyTableEditorResult?: (result: TableEditorResult) => void,
    closeTableEditor?: () => void
  ) => void;
}

export interface SimpleRuntime {
  uploadImage(blob: Blob): Promise<{ src: string }>;
  getProxyImageSrc(src: string): Promise<string>;
  getVideoSrc(id: string): Promise<string>;
  uploadVideo(blob: Blob): Promise<{ src: string }>;
  saveStyles(styles: Style[]): Promise<Style[]>;
  saveColors(colors: RecentColor[]): Promise<RecentColor[]>;
  canEditStyles(): boolean;
  getStyles(): Promise<Style[]>;
  getColors(): Promise<RecentColor[]>;
  openLinkDialog?: (link: string, popupString: string) => void;
  goToInnerLinkSection?: (sectionId: string) => void;
  getInnerLinkSections?: (styles: string[]) => Promise<LicitNode[]>;
  getCompleteDoc?: () => LicitNode;
}
