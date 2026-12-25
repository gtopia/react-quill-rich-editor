import { useCallback } from 'react';
import { DEFAULT_FONT_SIZE } from '../constants';
import type { EditorEngine } from '../core/editorEngine';

/** Normalize Quill color values (#RGB, #RRGGBB, rgb()) to lowercase #RRGGBB for palette matching. */
export function normalizeColor(value: unknown): string {
  if (typeof value !== 'string') return '';
  const raw = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(raw)) return raw;
  if (/^#[0-9a-f]{3}$/.test(raw)) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  }
  const rgb = raw.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgb) {
    return `#${rgb
      .slice(1, 4)
      .map((part) => Number(part).toString(16).padStart(2, '0'))
      .join('')}`;
  }
  return raw;
}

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
    (name: 'header' | 'font' | 'color' | 'background'): string => {
      const value = getEditor()?.getFormat()?.[name];
      // Quill returns numeric values for header (e.g. 2 for <h2>), so normalize to string.
      if (value == null || value === false) return '';
      if (name === 'color' || name === 'background') return normalizeColor(value);
      return String(value);
    },
    [getEditor],
  );
  const getCurrentHeader = useCallback(() => getCurrentFormat('header'), [getCurrentFormat]);
  const getCurrentFont = useCallback(() => getCurrentFormat('font'), [getCurrentFormat]);
  const getCurrentColor = useCallback(() => getCurrentFormat('color'), [getCurrentFormat]);
  const getCurrentBackground = useCallback(() => getCurrentFormat('background'), [getCurrentFormat]);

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
    getCurrentColor,
    getCurrentBackground,
  };
}
