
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
