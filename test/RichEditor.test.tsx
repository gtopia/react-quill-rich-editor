import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import RichEditor from '../src';
import type { RichEditorRef } from '../src';
import { enUS } from '../src/locale';

describe('<RichEditor />', () => {
  it('renders the toolbar, Quill editor and exposes editor methods', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(<RichEditor ref={ref} defaultValue="<p>Hello</p>" placeholder="Write here" />);

    expect(container.querySelector('.rich-editor')).toBeInTheDocument();
    expect(container.querySelector('.rich-editor-toolbar-container')).toBeInTheDocument();
    expect(container.querySelector('.rich-editor-body .ql-editor')).toBeInTheDocument();
    expect(ref.current?.getEditor()).toBeTruthy();
    expect(ref.current?.getEditor().root.innerHTML).toContain('Hello');
    expect(ref.current?.getEditor().root.getAttribute('data-placeholder')).toBe('Write here');
  });

  it('uses the supplied locale and supports custom prefixCls', () => {
    const { container } = render(<RichEditor locale={enUS} prefixCls="custom-prefix" />);
    expect(container.querySelector('.custom-prefix')).toBeInTheDocument();
    expect(container.querySelector('[data-placeholder="Enter content"]')).toBeInTheDocument();
  });

  it('converts <font> tags when supportFontTag is enabled', () => {
    const ref = createRef<RichEditorRef>();
    render(<RichEditor ref={ref} defaultValue={'<font color="#f00" size="3">Hi</font>'} supportFontTag />);
    expect(ref.current?.getEditor().root.innerHTML).toContain('font-size: 16px');
  });

  it('syncs controlled value updates', () => {
    const ref = createRef<RichEditorRef>();
    const { rerender } = render(<RichEditor ref={ref} value="<p>First</p>" />);
    expect(ref.current?.getEditor().root.innerHTML).toContain('First');

    rerender(<RichEditor ref={ref} value="<p>Second</p>" />);
    expect(ref.current?.getEditor().root.innerHTML).toContain('Second');
    expect(ref.current?.getEditor().root.innerHTML).not.toContain('First');
  });

  it('shows a loading overlay when loading is true', () => {
    const { container } = render(<RichEditor loading />);
    expect(container.querySelector('.rich-editor-spin')).toBeInTheDocument();
  });

  it('opens the link modal when the link toolbar button is clicked', () => {
    const onError = vi.fn();
    const { container } = render(<RichEditor onError={onError} />);
    const linkButton = container.querySelector('button.ql-link') as HTMLButtonElement;
    linkButton.click();
    expect(onError).toHaveBeenCalledWith('没有选中文本');
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('inserts a native Unicode emoji from the toolbar without external images', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(<RichEditor ref={ref} />);
    ref.current?.focus();
    const emojiButton = container.querySelector('[aria-label="插入表情"]') as HTMLElement;
    fireEvent.click(emojiButton);
    const firstEmoji = document.querySelector('[data-emoji]') as HTMLElement;
    expect(firstEmoji?.textContent).toBe('😂');
    fireEvent.click(firstEmoji);
    const editor = ref.current?.getEditor();
    expect(editor?.root.textContent).toContain('😂');
    expect(editor?.getContents().ops).toEqual([{ insert: '😂\n' }]);
    expect(editor?.root.querySelector('img')).toBeNull();
  });

  it('searches built-in emojis by Chinese alias and inserts plain Unicode', () => {
    const ref = createRef<RichEditorRef>();
    const { container } = render(<RichEditor ref={ref} />);
    ref.current?.focus();
    fireEvent.click(container.querySelector('[aria-label="插入表情"]') as HTMLElement);

    const search = document.querySelector('.rich-editor-emoji-search input') as HTMLInputElement;
    fireEvent.change(search, { target: { value: '奶茶' } });
    const results = [...document.querySelectorAll<HTMLElement>('[data-emoji]')];
    expect(results).toHaveLength(1);
    expect(results[0].textContent).toBe('🧋');

    fireEvent.click(results[0]);
    expect(ref.current?.getEditor().getContents().ops).toEqual([{ insert: '🧋\n' }]);
  });
});
