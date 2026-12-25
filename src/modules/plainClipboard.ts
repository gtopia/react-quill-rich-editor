import Quill from 'quill';
import type { EditorLike } from './types';

const Clipboard = Quill.import('modules/clipboard');
const Delta = Quill.import('delta');

interface PlainClipboardOptions {
  pastePlainText?: boolean;
  matchers?: Array<[string, any]>;
}

/** Quill clipboard module that pastes plain text and preserves custom image emojis. */
export default class PlainClipboard extends Clipboard {
  quill: EditorLike & { scrollIntoView?: () => void };
  options: PlainClipboardOptions;

  constructor(quill: EditorLike & { scrollIntoView?: () => void }, options: PlainClipboardOptions = {}) {
    super(quill, { matchers: [], ...options });
    this.quill = quill;
    this.options = options;

    const customImgMatcher = (node: HTMLImageElement) =>
      new Delta().insert({
        emoji: {
          type: 'customEmoji',
          alt: node.getAttribute('alt') ?? '',
          src: node.getAttribute('src') ?? '',
          width: node.getAttribute('width') ?? undefined,
          height: node.getAttribute('height') ?? undefined,
        },
      });

    this.addMatcher('span.custom_icon', (node: HTMLSpanElement) => {
      const img = node.querySelector('img');
      return img ? customImgMatcher(img) : new Delta();
    });
    this.addMatcher('img.custom_icon', customImgMatcher);
  }

  onPaste(event: ClipboardEvent): void {
    if (!this.options?.pastePlainText || !event.clipboardData) {
      super.onPaste(event);
      return;
    }

    event.preventDefault();
    const range = this.quill.getSelection();
    if (!range) return;
    const text = event.clipboardData.getData('text/plain');
    const delta = new Delta().retain(range.index).delete(range.length).insert(text);
    this.quill.updateContents(delta, 'silent');
    this.quill.setSelection({ index: range.index + text.length, length: 0 }, 'silent');
    this.quill.scrollIntoView?.();
  }
}
