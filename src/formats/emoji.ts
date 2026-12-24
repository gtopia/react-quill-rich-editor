import Quill from 'quill';

const Embed = Quill.import('blots/embed');

export interface EmojiBlotValue {
  type: 'customEmoji' | string;
  alt?: string;
  src?: string;
  width?: number | string;
  height?: number | string;
}

type EmojiNode = HTMLSpanElement;

function readEmojiValue(node: EmojiNode): EmojiBlotValue {
  const img = node.querySelector('img');
  return {
    type: node.getAttribute('data-type') ?? 'customEmoji',
    alt: img?.getAttribute('alt') ?? undefined,
    src: img?.getAttribute('src') ?? undefined,
    width: img?.getAttribute('width') ?? undefined,
    height: img?.getAttribute('height') ?? undefined,
  };
}

/** Embed blot for custom image emojis; built-in emojis are stored as plain Unicode text. */
class EmojiBlot extends Embed {
  static blotName = 'emoji';
  static tagName = 'span';

  static create(value: EmojiBlotValue): HTMLElement {
    const node = super.create() as EmojiNode;
    node.setAttribute('contenteditable', 'false');
    node.setAttribute('data-type', 'customEmoji');
    node.setAttribute('class', 'custom_icon');
    const img = document.createElement('img');
    if (value.alt != null) img.setAttribute('alt', value.alt);
    if (value.src != null) img.setAttribute('src', value.src.trim());
    if (value.width != null) img.setAttribute('width', String(value.width));
    if (value.height != null) img.setAttribute('height', String(value.height));
    node.appendChild(img);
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
