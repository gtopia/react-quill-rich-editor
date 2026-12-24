import type { InsertAttachmentInfo } from '../types';
import type { QuillLike } from './types';

const SORT_ORDER: Record<string, number> = { other: 0, image: 1, video: 2 };
const DEFAULT_ATTACHMENT_PREFIX = '[文件] ';

export interface FileDropOptions {
  /** Prefix prepended to attachment link text; defaults to the Simplified Chinese locale value. */
  attachmentPrefix?: string;
  customDropFile?: (
    files: FileList | DataTransferItemList,
    insert: (value: InsertAttachmentInfo | InsertAttachmentInfo[]) => void,
  ) => void;
}

/** Quill module handling file drag-and-drop and file paste. */
export default class FileDrop {
  quill: QuillLike;
  customDropFile: FileDropOptions['customDropFile'];
  attachmentPrefix: string;

  constructor(quill: QuillLike, options: FileDropOptions = {}) {
    this.quill = quill;
    this.customDropFile = options.customDropFile;
    this.attachmentPrefix = options.attachmentPrefix ?? DEFAULT_ATTACHMENT_PREFIX;
    this.handleDrop = this.handleDrop.bind(this);
    this.handlePaste = this.handlePaste.bind(this);
    quill.root.addEventListener('drop', this.handleDrop, false);
    quill.root.addEventListener('paste', this.handlePaste, false);
  }

  destroy(): void {
    this.quill.root.removeEventListener('drop', this.handleDrop, false);
    this.quill.root.removeEventListener('paste', this.handlePaste, false);
  }

  private handleDrop(event: DragEvent): void {
    event.preventDefault();
    const files = event.dataTransfer?.files;
    if (!files || !files.length) return;

    this.restoreCaret(event.clientX, event.clientY);
    this.customDropFile?.(files, this.insert.bind(this));
  }

  private handlePaste(event: ClipboardEvent): void {
    const items = event.clipboardData?.items;
    if (!items || !items.length) return;

    let hasFile = false;
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        hasFile = true;
        break;
      }
    }
    if (!hasFile) return;

    // Prevent the browser from inserting the file twice.
    event.preventDefault();
    this.customDropFile?.(items, this.insert.bind(this));
  }

  private restoreCaret(x: number, y: number): void {
    if (!document.caretRangeFromPoint) return;
    const selection = document.getSelection();
    const range = document.caretRangeFromPoint(x, y);
    if (selection && range) {
      selection.setBaseAndExtent(range.startContainer, range.startOffset, range.startContainer, range.startOffset);
    }
  }

  handleFileInsert(fileInfo: InsertAttachmentInfo | null | undefined): void {
    if (!fileInfo || !(fileInfo.url || fileInfo.src)) return;

    const range = this.quill.getSelection();
    const index = range?.index ?? this.quill.getLength();
    const curFormat = this.quill.getFormat(range ?? undefined);
    const listFormat = curFormat?.list ? { list: curFormat.list } : {};

    if (fileInfo.type === 'image') {
      if (!fileInfo.src) return;
      const delta: any[] = [
        { insert: { myImage: fileInfo }, attributes: { ...listFormat } },
        // Trailing space separates adjacent images/attachments.
        { insert: ' ' },
      ];
      if (index > 0) delta.unshift({ retain: index });
      this.quill.updateContents(delta);
      this.quill.setSelection(index + 2);
    } else if (fileInfo.type === 'video') {
      if (!fileInfo.src) return;
      this.quill.insertEmbed(index, 'myVideo', fileInfo);
      this.quill.setSelection(index + 2);
    } else {
      if (!fileInfo.url || !fileInfo.name) return;
      const displayFileName = this.attachmentPrefix + fileInfo.name;
      const delta: any[] = [
        {
          insert: displayFileName,
          attributes: {
            ...listFormat,
            link: { type: 'attachment', url: fileInfo.url, name: fileInfo.name },
          },
        },
        { insert: '\n', attributes: { ...listFormat } },
      ];
      if (index > 0) delta.unshift({ retain: index });
      this.quill.updateContents(delta);
      this.quill.setSelection(index + displayFileName.length + 1, 'silent');
    }
  }

  insert(fileList: InsertAttachmentInfo | InsertAttachmentInfo[]): void {
    if (Array.isArray(fileList)) {
      fileList
        .slice()
        .sort((a, b) => (SORT_ORDER[b?.type ?? 'other'] ?? 0) - (SORT_ORDER[a?.type ?? 'other'] ?? 0))
        .forEach((file) => this.handleFileInsert(file));
    } else {
      this.handleFileInsert(fileList);
    }
  }
}
