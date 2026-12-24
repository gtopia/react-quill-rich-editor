import { describe, expect, it } from 'vitest';
import { Quill } from '../src/quill/mixin';
import { registerQuillExtensions } from '../src/formats/register';
import LinkBlot from '../src/formats/link';
import EmojiBlot from '../src/formats/emoji';
import ImageBlot from '../src/formats/image';
import VideoBlot from '../src/formats/video';
import CustomAttrBlot from '../src/formats/size';
import { getAttrs, setAttrs } from '../src/formats/attrs';

describe('Quill extension registration', () => {
  it('registers all custom blots and modules once', () => {
    registerQuillExtensions();
    registerQuillExtensions();
    expect(Quill.import('formats/emoji')).toBe(EmojiBlot);
    expect(Quill.import('formats/myImage')).toBe(ImageBlot);
    expect(Quill.import('formats/myVideo')).toBe(VideoBlot);
    expect(Quill.import('formats/customAttr')).toBe(CustomAttrBlot);
    expect(Quill.import('formats/link')).toBe(LinkBlot);
    expect(Quill.import('modules/imageDrop')).toBeTruthy();
    expect(Quill.import('modules/fileDrop')).toBeTruthy();
    expect(Quill.import('modules/clipboard')).toBeTruthy();
  });

  it('creates emoji nodes with native Unicode content', () => {
    const node = EmojiBlot.create({
      type: 'defaultEmoji',
      alt: '[大笑]',
      unicode: '😄',
      id: 'emoticon_emoji_00',
    }) as HTMLElement;
    expect(node.getAttribute('class')).toBe('portrait_icon');
    expect(node.getAttribute('contenteditable')).toBe('false');
    expect(node.getAttribute('data-id')).toBe('emoticon_emoji_00');
    expect(node.getAttribute('data-unicode')).toBe('😄');
    expect(node.textContent).toBe('😄');
    expect(node.getAttribute('src')).toBeNull();
    expect(node.querySelector('img')).toBeNull();
    expect(EmojiBlot.formats(node as any)).toMatchObject({ type: 'defaultEmoji', alt: '[大笑]', unicode: '😄' });
  });

  it('still renders custom emojis as images', () => {
    const node = EmojiBlot.create({
      type: 'customEmoji',
      alt: '[自定义]',
      src: ' https://example.com/custom.png ',
      width: 24,
      height: 24,
    }) as HTMLElement;
    expect(node.getAttribute('class')).toBe('custom_icon');
    const img = node.querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://example.com/custom.png');
    expect(img?.getAttribute('alt')).toBe('[自定义]');
    expect(EmojiBlot.formats(node as any)).toMatchObject({ type: 'customEmoji', src: 'https://example.com/custom.png' });
  });

  it('creates attachment links with download and contenteditable=false', () => {
    const node = LinkBlot.create({ url: 'https://example.com/a.pdf', type: 'attachment', name: 'a.pdf' });
    expect(node.getAttribute('target')).toBe('_blank');
    expect(node.getAttribute('download')).toBe('a.pdf');
    expect(node.getAttribute('contenteditable')).toBe('false');
    expect(LinkBlot.formats(node)).toEqual({
      url: 'https://example.com/a.pdf',
      type: 'attachment',
      name: 'a.pdf',
    });
  });

  it('adds controls to video embeds by default', () => {
    const node = VideoBlot.create({ src: 'https://example.com/v.mp4' });
    expect(node.getAttribute('controls')).toBe('true');
    expect(node.getAttribute('src')).toBe('https://example.com/v.mp4');
    expect(VideoBlot.formats(node)).toMatchObject({ controls: 'true' });
  });

  it('sets customAttr inline styles', () => {
    const node = CustomAttrBlot.create({ fontSize: '18px', editable: false });
    expect(node.style.fontSize).toBe('18px');
    expect(node.getAttribute('contenteditable')).toBe('false');
    expect(CustomAttrBlot.formats(node)).toEqual({ fontSize: '18px', editable: 'false' });
  });

  it('reads and writes generic attributes', () => {
    const node = setAttrs(document.createElement('img'), { src: 'x.png', width: 10, skip: { a: 1 } });
    expect(getAttrs(node)).toEqual({ src: 'x.png', width: '10' });
  });
});
