import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import RichEditor from '../src';
import type { RichEditorRef } from '../src';
import { zhTW } from '../src/locale';

describe('editor flows after composition refactor', () => {
  it('submits a link from the link modal and resets the input prefix', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(<RichEditor ref={ref} defaultValue="<p>Hello</p>" />);
    const quill = ref.current!.getEditor();
    quill.setSelection(0, 5);

    fireEvent.click(container.querySelector('button.ql-link') as HTMLElement);
    const input = document.querySelector('#rich-editor-link-input') as HTMLInputElement;
    expect(input.value).toBe('https://');
    fireEvent.change(input, { target: { value: 'https://example.com/page' } });
    fireEvent.click(screen.getByText('确定'));

    expect(document.querySelector('.rich-editor-link-modal')).not.toBeInTheDocument();
    expect(quill.root.innerHTML).toContain('https://example.com/page');
    expect(quill.getSelection()).toEqual({ index: 0, length: 5 });

    quill.setSelection(0, 5);
    fireEvent.click(container.querySelector('button.ql-link') as HTMLElement);
    expect((document.querySelector('#rich-editor-link-input') as HTMLInputElement).value).toBe('https://');
  });

  it('keeps the link dialog input accessible without a redundant visible label', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(<RichEditor ref={ref} defaultValue="<p>Hello</p>" />);
    const quill = ref.current!.getEditor();
    quill.setSelection(0, 5);

    fireEvent.click(container.querySelector('button.ql-link') as HTMLElement);
    const modal = document.querySelector('.rich-editor-link-modal') as HTMLElement;
    const input = modal.querySelector('#rich-editor-link-input') as HTMLInputElement;

    expect(modal.querySelector('label')).toBeNull();
    expect(input).toHaveAccessibleName('超链接地址');
    expect(input).toHaveAttribute('placeholder', '超链接地址');
    expect(screen.getByRole('dialog')).toHaveAccessibleName('插入超链接');
  });

  it('opens the edit link dialog without a redundant label and keeps the existing URL', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(
      <RichEditor ref={ref} defaultValue='<p><a href="https://example.com">Hello</a></p>' />,
    );
    const quill = ref.current!.getEditor();
    act(() => {
      quill.setSelection(0, 0, 'user');
    });

    fireEvent.click(container.querySelector('a.ql-action') as HTMLElement);
    const modal = document.querySelector('.rich-editor-link-modal') as HTMLElement;
    const input = modal.querySelector('#rich-editor-link-input') as HTMLInputElement;

    expect(screen.getByRole('dialog')).toHaveAccessibleName('编辑超链接');
    expect(modal.querySelector('label')).toBeNull();
    expect(input.value).toBe('https://example.com');
    expect(input).toHaveAccessibleName('超链接地址');
  });

  it('submits a video URL from the video modal', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(<RichEditor ref={ref} toolbar={[['video']]} />);
    ref.current?.focus();

    fireEvent.click(container.querySelector('button.ql-video') as HTMLElement);
    fireEvent.click(screen.getByLabelText('视频链接'));
    const input = document.querySelector('.rich-editor-video-url-input') as HTMLInputElement;
    expect(input).toHaveAccessibleName('请输入视频链接URL');
    fireEvent.change(input, { target: { value: 'https://example.com/v.mp4' } });
    fireEvent.click(screen.getByText('确定'));

    expect(document.querySelector('.rich-editor-video-modal')).not.toBeInTheDocument();
    expect(ref.current?.getEditor().root.innerHTML).toContain('https://example.com/v.mp4');
  });

  it('applies saved formats to the next selection with the format painter', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(<RichEditor ref={ref} defaultValue="<p><strong>Hello</strong> world</p>" />);
    const quill = ref.current!.getEditor();
    const painter = container.querySelector('.ql-formatPainter') as HTMLElement;

    quill.setSelection(0, 5);
    fireEvent.click(painter);
    expect(painter.getAttribute('aria-pressed')).toBe('true');

    act(() => {
      quill.setSelection(6, 5);
    });
    expect(quill.getFormat(6, 5).bold).toBe(true);
    expect(painter.getAttribute('aria-pressed')).toBe('false');
  });

  it('forwards native blur to the onBlur callback', () => {
    const ref = createRef<RichEditorRef>();
    const onBlur = vi.fn();
    render(<RichEditor ref={ref} onBlur={onBlur} />);
    const quill = ref.current!.getEditor();

    fireEvent.blur(quill.root);
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onBlur.mock.calls[0][2].getHTML).toBeTypeOf('function');
  });

  it('wires locale-aware attachmentPrefix into the fileDrop module', () => {
    const ref = createRef<RichEditorRef>();
    const customDropFile = vi.fn();
    render(<RichEditor ref={ref} locale={zhTW} fileDrop customDropFile={customDropFile} />);
    const quill = ref.current!.getEditor();

    expect(quill.getModule('fileDrop').attachmentPrefix).toBe('[檔案] ');
    expect(quill.getModule('fileDrop').customDropFile).toBe(customDropFile);
  });

  it('recreates the engine on structural changes while keeping uncontrolled content', () => {
    const ref = createRef<RichEditorRef>();
    const { rerender } = render(<RichEditor ref={ref} defaultValue="<p>Hello</p>" />);
    const first = ref.current!.getEditor();
    first.insertText(first.getLength() - 1, ' world');

    rerender(<RichEditor ref={ref} defaultValue="<p>Hello</p>" pastePlainText />);
    const second = ref.current!.getEditor();

    expect(second).not.toBe(first);
    expect(second.root.textContent).toContain('Hello world');
    expect(second.getModule('clipboard').options.pastePlainText).toBe(true);
  });
});
