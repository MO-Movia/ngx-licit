/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import { LicitDocument } from '../models';
import { normalizeDoc } from './normalizer';

// Controls which callbacks the mock editor session invokes so each test can
// exercise a different code path in normalizeDoc.
const { mockMode } = vi.hoisted(() => ({
  mockMode: {
    current: 'both',
  },
}));

// Mock the headless editor factory so we can control which callbacks fire.
// The real editor only calls onReady during initialization; onChange is never
// triggered without user interaction, leaving that branch uncovered.
vi.mock('@modusoperandi/licit-tiptap/licit', async () => {
  const actual = await vi.importActual<
    typeof import('@modusoperandi/licit-tiptap/licit')
  >('@modusoperandi/licit-tiptap/licit');
  return {
    ...actual,
    createLicitEditor: (
      _host: HTMLElement,
      props: {
        onReady?: (handle: unknown) => void;
        onChange?: (doc: unknown) => void;
        data?: unknown;
      }
    ) => {
      if (mockMode.current === 'error') {
        throw new Error('render error');
      }
      queueMicrotask(() => {
        if (mockMode.current === 'both' || mockMode.current === 'onReady') {
          props.onReady?.({ editorView: { state: { doc: props.data } } });
        }
        if (mockMode.current === 'both' || mockMode.current === 'onChange') {
          props.onChange?.(props.data);
        }
      });
      return {
        destroy: () => undefined,
        editor: undefined,
        handle: undefined,
        update: () => undefined,
      };
    },
  };
});

describe('normalizer', () => {
  const doc = {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'Hello World' }],
      },
    ],
  } as unknown as LicitDocument;

  afterEach(() => {
    mockMode.current = 'both';
  });

  it('should normalize a document via onReady and onChange callbacks', async () => {
    mockMode.current = 'both';
    const result = await normalizeDoc(doc, [], 10);
    expect(result).toBeDefined();
    expect(result.type).toBe('doc');
  });

  it('should normalize a document via onChange callback only', async () => {
    mockMode.current = 'onChange';
    const result = await normalizeDoc(doc, [], 10);
    expect(result).toBeDefined();
    expect(result.type).toBe('doc');
  });

  it('should reject when the editor fails to initialize', async () => {
    mockMode.current = 'error';
    await expect(normalizeDoc(doc, [], 10)).rejects.toThrow('render error');
  });
});
