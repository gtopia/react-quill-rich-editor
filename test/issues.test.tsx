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
