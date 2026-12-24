import Quill from 'quill';
import { findEmojiByImageData } from '../data/emojiList';

const Embed = Quill.import('blots/embed');

export interface EmojiBlotValue {
  type: 'defaultEmoji' | 'customEmoji' | string;
  alt?: string;
  src?: string;
  unicode?: string;
  width?: number | string;
  height?: number | string;
  id?: string;
}

type EmojiNode = HTMLSpanElement;

function readEmojiValue(node: EmojiNode): EmojiBlotValue {
  const type = node.getAttribute('data-type') ?? 'defaultEmoji';
  if (type === 'customEmoji') {
    const img = node.querySelector('img');
    return {
      type,
      alt: img?.getAttribute('alt') ?? undefined,
      src: img?.getAttribute('src') ?? undefined,
      width: img?.getAttribute('width') ?? undefined,
      height: img?.getAttribute('height') ?? undefined,
    };
  }

  const fromImageData = findEmojiByImageData(node.getAttribute('alt'), node.getAttribute('data-id'));
  return {
    type,
    alt: node.getAttribute('alt') ?? undefined,
    unicode: node.getAttribute('data-unicode') ?? node.textContent ?? fromImageData?.unicode,
    id: node.getAttribute('data-id') ?? undefined,
  };
}

/** Embed blot rendering built-in emojis as native Unicode text and custom emojis as images. */
class EmojiBlot extends Embed {
  static blotName = 'emoji';
  static tagName = 'span';

  static create(value: EmojiBlotValue): HTMLElement {
    const node = super.create() as EmojiNode;
    node.setAttribute('contenteditable', 'false');
    node.setAttribute('data-type', value.type);

    if (value.type === 'customEmoji') {
      node.setAttribute('class', 'custom_icon');
      const img = document.createElement('img');
      if (value.alt != null) img.setAttribute('alt', value.alt);
      if (value.src != null) img.setAttribute('src', value.src.trim());
      if (value.width != null) img.setAttribute('width', String(value.width));
      if (value.height != null) img.setAttribute('height', String(value.height));
      node.appendChild(img);
    } else {
      const fromImageData = findEmojiByImageData(value.alt, value.id);
      const unicode = value.unicode ?? fromImageData?.unicode ?? value.alt ?? '';
      node.setAttribute('class', 'portrait_icon');
      if (value.alt != null) node.setAttribute('alt', value.alt);
      if (value.id != null) node.setAttribute('data-id', value.id);
      node.setAttribute('data-unicode', unicode);
      node.textContent = unicode;
    }

    return node;
  }

  static formats(node: EmojiNode): EmojiBlotValue {
    return readEmojiValue(node);
  }

  static value(node: EmojiNode): EmojiBlotValue {
    return readEmojiValue(node);
  }
}

export default EmojiBlot;
