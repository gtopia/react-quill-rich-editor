import type { RangeStatic as QuillRange } from 'quill';
import { Quill } from './quill/mixin';
import LinkBlot from './formats/link';
import { DEFAULT_LINK_PREFIX } from './constants';
import type { RichEditorLocale } from './locale';
import type { CustomLinkConfig, InsertImageInfo, RichEditorProps } from './types';

export interface Context {
  props: RichEditorProps;
  locale: RichEditorLocale;
  getEditor: () => any;
  reportError: (message: string) => void;
  getCurRange: () => QuillRange | null;
  setCurRange: (range: QuillRange | null) => void;
  setShowLinkModal: (open: boolean) => void;
  setShowVideoModal: (open: boolean) => void;
  setShowImageModal: (open: boolean) => void;
  setShowAttachmentModal: (open: boolean) => void;
  setDefaultInputLink: (link: string) => void;
  setLinkModalTitle: (title: string) => void;
  pickLocalImage: () => void;
  pickLocalFile: () => void;
  pickLocalVideo: () => void;
  insertVideo: (rangeIndex: number, attrs: Record<string, unknown>) => void;
  insertImage: (info: InsertImageInfo) => void;
}

/** Builds Quill toolbar handlers that read the latest context lazily when invoked. */
export function createHandlers(getCtx: () => Context) {
  return {
    link: (value?: string, fromAction?: boolean) => {
      const ctx = getCtx();
      const { props, locale, getEditor, reportError, setCurRange, setShowLinkModal, setDefaultInputLink, setLinkModalTitle } = ctx;
      if (props.onClickToolbarBtn?.('link') === false) return;

      const quill = getEditor();
      const range: QuillRange | null = quill.getSelection();
      if (!range || range.length === 0) {
        reportError(locale.noSelectionText);
        return;
      }

      const [link] = quill.scroll.descendant(LinkBlot, range.index);
      if (link && link.domNode.dataset.qlLinkType === 'attachment') return;

      setCurRange(range);
      setDefaultInputLink(fromAction ? value || DEFAULT_LINK_PREFIX : DEFAULT_LINK_PREFIX);
      setLinkModalTitle(fromAction ? locale.editLink : locale.insertLink);
      setShowLinkModal(true);
    },
    video: () => {
      const ctx = getCtx();
      if (ctx.props.onClickToolbarBtn?.('video') === false) return;
      const quill = ctx.getEditor();
      ctx.setCurRange(quill.getSelection());
      ctx.setShowVideoModal(true);
    },
    emoji: (serialized: string) => {
      const { getEditor } = getCtx();
      const quill = getEditor();
      // Clicking the toolbar popover blurs the editor; restore its last selection.
      const range = quill.getSelection(true) ?? { index: Math.max(0, quill.getLength() - 1), length: 0 };
      try {
        const value = JSON.parse(serialized);
        if (value.type === 'customEmoji') {
          quill.insertEmbed(range.index, 'emoji', {
            type: 'customEmoji',
            alt: value.alt,
            src: value.src?.trim(),
            width: value.width,
            height: value.height,
          });
          quill.setSelection(range.index + 1);
        } else {
          const unicode = value.unicode ?? '';
          if (!unicode) return;
          quill.insertText(range.index, unicode);
          quill.setSelection(range.index + unicode.length);
        }
      } catch {
        // Ignore malformed emoji payloads.
      }
    },
    image: () => {
      const ctx = getCtx();
      if (ctx.props.onClickToolbarBtn?.('image') === false) return;
      const quill = ctx.getEditor();
      ctx.setCurRange(quill.getSelection());
      if (ctx.props.insertImageModalVisible === false) {
        ctx.pickLocalImage();
      } else {
        ctx.setShowImageModal(true);
      }
    },
    attachment: () => {
      const ctx = getCtx();
      if (ctx.props.onClickToolbarBtn?.('attachment') === false) return;
      const quill = ctx.getEditor();
      ctx.setCurRange(quill.getSelection());
      if (ctx.props.insertAttachmentModalVisible === false) {
        ctx.pickLocalFile();
      } else {
        ctx.setShowAttachmentModal(true);
      }
    },
    clean: () => {
      const { getEditor } = getCtx();
      const quill = getEditor();
      const range = quill.getSelection();
      if (range == null) return;
      if (range.length === 0) {
        const formats = quill.getFormat();
        const { parchment: Parchment } = (Quill as any).imports ?? {};
        Object.keys(formats).forEach((name) => {
          if (Parchment?.query(name, Parchment.Scope.INLINE) != null) {
            quill.format(name, false);
          }
        });
      } else {
        quill.removeFormat(range, 'user');
      }
    },
    // Handled by the React Toolbar; registered so Quill's toolbar does not call format().
    formatPainter: () => {},
    customInsertValue: (serialized: string) => {
      const { getEditor } = getCtx();
      const quill = getEditor();
      const range = quill.getSelection(true) ?? { index: Math.max(0, quill.getLength() - 1), length: 0 };
      try {
        const value = JSON.parse(serialized);
        if (value.editable === false) {
          quill.insertText(range.index, value.value, { customAttr: { editable: false } });
        } else {
          quill.insertText(range.index, value.value);
        }
        quill.setSelection(range.index + String(value.value ?? '').length);
      } catch {
        // Ignore malformed insert-value payloads.
      }
    },
  };
}

/** Builds Quill toolbar handlers for user-provided custom link entries. */
export function buildCustomLinkHandlers(customLink: Record<string, CustomLinkConfig>, getCtx: () => Context) {
  const handlers: Record<string, (...args: any[]) => void> = {};
  for (const moduleName of Object.keys(customLink)) {
    handlers[`${moduleName}Entry`] = () => {
      const ctx = getCtx();
      const { getEditor, locale, reportError } = ctx;
      const quill = getEditor();
      const range = quill.getSelection();
      if (!range || range.length === 0) {
        reportError(locale.noSelectionText);
        return;
      }
      const [link] = quill.scroll.descendant(LinkBlot, range.index);
      if (link && link.domNode.dataset.qlLinkType === 'attachment') return;

      const url = customLink[moduleName]?.url;
      if (!url) return;
      if (typeof url === 'function') {
        const format = quill.getFormat();
        const prevValue = format?.link?.url;
        url((resolved: string) => {
          quill.format('link', { type: `${moduleName}Entry`, url: resolved });
        }, prevValue);
      } else {
        quill.format('link', { type: `${moduleName}Entry`, url });
      }
    };
  }
  return handlers;
}
