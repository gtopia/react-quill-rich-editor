import type { Delta } from 'quill';
import type { EditorRange, EditorSource } from '../types';

/** Minimal editor surface required by drag-drop and clipboard modules. */
export interface EditorLike {
  root: HTMLElement;
  getSelection(focus?: boolean): EditorRange | null;
  getLength(): number;
  getFormat(range?: number | EditorRange): Record<string, any>;
  updateContents(delta: Delta | any[], source?: EditorSource): any;
  setSelection(range: EditorRange | number | null, source?: EditorSource): void;
  insertEmbed(index: number, type: string, value: any, source?: EditorSource): any;
  addContainer?(className: string): HTMLElement;
  scrollIntoView?(): void;
}
