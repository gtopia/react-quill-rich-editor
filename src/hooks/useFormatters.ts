import { useCallback } from 'react';
import { DEFAULT_FONT_SIZE } from '../constants';
import type { EditorEngine } from '../core/editorEngine';

/** Formatting helpers wired to the toolbar color, background and size pickers. */
export function useFormatters(getEditor: () => EditorEngine) {
  const applyFormat = useCallback(
    (name: string, value: unknown) => {
      const quill = getEditor();
      quill?.format(name, value);
      quill?.focus();
    },
    [getEditor],
  );

  const formatColor = useCallback((color: string) => applyFormat('color', color), [applyFormat]);
  const formatBackground = useCallback((color: string) => applyFormat('background', color), [applyFormat]);
  const formatFontSize = useCallback((size: string) => applyFormat('customAttr', { fontSize: size }), [applyFormat]);
  const formatHeader = useCallback((header: string) => applyFormat('header', header || false), [applyFormat]);
  const formatFont = useCallback((font: string) => applyFormat('font', font || false), [applyFormat]);

  const getCurrentFormat = useCallback(
    (name: 'header' | 'font'): string => {
      const value = getEditor()?.getFormat()?.[name];
      // Quill returns numeric values for header (e.g. 2 for <h2>), so normalize to string.
      if (value == null || value === false) return '';
      return String(value);
    },
    [getEditor],
  );
  const getCurrentHeader = useCallback(() => getCurrentFormat('header'), [getCurrentFormat]);
  const getCurrentFont = useCallback(() => getCurrentFormat('font'), [getCurrentFormat]);

  const getCurrentSize = useCallback((): string | null => {
    const quill = getEditor();
    if (!quill) return null;
    const formats = quill.getFormat();
    const customAttr = formats?.customAttr;
    if (!customAttr) return DEFAULT_FONT_SIZE;
    if (Array.isArray(customAttr)) {
      if (!customAttr.length) return DEFAULT_FONT_SIZE;
      const first = customAttr[0]?.fontSize;
      return customAttr.every((item: any) => item?.fontSize === first) ? first : null;
    }
    if (typeof customAttr === 'object') return customAttr.fontSize || DEFAULT_FONT_SIZE;
    return null;
  }, [getEditor]);

  return {
    formatColor,
    formatBackground,
    formatFontSize,
    formatHeader,
    formatFont,
    getCurrentSize,
    getCurrentHeader,
    getCurrentFont,
  };
}
