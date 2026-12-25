import Quill from 'quill';
import type { EditorRange, UnprivilegedEditor } from '../types';
import { formatOutputHTML, isEmptyDelta, xssFilter } from '../utils/sanitize';

/** Public editor instance with convenience helpers attached by this package. */
export interface EditorInstance extends Quill {
  getHTML(): string;
  getRawHTML(): string;
  isEmptyContents(): boolean;
}

/** Internal editor instance: Quill 1.3.7 exposes runtime modules absent from @types/quill. */
export type EditorEngine = any;

export interface EditorConfig {
  bounds?: HTMLElement | string | null;
  modules?: Record<string, any>;
  placeholder?: string;
  readOnly?: boolean;
  scrollingContainer?: HTMLElement | string | null;
  tabIndex?: number;
  theme?: string;
}

/** Creates an engine instance and attaches sanitized HTML / emptiness helpers. */
export function createEditor(el: Element, config: EditorConfig): EditorEngine {
  const editor: EditorEngine = new Quill(el, {
    ...config,
    bounds: config.bounds ?? undefined,
    scrollingContainer: config.scrollingContainer ?? undefined,
  });
  editor.getHTML = () => xssFilter(formatOutputHTML(editor.root.innerHTML));
  editor.getRawHTML = () => xssFilter(editor.root.innerHTML);
  editor.isEmptyContents = () => isEmptyDelta(editor.getContents());
  if (config.tabIndex !== undefined) {
    const domNode = editor.editor?.scroll?.domNode;
    if (domNode) domNode.tabIndex = config.tabIndex;
  }
  return editor;
}

export function setEditorReadOnly(editor: EditorEngine, readOnly: boolean): void {
  if (readOnly) editor.disable();
  else editor.enable();
}

/** Replaces editor content while preserving the current selection. */
export function setEditorContents(editor: EditorEngine, value: string): void {
  const selection = editor.getSelection();
  editor.setContents(editor.clipboard.convert(value));
  if (selection && editor.hasFocus()) {
    setEditorSelection(editor, selection);
  }
}

export function setEditorSelection(editor: EditorEngine, range: EditorRange | null): void {
  if (!range) {
    editor.setSelection(null);
    return;
  }
  const maxIndex = Math.max(0, editor.getLength() - 1);
  const index = Math.max(0, Math.min(range.index, maxIndex));
  const length = Math.max(0, Math.min(range.length, maxIndex - index));
  editor.setSelection({ index, length });
}

/** Read-only proxy exposing safe accessors to user callbacks. */
export function createUnprivilegedEditor(editor: EditorEngine): UnprivilegedEditor {
  return {
    getLength: () => editor.getLength(),
    getText: (index?: number, length?: number) => editor.getText(index, length),
    getHTML: () => editor.getHTML(),
    getRawHTML: () => editor.getRawHTML(),
    getContents: () => editor.getContents(),
    getSelection: () => editor.getSelection(),
    getBounds: (index: number, length?: number) => editor.getBounds(index, length),
    isEmptyContents: () => editor.isEmptyContents(),
  };
}

export { Quill };
