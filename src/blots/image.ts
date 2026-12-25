import Quill from 'quill';
import { getAttrs, setAttrs } from './attrs';

const Embed = Quill.import('blots/embed');

class ImageBlot extends Embed {
  static blotName = 'myImage';
  static tagName = 'img';

  static create(value: Record<string, unknown>): HTMLElement {
    const node: HTMLElement = super.create();
    return setAttrs(node, value);
  }

  static formats(node: HTMLElement): Record<string, string> {
    return getAttrs(node);
  }

  static value(node: HTMLElement): Record<string, string> {
    return getAttrs(node);
  }
}

export default ImageBlot;
