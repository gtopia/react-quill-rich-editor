import Quill from 'quill';
import { getAttrs, setAttrs } from './attrs';

const BlockEmbed = Quill.import('blots/block/embed');

export interface VideoAttrs {
  controls?: boolean;
  [key: string]: unknown;
}

class Video extends BlockEmbed {
  static blotName = 'myVideo';
  static className = 'ql-video';
  static tagName = 'video';

  static create(value: VideoAttrs): HTMLElement {
    const node: HTMLElement = super.create(value);
    if (value && typeof value === 'object') {
      const attrs: Record<string, unknown> = { ...value };
      if (attrs.controls === false) {
        delete attrs.controls;
      } else {
        attrs.controls = true;
      }
      return setAttrs(node, attrs);
    }
    return node;
  }

  static formats(node: HTMLElement): Record<string, string> {
    return getAttrs(node);
  }

  static value(node: HTMLElement): Record<string, string> {
    return getAttrs(node);
  }
}

export default Video;
