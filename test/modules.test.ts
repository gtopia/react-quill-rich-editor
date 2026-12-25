import { describe, expect, it, vi } from 'vitest';
import FileDrop from '../src/modules/fileDrop';
import ImageDrop from '../src/modules/imageDrop';
import PlainClipboard from '../src/modules/plainClipboard';
import type { EditorLike } from '../src/modules/types';

function createQuillMock(): EditorLike & { calls: any[] } {
  const calls: any[] = [];
  return {
    root: document.createElement('div'),
    getSelection: () => ({ index: 0, length: 0 }),
    getLength: () => 1,
    getFormat: () => ({}),
    addContainer: () => document.createElement('div'),
    updateContents: (delta: any) => calls.push(['updateContents', delta]),
    setSelection: (...args: any[]) => calls.push(['setSelection', ...args]),
    insertEmbed: (...args: any[]) => calls.push(['insertEmbed', ...args]),
    scrollIntoView: vi.fn(),
    calls,
  };
}

function createDropEvent(): DragEvent {
  const event = new Event('drop', { bubbles: true, cancelable: true }) as DragEvent;
  Object.defineProperty(event, 'dataTransfer', {
    value: { files: [new File(['x'], 'x.txt', { type: 'text/plain' })] },
  });
  return event;
}

describe('FileDrop', () => {
  it('inserts attachments in video -> image -> other order', () => {
    const quill = createQuillMock();
    const module = new FileDrop(quill);
    module.insert([
      { type: 'other', url: 'https://example.com/a.pdf', name: 'a.pdf' },
      { type: 'image', src: 'https://example.com/i.png' },
      { type: 'video', src: 'https://example.com/v.mp4' },
    ]);
    expect(quill.calls.map((c) => c[0])).toEqual([
      'insertEmbed',
      'setSelection',
      'updateContents',
      'setSelection',
      'updateContents',
      'setSelection',
    ]);
    expect(quill.calls.find((c) => c[0] === 'insertEmbed')?.[2]).toBe('myVideo');
    expect(quill.calls.filter((c) => c[0] === 'updateContents')[0][1]).toEqual(
      expect.arrayContaining([expect.objectContaining({ insert: { myImage: expect.any(Object) } })]),
    );
    expect(quill.calls.filter((c) => c[0] === 'updateContents')[1][1]).toEqual(
      expect.arrayContaining([expect.objectContaining({ insert: '[文件] a.pdf' })]),
    );
    module.destroy();
  });

  it('uses the configured attachment prefix for dropped attachments', () => {
    const quill = createQuillMock();
    const module = new FileDrop(quill, { attachmentPrefix: '[File] ' });
    module.insert({ type: 'other', url: 'https://example.com/a.pdf', name: 'a.pdf' });
    expect(quill.calls.filter((c) => c[0] === 'updateContents')[0][1]).toEqual(
      expect.arrayContaining([expect.objectContaining({ insert: '[File] a.pdf' })]),
    );
    module.destroy();
  });

  it('calls customDropFile on drop', () => {
    const quill = createQuillMock();
    const customDropFile = vi.fn();
    const module = new FileDrop(quill, { customDropFile });
    const event = createDropEvent();
    quill.root.dispatchEvent(event);
    expect(customDropFile).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    module.destroy();
  });
});

describe('ImageDrop', () => {
  it('uses customDropImage when provided', () => {
    const quill = createQuillMock();
    const customDropImage = vi.fn();
    const module = new ImageDrop(quill, { customDropImage });
    quill.root.dispatchEvent(createDropEvent());
    expect(customDropImage).toHaveBeenCalledTimes(1);
    module.destroy();
  });

  it('inserts image embeds via the callback', () => {
    const quill = createQuillMock();
    const module = new ImageDrop(quill);
    module.insert({ src: 'data:image/png;base64,xxx' });
    expect(quill.calls).toEqual([
      ['insertEmbed', 0, 'myImage', { src: 'data:image/png;base64,xxx' }],
      ['setSelection', 1],
    ]);
    module.destroy();
  });
});

describe('PlainClipboard', () => {
  it('is constructible with pastePlainText option', () => {
    const quill = createQuillMock();
    const instance = new PlainClipboard(quill, { pastePlainText: true });
    expect(instance.options.pastePlainText).toBe(true);
  });
});
