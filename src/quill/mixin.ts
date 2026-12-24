import Quill from 'quill';
import { deepEqual } from '../utils/deepEqual';
import { formatOutputHTML, isEmptyDelta, xssFilter } from '../utils/sanitize';
import type { UnprivilegedEditor } from '../types';

/** Public Quill instance exposed via `RichEditorRef.getEditor()`. */
export interface EditorInstance extends Quill {
  getHTML(): string;
  getRawHTML(): string;
  isEmptyContents(): boolean;
}

/** Internal Quill instance with runtime modules and extension hooks. */
export type QuillInstance = any;

/** Creates a Quill instance with the RichEditor output helpers attached. */
export function createEditor(el: Element, config: Record<string, any>): QuillInstance {
  const editor: QuillInstance = new Quill(el, config);
  editor.getHTML = () => xssFilter(formatOutputHTML(editor.root.innerHTML));
  editor.getRawHTML = () => xssFilter(editor.root.innerHTML);
  editor.isEmptyContents = () => isEmptyDelta(editor.getContents());
  if (config.tabIndex !== undefined) {
    setEditorTabIndex(editor, config.tabIndex);
  }
  return editor;
}

export function setEditorReadOnly(editor: QuillInstance, readOnly: boolean): void {
  if (readOnly) editor.disable();
  else editor.enable();
}

/** Replaces editor content while preserving the current selection. */
export function setEditorContents(editor: QuillInstance, value: string | { ops: any[] }): void {
  const selection = editor.getSelection();
  if (typeof value === 'string') {
    editor.setContents(editor.clipboard.convert(value));
  } else {
    editor.setContents(value);
  }
  if (selection && editor.hasFocus()) {
    setEditorSelection(editor, selection);
  }
}

export function setEditorSelection(editor: QuillInstance, range: { index: number; length: number } | null): void {
  if (range) {
    const length = editor.getLength();
    range.index = Math.max(0, Math.min(range.index, length - 1));
    range.length = Math.max(0, Math.min(range.length, length - 1 - range.index));
  }
  editor.setSelection(range);
}

export function setEditorTabIndex(editor: QuillInstance, tabIndex: number): void {
  const domNode = editor.editor?.scroll?.domNode;
  if (domNode) domNode.tabIndex = tabIndex;
}

/** Read-only proxy exposing safe Quill accessors to callbacks. */
export function makeUnprivilegedEditor(editor: QuillInstance): UnprivilegedEditor {
  return {
    getLength: () => editor.getLength(),
    getText: (index?: number, length?: number) => editor.getText(index, length),
    getHTML: () => formatOutputHTML(editor.root.innerHTML),
    getRawHTML: () => editor.root.innerHTML,
    getContents: () => editor.getContents(),
    getSelection: () => editor.getSelection(),
    getBounds: (index: number, length?: number) => editor.getBounds(index, length),
    isEmptyContents: () => isEmptyDelta(editor.getContents()),
  };
}

export function isDeltaValue(value: unknown): value is { ops: any[] } {
  return Boolean(value && typeof value === 'object' && 'ops' in (value as object));
}

export function isEqualValue(a: unknown, b: unknown): boolean {
  if (isDeltaValue(a) && isDeltaValue(b)) return deepEqual(a.ops, b.ops);
  return deepEqual(a, b);
}

export { Quill };
