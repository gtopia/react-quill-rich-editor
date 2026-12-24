import { createRef } from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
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
    expect(firstEmoji?.textContent).toBe('🥰');
    fireEvent.click(firstEmoji);

    expect(quill.root.querySelector('span.portrait_icon')).toBeNull();
    expect(quill.root.textContent).toContain('Hello🥰');
    const ops: Array<{ insert: unknown }> = quill.getContents().ops ?? [];
    expect(ops.some((op) => typeof op.insert === 'string' && op.insert.includes('🥰'))).toBe(true);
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
