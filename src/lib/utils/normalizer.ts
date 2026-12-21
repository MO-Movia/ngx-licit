/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import { debounceTime, firstValueFrom, map, Subject, timeout } from 'rxjs';
import { createLicitEditor } from '@modusoperandi/licit-tiptap/licit';
import type {
  LicitProps,
  LicitSession,
  PluginEntry,
} from '@modusoperandi/licit-tiptap/licit';
import {
  migrateImportedMarks,
  type LicitDocumentJSON,
} from '@modusoperandi/licit-tiptap/import';
import { LicitDocument } from '../models/licit-document';
import { repairDoc } from '@modusoperandi/licit-tiptap/utils';

/**
 * Runs the document through an editor to get the normalized document json.
 * @param doc to normalize
 * @param plugins to use with editor
 * @param debounce delay to use to consider the editor stable
 * @returns Promise that returns the normalized document. Promise is rejected if the editor rejects the document after.
 */
export async function normalizeDoc(
  doc: LicitDocument,
  plugins: PluginEntry[] = [],
  debounce = 1000
): Promise<LicitDocument> {
  const div = document.createElement('div');
  div.hidden = true;
  document.body.appendChild(div);
  const subject = new Subject<LicitDocument>();
  const props: LicitProps = {
    data: repairDoc(
      migrateImportedMarks(
        structuredClone(doc) as unknown as LicitDocumentJSON
      ) as LicitDocument
    ),
    plugins,
    readOnly: false,
    disabled: false,
    embedded: false,
    height: '100vh',
    width: '100vw',
    onChange: (doc) => subject.next(doc as LicitDocument),
    onReady: (licit) =>
      subject.next(licit.editorView?.state.doc as unknown as LicitDocument),
  };
  let session: LicitSession | undefined;
  try {
    session = createLicitEditor(div, props);
    // May trigger cascade of updates, wait for document to be "stable". Timeout as failsafe for when the editor doesn't respond.
    return await firstValueFrom(
      subject.pipe(
        timeout(debounce * 2),
        debounceTime(debounce),
        // normalize ProseMirror Node to plain JSON object.
        map((d) => JSON.parse(JSON.stringify(d)) as LicitDocument) //NOSONAR structuredClone does not work on objects with functions.
      )
    );
  } finally {
    session?.destroy();
    div.remove();
  }
}
