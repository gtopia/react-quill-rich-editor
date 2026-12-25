import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import type { Delta } from 'quill';
import type { RichEditorLocale } from './locale';
import type { EditorInstance } from './core/editorEngine';

export interface EditorRange {
  index: number;
  length: number;
}

export type EditorSource = 'api' | 'user' | 'silent';

export type Placement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

export interface EmojiItem {
  title: string;
  url?: string;
  className?: string;
}

export interface CustomEmojiGroup {
  name: string;
  data: EmojiItem[];
}

export interface CustomLinkConfig {
  url: string | ((callback: (url: string) => void, prevValue?: string) => void);
  title?: string;
  className?: string;
}

export interface CustomInsertValueOption {
  title: string;
  value: string;
  editable?: boolean;
}

export interface CustomInsertValueConfig {
  title?: string;
  className?: string;
  option?: CustomInsertValueOption[];
  editable?: boolean;
  showSearch?: boolean;
  searchPlaceholder?: string;
}

export interface InsertImageInfo {
  src: string;
  width?: number | string;
  height?: number | string;
  [key: string]: unknown;
}

export interface InsertVideoInfo {
  src: string;
  [key: string]: unknown;
}

export interface InsertAttachmentInfo {
  url?: string;
  src?: string;
  name?: string;
  type?: 'video' | 'image' | 'other' | string;
  [key: string]: unknown;
}

export type InsertCallback<T> = (value: T | T[]) => void;

export type ToolbarItem =
  | string
  | { align: '' | 'center' | 'right' | 'justify' }
  | { list: 'ordered' | 'bullet' }
  | { script: 'super' | 'sub' }
  | { indent: '+1' | '-1' }
  | { direction: 'rtl' | 'ltr' }
  | { size: string[] }
  | { color: string[] }
  | { background: string[] }
  | { header: (string | number)[] }
  | { font: string[] }
  | Record<string, unknown>;

export interface UnprivilegedEditor {
  getLength(): number;
  getText(index?: number, length?: number): string;
  getHTML(): string;
  getRawHTML(): string;
  getContents(): Delta;
  getSelection(): EditorRange | null;
  getBounds(index: number, length?: number): { left: number; top: number; width: number; height: number } | null;
  isEmptyContents(): boolean;
}

export interface RichEditorRef {
  focus: () => void;
  blur: () => void;
  getEditor: () => EditorInstance;
}

export interface RichEditorProps {
  /** Controlled HTML content. */
  value?: string;
  /** Initial HTML content (uncontrolled mode). */
  defaultValue?: string;
  placeholder?: string;
  className?: string;
  style?: CSSProperties;
  /** Extra class applied to the root element. */
  prefixCls?: string;
  /** Read-only mode. */
  readOnly?: boolean;
  tabIndex?: number;
  /** Toolbar groups. Pass `[]` to hide the toolbar. */
  toolbar?: ToolbarItem[][];
  /** Custom emoji groups shown as tabs in the emoji popover. */
  customEmoji?: CustomEmojiGroup[];
  /** Custom toolbar button mappings. */
  customLink?: Record<string, CustomLinkConfig>;
  /** Custom toolbar items for inserting predefined values. */
  customInsertValue?: Record<string, CustomInsertValueConfig>;
  /** Convert `<font>` tags to `<span style>` on input. */
  supportFontTag?: boolean;
  /** Paste as plain text. */
  pastePlainText?: boolean;
  /** Allow native CSS resize on the container. */
  resizable?: boolean;
  /** Show loading overlay. */
  loading?: boolean;
  /** Enable file drag-and-drop / paste (requires `customDropFile`). */
  fileDrop?: boolean;
  /** Enable image drag-and-drop / paste (ignored when `fileDrop` is enabled). */
  imageDrop?: boolean;
  /** Custom file upload handler for drag-and-drop / paste. */
  customDropFile?: (files: FileList | DataTransferItemList, insert: InsertCallback<InsertAttachmentInfo>) => void;
  /** Custom image upload handler for drag-and-drop / paste. */
  customDropImage?: (files: FileList | DataTransferItemList, insert: InsertCallback<InsertImageInfo>) => void;
  /** Custom image chooser for the image modal / toolbar button. */
  customInsertImage?: (insert: InsertCallback<InsertImageInfo>) => void;
  /** Custom video chooser for the video modal. */
  customInsertVideo?: (insert: InsertCallback<InsertVideoInfo>) => void;
  /** Custom attachment chooser for the attachment modal. */
  customInsertAttachment?: (insert: InsertCallback<InsertAttachmentInfo>) => void;
  /** Show the image modal instead of directly opening the file picker. */
  insertImageModalVisible?: boolean;
  /** Show the attachment modal instead of directly invoking the callback. */
  insertAttachmentModalVisible?: boolean;
  /** Tip text under the image modal action; `true` uses the locale default. */
  insertImageTip?: boolean | ReactNode;
  /** Tip text under the attachment modal action. */
  insertAttachmentTip?: ReactNode;
  /** Tip text under the local video modal action; `true` uses the locale default. */
  insertVideoTip?: boolean | ReactNode;
  /** Tip text under the link modal input. */
  insertLinkTip?: ReactNode;
  /** Extra attributes applied to inserted `<video>` elements. */
  videoTagAttrs?: Record<string, string | number | boolean>;
  /** Quill bounds element or selector. */
  bounds?: HTMLElement | string | null;
  /** Quill scrolling container. */
  scrollingContainer?: HTMLElement | string | null;
  /** Placement of toolbar popovers. */
  popoverPlacement?: Placement;
  /** Placement of toolbar tooltips. */
  tooltipPlacement?: Placement;
  /** Container for popovers and modals. Defaults to `document.body`. */
  getPopupContainer?: (triggerNode: HTMLElement) => HTMLElement;
  /** Locale strings; defaults to Simplified Chinese. */
  locale?: Partial<RichEditorLocale>;
  /** Error notification handler; defaults to a built-in toast. Pass a no-op to silence. */
  onError?: (message: string) => void;
  /** Called before a toolbar action executes; returning `false` cancels the action. */
  onClickToolbarBtn?: (action: string) => boolean | void;
  onChange?: (html: string, delta: Delta, source: EditorSource, editor: UnprivilegedEditor) => void;
  onSelectionChange?: (range: EditorRange | null, source: EditorSource, editor: UnprivilegedEditor) => void;
  onFocus?: (range: EditorRange | null, source: EditorSource, editor: UnprivilegedEditor) => void;
  onBlur?: (range: EditorRange | null, source: EditorSource, editor: UnprivilegedEditor) => void;
  onKeyPress?: (event: KeyboardEvent<HTMLDivElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
  onKeyUp?: (event: KeyboardEvent<HTMLDivElement>) => void;
}
