import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { RangeStatic as QuillRange, Sources } from 'quill';
import LinkBlot from '../formats/link';
import type { RichEditorLocale } from '../locale';
import { makeUnprivilegedEditor, type QuillInstance } from '../quill/mixin';
import type { UnprivilegedEditor } from '../types';
import { useLatest } from '../utils/useLatest';

export interface LinkTooltipOptions {
  rootRef: RefObject<HTMLDivElement | null>;
  getEditor: () => QuillInstance;
  locale: RichEditorLocale;
  onSelectionChange?: (range: QuillRange | null, source: Sources, editor: UnprivilegedEditor) => void;
  onBlur?: (range: QuillRange | null, source: Sources, editor: UnprivilegedEditor) => void;
  onEditLink: (value?: string, fromAction?: boolean) => void;
}

/** Manages Quill's native link tooltip, format painter and root-level event delegation. */
export function useLinkTooltip({
  rootRef,
  getEditor,
  locale,
  onSelectionChange,
  onBlur,
  onEditLink,
}: LinkTooltipOptions) {
  const [formatPainterActive, setFormatPainterActive] = useState(false);
  const prevSelectionFormatRef = useRef<Record<string, any> | null>(null);
  const linkRangeRef = useRef<QuillRange | null>(null);
  const callbacksRef = useLatest({ onSelectionChange, onBlur, onEditLink });

  const syncTooltipAttributes = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const tooltip = root.querySelector('.ql-snow .ql-tooltip');
    tooltip?.setAttribute('data-before-content', locale.accessLink);
    tooltip?.querySelector('a.ql-action')?.setAttribute('data-after-content', locale.edit);
    tooltip?.querySelector('a.ql-remove')?.setAttribute('data-before-content', locale.deleteText);
  }, [locale.accessLink, locale.deleteText, locale.edit, rootRef]);

  const handleSelectionChange = useCallback(
    (nextSelection: QuillRange | null, source: Sources, editor: UnprivilegedEditor) => {
      callbacksRef.current.onSelectionChange?.(nextSelection, source, editor);
      const quill = getEditor();
      if (!quill) return;

      // Format painter: apply saved formats to the newly selected range.
      if (prevSelectionFormatRef.current && nextSelection) {
        quill.removeFormat(nextSelection.index, nextSelection.length);
        Object.keys(prevSelectionFormatRef.current).forEach((name) => {
          quill.format(name, prevSelectionFormatRef.current![name]);
        });
        prevSelectionFormatRef.current = null;
        setFormatPainterActive(false);
      }

      const tooltip = quill.theme?.tooltip;
      if (!tooltip) return;

      if (nextSelection && nextSelection.length === 0 && source === 'user') {
        const [link, offset] = quill.scroll.descendant(LinkBlot, nextSelection.index);
        if (link != null) {
          if (link.domNode.dataset.qlLinkType === 'attachment') return;
          const linkRange = { index: nextSelection.index - offset, length: link.length() };
          tooltip.linkRange = linkRange;
          linkRangeRef.current = linkRange;
          const preview = LinkBlot.formats(link.domNode).url;
          if (tooltip.preview) {
            tooltip.preview.textContent = preview;
            tooltip.preview.setAttribute('href', preview);
          }
          if (tooltip.root) {
            tooltip.root.classList.remove('ql-editing', 'ql-hidden', 'custom-hide');
            tooltip.root.classList.add('custom-show');
            const bounds = quill.getBounds(linkRange);
            if (bounds) {
              const left = bounds.left + bounds.width / 2 - tooltip.root.offsetWidth / 2;
              const top = bounds.bottom + quill.root.scrollTop;
              tooltip.root.style.left = `${left}px`;
              tooltip.root.style.top = `${top}px`;
              tooltip.root.classList.remove('ql-flip');
              const containerBounds = tooltip.boundsContainer.getBoundingClientRect();
              const rootBounds = tooltip.root.getBoundingClientRect();
              if (rootBounds.right > containerBounds.right) {
                tooltip.root.style.left = `${left + containerBounds.right - rootBounds.right - 15}px`;
              }
              if (rootBounds.left < containerBounds.left) {
                tooltip.root.style.left = `${left + containerBounds.left - rootBounds.left + 15}px`;
              }
              if (rootBounds.bottom > containerBounds.bottom) {
                const height = rootBounds.bottom - rootBounds.top;
                tooltip.root.style.top = `${top - (bounds.bottom - bounds.top + height)}px`;
                tooltip.root.classList.add('ql-flip');
              }
            }
          }
          syncTooltipAttributes();
          return;
        }
      }
      if (tooltip.root) {
        tooltip.root.classList.remove('custom-show');
        tooltip.root.classList.add('ql-hidden', 'custom-hide');
      }
    },
    [callbacksRef, getEditor, syncTooltipAttributes],
  );

  // Native blur, link tooltip edit/remove and locale attributes via event delegation.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const handleBlur = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.classList?.contains('ql-editor')) return;
      const quill = getEditor();
      if (quill) {
        callbacksRef.current.onBlur?.(quill.getSelection(), 'user', makeUnprivilegedEditor(quill));
      }
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const quill = getEditor();
      if (!quill) return;
      const tooltip = quill.theme?.tooltip;
      const activeRange = linkRangeRef.current ?? tooltip?.linkRange;
      if (target.closest('a.ql-action')) {
        if (tooltip && activeRange != null) {
          tooltip.linkRange = activeRange;
          quill.setSelection(activeRange);
          callbacksRef.current.onEditLink(tooltip.preview?.getAttribute('href') ?? undefined, true);
        }
        event.preventDefault();
      } else if (target.closest('a.ql-remove')) {
        if (tooltip && activeRange != null) {
          tooltip.linkRange = activeRange;
          quill.formatText(activeRange, 'link', false, 'user');
          quill.focus();
          delete tooltip.linkRange;
          linkRangeRef.current = null;
        }
        event.preventDefault();
      }
    };

    root.addEventListener('blur', handleBlur, true);
    root.addEventListener('click', handleClick);
    syncTooltipAttributes();
    return () => {
      root.removeEventListener('blur', handleBlur, true);
      root.removeEventListener('click', handleClick);
    };
  }, [callbacksRef, getEditor, rootRef, syncTooltipAttributes]);

  const saveSelectionFormat = useCallback(() => {
    const quill = getEditor();
    if (!quill) return;
    prevSelectionFormatRef.current = quill.getFormat();
    setFormatPainterActive(true);
  }, [getEditor]);

  const unsaveSelectionFormat = useCallback(() => {
    prevSelectionFormatRef.current = null;
    setFormatPainterActive(false);
  }, []);

  return { formatPainterActive, handleSelectionChange, saveSelectionFormat, unsaveSelectionFormat };
}
