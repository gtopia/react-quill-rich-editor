import type { Delta, RangeStatic as QuillRange, Sources } from 'quill';

export interface QuillLike {
  root: HTMLElement;
  container?: HTMLElement;
  getSelection(focus?: boolean): QuillRange | null;
  getLength(): number;
  getFormat(range?: number | QuillRange): Record<string, any>;
  updateContents(delta: Delta | any[], source?: Sources): any;
  setSelection(range: QuillRange | number | null, source?: Sources): void;
  insertEmbed(index: number, type: string, value: any, source?: Sources): any;
  addContainer?(className: string): HTMLElement;
  scrollIntoView?(): void;
}
