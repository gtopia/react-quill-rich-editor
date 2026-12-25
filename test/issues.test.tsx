import { createRef } from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import RichEditor from '../src';
import type { RichEditorRef } from '../src';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('toolbar interaction fixes', () => {
  it('keeps the unified React SVG icons instead of Quill snow defaults', () => {
    const { container } = render(<RichEditor />);
    const actions = [...container.querySelectorAll<HTMLElement>('.rich-editor-action')].filter((el) =>
      el.querySelector('svg'),
    );
    expect(actions.length).toBeGreaterThan(10);
    for (const action of actions) {
      const svg = action.querySelector('svg')!;
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg.getAttribute('width')).toBe('18');
      expect(svg.getAttribute('height')).toBe('18');
      expect(svg.querySelector('.ql-stroke, .ql-fill')).toBeNull();
    }
  });

  it('inserts an emoji when the editor has lost focus', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(<RichEditor ref={ref} defaultValue="<p>Hello</p>" />);
    const quill = ref.current!.getEditor();
    quill.setSelection(5, 0);

    // Simulate the browser blurring the editor when the toolbar popover is clicked.
    const baseGetSelection = quill.getSelection.bind(quill);
    vi.spyOn(quill, 'getSelection').mockImplementation((...args: unknown[]) =>
      args[0] ? baseGetSelection() : null,
    );

    fireEvent.click(container.querySelector('[aria-label="插入表情"]') as HTMLElement);
    const firstEmoji = document.querySelector('[data-emoji]') as HTMLElement;
    expect(firstEmoji?.textContent).toBe('😂');
    fireEvent.click(firstEmoji);

    expect(quill.root.textContent).toContain('Hello😂');
    const ops = quill.getContents().ops ?? [];
    expect(ops.some((op) => typeof op.insert === 'string' && op.insert.includes('😂'))).toBe(true);
    expect(ops.every((op) => typeof op.insert === 'string')).toBe(true);
  });

  it('closes the image modal after a local image is inserted', () => {
    const ref = createRef<RichEditorRef>();
    const customInsertImage = vi.fn((cb: (info: any) => void) => {
      cb({ src: 'data:image/png;base64,iVBORw0KGgo=', width: 12, height: 12 });
    });
    const { container } = render(<RichEditor ref={ref} customInsertImage={customInsertImage} />);
    ref.current?.focus();

    fireEvent.click(container.querySelector('button.ql-image') as HTMLElement);
    expect(document.querySelector('.rich-editor-image-modal')).toBeInTheDocument();

    fireEvent.click(screen.getByText('选择本地图片'));
    expect(customInsertImage).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.rich-editor-image-modal')).not.toBeInTheDocument();
    expect(ref.current?.getEditor().root.querySelector('img')).toBeInTheDocument();
  });

  it('closes the video modal after a local video is inserted', () => {
    const ref = createRef<RichEditorRef>();
    const customInsertVideo = vi.fn((cb: (info: any) => void) => {
      cb({ src: 'https://example.com/video.mp4' });
    });
    const { container } = render(
      <RichEditor ref={ref} customInsertVideo={customInsertVideo} toolbar={[['video']]} />,
    );
    ref.current?.focus();

    fireEvent.click(container.querySelector('button.ql-video') as HTMLElement);
    expect(document.querySelector('.rich-editor-video-modal')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('本地视频'));
    fireEvent.click(screen.getByText('选择本地视频'));
    expect(customInsertVideo).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.rich-editor-video-modal')).not.toBeInTheDocument();
  });

  it('closes the attachment modal after local files are inserted', () => {
    const ref = createRef<RichEditorRef>();
    const customInsertAttachment = vi.fn((cb: (info: any) => void) => {
      cb({ url: 'https://example.com/a.pdf', name: 'a.pdf' });
    });
    const { container } = render(
      <RichEditor ref={ref} customInsertAttachment={customInsertAttachment} toolbar={[['attachment']]} />,
    );
    ref.current?.focus();

    fireEvent.click(container.querySelector('button.ql-attachment') as HTMLElement);
    expect(document.querySelector('.rich-editor-attachment-modal')).toBeInTheDocument();

    fireEvent.click(screen.getByText('选择本地文件'));
    expect(customInsertAttachment).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.rich-editor-attachment-modal')).not.toBeInTheDocument();
    expect(ref.current?.getEditor().root.textContent).toContain('a.pdf');
  });
});

describe('popover and modal close behavior', () => {
  it('closes the emoji popover after inserting a built-in emoji', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(<RichEditor ref={ref} defaultValue="<p>Hi</p>" />);
    ref.current!.getEditor().setSelection(2, 0);

    fireEvent.click(container.querySelector('[aria-label="插入表情"]') as HTMLElement);
    expect(document.querySelector('.rich-editor-emoji-popover')).toBeInTheDocument();

    fireEvent.click(document.querySelector('[data-emoji]') as HTMLElement);
    expect(document.querySelector('.rich-editor-emoji-popover')).not.toBeInTheDocument();
    expect(ref.current?.getEditor().root.textContent).toContain('Hi😂');
  });

  it('closes the emoji popover after inserting a custom image emoji', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(
      <RichEditor
        ref={ref}
        customEmoji={[{ name: '自定义', data: [{ title: '点赞', url: 'https://example.com/like.png' }] }]}
      />,
    );
    ref.current?.focus();

    fireEvent.click(container.querySelector('[aria-label="插入表情"]') as HTMLElement);
    fireEvent.click(screen.getByRole('tab', { name: '自定义' }));
    expect(document.querySelector('.rich-editor-emoji-popover')).toBeInTheDocument();

    fireEvent.click(document.querySelector('[data-emoji]') as HTMLElement);
    expect(document.querySelector('.rich-editor-emoji-popover')).not.toBeInTheDocument();
    expect(ref.current?.getEditor().root.querySelector('img')).toBeInTheDocument();
  });

  it('keeps toolbar popovers mutually exclusive', () => {
    const { container } = render(<RichEditor />);
    fireEvent.click(container.querySelector('[aria-label="插入表情"]') as HTMLElement);
    expect(document.querySelector('.rich-editor-emoji-popover')).toBeInTheDocument();

    fireEvent.click(container.querySelector('[aria-label="文字颜色"]') as HTMLElement);
    expect(document.querySelector('.rich-editor-emoji-popover')).not.toBeInTheDocument();
    expect(document.querySelector('.rich-editor-color-popover')).toBeInTheDocument();
  });

  it('keeps the emoji popover open while searching and closes it on selection', () => {
    const { container } = render(<RichEditor />);
    fireEvent.click(container.querySelector('[aria-label="插入表情"]') as HTMLElement);

    const search = document.querySelector('.rich-editor-emoji-search input') as HTMLInputElement;
    fireEvent.change(search, { target: { value: '奶茶' } });
    expect(document.querySelector('.rich-editor-emoji-popover')).toBeInTheDocument();

    fireEvent.click(document.querySelector('.rich-editor-emoji-clear') as HTMLElement);
    expect(search.value).toBe('');
    expect(document.querySelector('.rich-editor-emoji-popover')).toBeInTheDocument();

    fireEvent.click(document.querySelector('[data-emoji]') as HTMLElement);
    expect(document.querySelector('.rich-editor-emoji-popover')).not.toBeInTheDocument();
  });

  it('closes color, background and size popovers after applying a selection', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(
      <RichEditor ref={ref} defaultValue="<p>Hello</p>" toolbar={[['color', 'background', 'size']]} />,
    );
    const quill = ref.current!.getEditor();
    quill.setSelection(0, 5);

    fireEvent.click(container.querySelector('[aria-label="文字颜色"]') as HTMLElement);
    fireEvent.click(document.querySelector('.rich-editor-color-item') as HTMLElement);
    expect(document.querySelector('.rich-editor-color-popover')).not.toBeInTheDocument();
    expect(quill.root.innerHTML).toContain('color:');

    fireEvent.click(container.querySelector('[aria-label="背景色"]') as HTMLElement);
    fireEvent.click(document.querySelector('.rich-editor-background-item') as HTMLElement);
    expect(document.querySelector('.rich-editor-background-popover')).not.toBeInTheDocument();
    expect(quill.root.innerHTML).toContain('background-color:');

    fireEvent.click(container.querySelector('[aria-label="文字大小"]') as HTMLElement);
    fireEvent.click(document.querySelector('.rich-editor-size-popover .rich-editor-option-item') as HTMLElement);
    expect(document.querySelector('.rich-editor-size-popover')).not.toBeInTheDocument();
    expect(quill.root.innerHTML).toContain('font-size:');
  });

  it('closes the custom insert-value popover and places the caret after inserted text', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(
      <RichEditor
        ref={ref}
        defaultValue="<p>Hello</p>"
        toolbar={[['customVar']]}
        customInsertValue={{ customVar: { title: '变量', option: [{ title: '姓名', value: '张三' }] } }}
      />,
    );
    const quill = ref.current!.getEditor();
    quill.setSelection(5, 0);

    fireEvent.click(container.querySelector('.rich-editor-popover-trigger') as HTMLElement);
    expect(document.querySelector('.rich-editor-insert-value-popover')).toBeInTheDocument();

    fireEvent.click(document.querySelector('[data-insert-value]') as HTMLElement);
    expect(document.querySelector('.rich-editor-insert-value-popover')).not.toBeInTheDocument();
    expect(quill.getText()).toBe('Hello张三\n');
    expect(quill.getSelection()).toEqual({ index: 7, length: 0 });
  });

  it('clears the saved range when the link modal is canceled', () => {
    const ref = createRef<RichEditorRef>();
    const pending: { insert: ((info: any) => void) | null } = { insert: null };
    const customInsertImage = vi.fn((cb: (info: any) => void) => {
      pending.insert = cb;
    });
    const { container } = render(
      <RichEditor
        ref={ref}
        defaultValue="<p>ABCDE</p>"
        customInsertImage={customInsertImage}
      />,
    );
    const quill = ref.current!.getEditor();
    quill.setSelection(1, 3);

    fireEvent.click(container.querySelector('button.ql-link') as HTMLElement);
    expect(document.querySelector('.rich-editor-link-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByText('取消'));
    expect(document.querySelector('.rich-editor-link-modal')).not.toBeInTheDocument();

    // Simulate moving the caret elsewhere after canceling the link dialog.
    quill.setSelection(5, 0);
    fireEvent.click(container.querySelector('button.ql-image') as HTMLElement);
    fireEvent.click(screen.getByText('选择本地图片'));
    expect(document.querySelector('.rich-editor-image-modal')).not.toBeInTheDocument();
    expect(customInsertImage).toHaveBeenCalledTimes(1);

    act(() => {
      pending.insert?.({ src: 'https://example.com/a.png', width: 10, height: 10 });
    });
    expect(quill.root.textContent?.replace(/\ufeff/g, '')).toBe('ABCDE');
    expect(quill.root.querySelector('img')).toBeInTheDocument();
  });

  it('closes the custom chooser modal immediately and supports asynchronous insertion', () => {
    const ref = createRef<RichEditorRef>();
    const pending: { insert: ((info: any) => void) | null } = { insert: null };
    const customInsertImage = vi.fn((cb: (info: any) => void) => {
      pending.insert = cb;
    });
    const { container } = render(<RichEditor ref={ref} customInsertImage={customInsertImage} />);
    ref.current?.focus();

    fireEvent.click(container.querySelector('button.ql-image') as HTMLElement);
    expect(document.querySelector('.rich-editor-image-modal')).toBeInTheDocument();

    fireEvent.click(screen.getByText('选择本地图片'));
    expect(document.querySelector('.rich-editor-image-modal')).not.toBeInTheDocument();

    act(() => {
      pending.insert?.({ src: 'https://example.com/async.png', width: 10, height: 10 });
    });
    expect(ref.current?.getEditor().root.querySelector('img')?.getAttribute('src')).toBe(
      'https://example.com/async.png',
    );
  });

  it('resets the video source tab to the default local source', () => {
    const ref = createRef<RichEditorRef>();
    const customInsertVideo = vi.fn((cb: (info: any) => void) => {
      cb({ src: 'https://example.com/demo.mp4' });
    });
    const { container } = render(
      <RichEditor ref={ref} customInsertVideo={customInsertVideo} toolbar={[['video']]} />,
    );
    ref.current?.focus();

    fireEvent.click(container.querySelector('button.ql-video') as HTMLElement);
    fireEvent.click(screen.getByLabelText('视频链接'));
    expect((screen.getByLabelText('视频链接') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByLabelText('本地视频'));
    fireEvent.click(screen.getByText('选择本地视频'));
    expect(document.querySelector('.rich-editor-video-modal')).not.toBeInTheDocument();

    fireEvent.click(container.querySelector('button.ql-video') as HTMLElement);
    expect((screen.getByLabelText('本地视频') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('视频链接') as HTMLInputElement).checked).toBe(false);
  });

  it('inserts a local attachment via Data URL without a custom handler', async () => {
    const ref = createRef<RichEditorRef>();
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    const { container } = render(<RichEditor ref={ref} toolbar={[['attachment']]} />);
    ref.current?.focus();

    fireEvent.click(container.querySelector('button.ql-attachment') as HTMLElement);
    const button = screen.getByText('选择本地文件').closest('button')!;
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(document.querySelector('.rich-editor-attachment-modal')).not.toBeInTheDocument();
    expect(clickSpy).toHaveBeenCalled();

    const input = document.querySelector('input.rich-editor-hidden-file-input') as HTMLInputElement;
    expect(input).toBeTruthy();
    Object.defineProperty(input, 'files', {
      value: [new File(['hello'], 'notes.txt', { type: 'text/plain' })],
      configurable: true,
    });
    fireEvent.change(input);

    await waitFor(() => {
      expect(ref.current?.getEditor().root.textContent).toContain('[文件] notes.txt');
    });
    expect(ref.current?.getEditor().root.innerHTML).toContain('data-ql-link-type="attachment"');
    expect(ref.current?.getEditor().root.innerHTML).toContain('data:text/plain;base64,');
  });

  it('offers both local video and video link and inserts a local video via Data URL', async () => {
    const ref = createRef<RichEditorRef>();
    vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    const { container } = render(<RichEditor ref={ref} toolbar={[['video']]} />);
    ref.current?.focus();

    fireEvent.click(container.querySelector('button.ql-video') as HTMLElement);
    expect(screen.getByLabelText('本地视频')).toBeInTheDocument();
    expect(screen.getByLabelText('视频链接')).toBeInTheDocument();
    expect((screen.getByLabelText('本地视频') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('视频链接') as HTMLInputElement).checked).toBe(false);

    fireEvent.click(screen.getByText('选择本地视频'));
    expect(document.querySelector('.rich-editor-video-modal')).not.toBeInTheDocument();

    const input = document.querySelector('input.rich-editor-hidden-file-input') as HTMLInputElement;
    expect(input.accept).toContain('video/mp4');
    Object.defineProperty(input, 'files', {
      value: [new File(['fake-video'], 'demo.mp4', { type: 'video/mp4' })],
      configurable: true,
    });
    fireEvent.change(input);

    await waitFor(() => {
      expect(ref.current?.getEditor().root.querySelector('video')?.getAttribute('src')).toContain(
        'data:video/mp4;base64,',
      );
    });
  });

  it('offers both local image and image link and inserts an image URL', async () => {
    const ref = createRef<RichEditorRef>();
    const originalCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(((tag: string, options?: ElementCreationOptions) => {
      const el = originalCreate(tag, options);
      if (tag === 'img') {
        Object.defineProperties(el, {
          naturalWidth: { value: 120 },
          naturalHeight: { value: 80 },
        });
        queueMicrotask(() => (el as HTMLImageElement).onload?.(new Event('load')));
      }
      return el;
    }) as typeof document.createElement);

    const { container } = render(<RichEditor ref={ref} toolbar={[['image']]} />);
    ref.current?.focus();

    fireEvent.click(container.querySelector('button.ql-image') as HTMLElement);
    expect((screen.getByLabelText('本地图片') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('图片链接') as HTMLInputElement).checked).toBe(false);

    fireEvent.click(screen.getByLabelText('图片链接'));
    const input = document.querySelector('.rich-editor-image-url-input') as HTMLInputElement;
    expect(input).toHaveAccessibleName('请输入图片链接URL');
    fireEvent.change(input, { target: { value: 'https://example.com/pic.png' } });
    fireEvent.click(screen.getByText('确定'));

    expect(document.querySelector('.rich-editor-image-modal')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(ref.current?.getEditor().root.querySelector('img')?.getAttribute('src')).toBe(
        'https://example.com/pic.png',
      );
    });
  });

  it('validates image link URLs before submitting', () => {
    const onError = vi.fn();
    const { container } = render(<RichEditor toolbar={[['image']]} onError={onError} />);
    fireEvent.click(container.querySelector('button.ql-image') as HTMLElement);
    fireEvent.click(screen.getByLabelText('图片链接'));

    const input = document.querySelector('.rich-editor-image-url-input') as HTMLInputElement;
    fireEvent.click(screen.getByText('确定'));
    expect(onError).toHaveBeenLastCalledWith('图片链接URL不得为空');
    expect(document.querySelector('.rich-editor-image-modal')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'not-a-url' } });
    fireEvent.click(screen.getByText('确定'));
    expect(onError).toHaveBeenLastCalledWith('图片链接URL格式错误');

    fireEvent.change(input, { target: { value: `https://example.com/${'a'.repeat(1000)}` } });
    fireEvent.click(screen.getByText('确定'));
    expect(onError).toHaveBeenLastCalledWith('图片链接不得超过1000个字');
  });

  it('supports Quill header, font, inline code and text direction formats', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(
      <RichEditor
        ref={ref}
        defaultValue="<p>Hello</p>"
        toolbar={[[{ header: ['1', '2'] }], ['font'], ['code'], [{ direction: 'rtl' }]]}
      />,
    );
    const quill = ref.current!.getEditor();
    quill.setSelection(0, 5);

    fireEvent.click(container.querySelector('[aria-label="标题"]') as HTMLElement);
    fireEvent.click(document.querySelector('[data-header="2"]') as HTMLElement);
    expect(document.querySelector('.rich-editor-header-popover')).not.toBeInTheDocument();
    expect(quill.root.innerHTML).toContain('<h2');

    quill.setSelection(0, 5);
    fireEvent.click(container.querySelector('[aria-label="字体"]') as HTMLElement);
    fireEvent.click(document.querySelector('[data-font="serif"]') as HTMLElement);
    expect(document.querySelector('.rich-editor-font-popover')).not.toBeInTheDocument();
    expect(quill.root.innerHTML).toContain('ql-font-serif');

    quill.setSelection(0, 5);
    fireEvent.click(container.querySelector('button.ql-code') as HTMLElement);
    expect(quill.getFormat(0, 5).code).toBe(true);

    quill.setSelection(0, 5);
    fireEvent.click(container.querySelector('button.ql-direction') as HTMLElement);
    expect(quill.getFormat(0, 5).direction).toBe('rtl');
  });

  it('highlights the active heading option and can reset to normal text', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(
      <RichEditor
        ref={ref}
        defaultValue="<p>Hello</p>"
        toolbar={[[{ header: ['1', '2', '3'] }]]}
      />,
    );
    const quill = ref.current!.getEditor();
    quill.setSelection(0, 5);

    fireEvent.click(container.querySelector('[aria-label="标题"]') as HTMLElement);
    expect(document.querySelector('[data-header=""]')?.textContent).toBe('正文');
    expect(document.querySelector('[data-header=""]')).toHaveClass('active');

    fireEvent.click(document.querySelector('[data-header="2"]') as HTMLElement);
    expect(quill.root.innerHTML).toContain('<h2');

    quill.setSelection(0, 5);
    fireEvent.click(container.querySelector('[aria-label="标题"]') as HTMLElement);
    expect(document.querySelector('[data-header="2"]')).toHaveClass('active');

    fireEvent.click(document.querySelector('[data-header=""]') as HTMLElement);
    expect(quill.root.innerHTML).not.toContain('<h2');
    expect(quill.getFormat(0, 5).header).toBeFalsy();
  });

  it('shares the same active option highlight across size, color and background pickers', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(
      <RichEditor
        ref={ref}
        defaultValue="<p>Hello</p>"
        toolbar={[[{ header: ['1', '2'] }], ['font'], ['size'], ['color'], ['background']]}
      />,
    );
    const quill = ref.current!.getEditor();
    quill.setSelection(0, 5);

    // Size uses the same option-item list and active highlight as heading and font.
    fireEvent.click(container.querySelector('[aria-label="文字大小"]') as HTMLElement);
    expect(document.querySelector('.rich-editor-size-popover .rich-editor-option-list')).toBeInTheDocument();
    expect(document.querySelector('[data-size="14px"]')).toHaveClass('rich-editor-option-item', 'active');
    fireEvent.click(document.querySelector('[data-size="18px"]') as HTMLElement);
    expect(quill.getFormat(0, 5).customAttr).toEqual({ fontSize: '18px' });

    quill.setSelection(0, 5);
    fireEvent.click(container.querySelector('[aria-label="文字大小"]') as HTMLElement);
    expect(document.querySelector('[data-size="18px"]')).toHaveClass('active');
    fireEvent.click(document.querySelector('[data-size="18px"]') as HTMLElement);

    // Text color highlights the active swatch with the same tinted active cell.
    quill.setSelection(0, 5);
    fireEvent.click(container.querySelector('[aria-label="文字颜色"]') as HTMLElement);
    fireEvent.click(document.querySelector('[data-color="#E53333"]') as HTMLElement);
    expect(String(quill.getFormat(0, 5).color).toLowerCase()).toBe('#e53333');

    quill.setSelection(0, 5);
    fireEvent.click(container.querySelector('[aria-label="文字颜色"]') as HTMLElement);
    expect(document.querySelector('[data-color="#E53333"]')).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelectorAll('.rich-editor-color-popover .rich-editor-color-cell.active')).toHaveLength(1);
    fireEvent.click(document.querySelector('[data-color="#E53333"]') as HTMLElement);

    // Background color follows the same rule.
    quill.setSelection(0, 5);
    fireEvent.click(container.querySelector('[aria-label="背景色"]') as HTMLElement);
    fireEvent.click(document.querySelector('.rich-editor-background-popover [data-color="#337FE5"]') as HTMLElement);
    expect(String(quill.getFormat(0, 5).background).toLowerCase()).toBe('#337fe5');

    quill.setSelection(0, 5);
    fireEvent.click(container.querySelector('[aria-label="背景色"]') as HTMLElement);
    expect(document.querySelector('.rich-editor-background-popover [data-color="#337FE5"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(document.querySelectorAll('.rich-editor-background-popover .rich-editor-color-cell.active')).toHaveLength(1);
  });

  it('does not duplicate the custom link tooltip with a native title', () => {
    const { container } = render(
      <RichEditor
        toolbar={[['customLink']]}
        customLink={{ customLink: { title: '跳转到示例', url: 'https://example.com' } }}
      />,
    );
    const button = container.querySelector('button.ql-customLinkEntry') as HTMLElement;
    expect(button).toHaveAttribute('aria-label', '跳转到示例');
    expect(button).not.toHaveAttribute('title');
  });

  it('keeps open-state highlighting and panel styling consistent across all dropdown actions', () => {
    const { container } = render(
      <RichEditor
        defaultValue="<p>Hello</p>"
        toolbar={[
          ['color', 'background', 'size', 'emoji'],
          [{ header: ['1', '2'] }],
          ['font'],
          ['customVar'],
        ]}
        customInsertValue={{
          customVar: {
            title: '变量',
            showSearch: true,
            option: [{ title: '姓名', value: '张三' }],
          },
        }}
      />,
    );

    const triggers: [string, string][] = [
      ['文字颜色', '.rich-editor-color-popover'],
      ['背景色', '.rich-editor-background-popover'],
      ['文字大小', '.rich-editor-size-popover'],
      ['插入表情', '.rich-editor-emoji-popover'],
      ['标题', '.rich-editor-header-popover'],
      ['字体', '.rich-editor-font-popover'],
      ['变量', '.rich-editor-insert-value-popover'],
    ];

    for (const [label, popover] of triggers) {
      const action = container.querySelector(`button[aria-label="${label}"]`) as HTMLElement;
      expect(action).toBeInTheDocument();
      expect(action).toHaveAttribute('type', 'button');
      expect(action).not.toHaveClass('open');

      fireEvent.click(action);
      expect(document.querySelector(popover)).toBeInTheDocument();
      expect(action).toHaveClass('open');

      fireEvent.click(action);
      expect(document.querySelector(popover)).not.toBeInTheDocument();
      expect(action).not.toHaveClass('open');
    }

    fireEvent.click(container.querySelector('button[aria-label="插入表情"]') as HTMLElement);
    expect(document.querySelector('.rich-editor-emoji-popover .rich-editor-search input')).toBeInTheDocument();
    fireEvent.click(container.querySelector('button[aria-label="插入表情"]') as HTMLElement);

    fireEvent.click(container.querySelector('button[aria-label="变量"]') as HTMLElement);
    expect(document.querySelector('.rich-editor-insert-value-popover .rich-editor-search input')).toBeInTheDocument();
    expect(document.querySelector('.rich-editor-insert-value-popover .rich-editor-option-item')).toBeInTheDocument();
  });
});

describe('third-party license notice', () => {
  it('ships the BSD-3-Clause notice for Quill and includes it in the package files', () => {
    const root = process.cwd();
    const notice = readFileSync(join(root, 'THIRD_PARTY_LICENSES.md'), 'utf8');
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    const quillLicense = readFileSync(join(root, 'node_modules/quill/LICENSE'), 'utf8');

    expect(notice).toContain('BSD-3-Clause');
    expect(notice).toContain('Copyright (c) 2014, Jason Chen');
    expect(notice).toContain('Copyright (c) 2013, salesforce.com');
    expect(notice).toContain('Neither the name of the copyright holder nor the names of its');
    expect(notice).toContain(quillLicense.trim());
    expect(pkg.files).toContain('THIRD_PARTY_LICENSES.md');
  });

  it('ships the MIT notice for the bundled @floating-ui packages', () => {
    const root = process.cwd();
    const notice = readFileSync(join(root, 'THIRD_PARTY_LICENSES.md'), 'utf8');
    const floatingLicense = readFileSync(join(root, 'node_modules/@floating-ui/react/LICENSE'), 'utf8');

    expect(notice).toContain('@floating-ui/react');
    expect(notice).toContain('@floating-ui/dom');
    expect(notice).toContain(floatingLicense.trim());
  });
});
