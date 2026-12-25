import type { InsertImageInfo } from '../types';
import type { EditorLike } from './types';

const IMAGE_MIME = /^image\/(gif|jpe?g|a?png|svg|webp|bmp|vnd\.microsoft\.icon)/i;

export interface ImageDropOptions {
  customDropImage?: (
    files: FileList | DataTransferItemList,
    insert: (value: InsertImageInfo | InsertImageInfo[]) => void,
  ) => void;
}

/** Quill module handling image drag-and-drop and image paste. */
export default class ImageDrop {
  quill: EditorLike;
  customDropImage: ImageDropOptions['customDropImage'];

  constructor(quill: EditorLike, options: ImageDropOptions = {}) {
    this.quill = quill;
    this.customDropImage = options.customDropImage;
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

    if (document.caretRangeFromPoint) {
      const selection = document.getSelection();
      const range = document.caretRangeFromPoint(event.clientX, event.clientY);
      if (selection && range) {
        selection.setBaseAndExtent(range.startContainer, range.startOffset, range.startContainer, range.startOffset);
      }
    }

    if (this.customDropImage) {
      this.customDropImage(files, this.insert.bind(this));
    } else {
      this.readFiles(files, this.insert.bind(this));
    }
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

    event.preventDefault();
    if (this.customDropImage) {
      this.customDropImage(items, this.insert.bind(this));
    } else {
      this.readFiles(items, (attrs) => {
        // Wait for Quill's selection to settle after paste.
        setTimeout(() => this.insert(attrs), 0);
      });
    }
  }

  insert(attrs: InsertImageInfo | InsertImageInfo[]): void {
    const list = Array.isArray(attrs) ? attrs : [attrs];
    for (const item of list) {
      if (!item?.src) continue;
      const range = this.quill.getSelection();
      const index = range?.index ?? this.quill.getLength();
      this.quill.insertEmbed(index, 'myImage', item);
      this.quill.setSelection(index + 1);
    }
  }

  private readFiles(
    files: FileList | DataTransferItemList,
    callback: (attrs: InsertImageInfo) => void,
  ): void {
    for (let i = 0; i < files.length; i++) {
      const item = files[i] as File | DataTransferItem;
      const type = 'type' in item ? item.type : '';
      if (!IMAGE_MIME.test(type)) continue;

      const blob = 'getAsFile' in item ? item.getAsFile() : item;
      if (!(blob instanceof Blob)) continue;

      const reader = new FileReader();
      reader.onload = (evt) => callback({ src: String(evt.target?.result ?? '') });
      reader.readAsDataURL(blob);
    }
  }
}
