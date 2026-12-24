import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { RangeStatic as QuillRange } from 'quill';
import { buildCustomLinkHandlers, createHandlers, type Context } from '../handlers';
import type { RichEditorLocale } from '../locale';
import type { QuillInstance } from '../quill/mixin';
import type { RichEditorProps } from '../types';

export interface QuillContextOptions {
  props: RichEditorProps;
  locale: RichEditorLocale;
  getEditor: () => QuillInstance;
  reportError: (message: string) => void;
  getCurRange: () => QuillRange | null;
  setCurRange: (range: QuillRange | null) => void;
  openLinkModal: (value?: string, fromAction?: boolean) => void;
  openVideoModal: () => void;
  openImageModal: () => void;
  openAttachmentModal: () => void;
  pickLocalImage: () => void;
  pickLocalFile: () => void;
  toolbarNode: HTMLDivElement | null;
}

/** Wires the latest React props to lazy Quill toolbar handlers and module options. */
export function useQuillContext(options: QuillContextOptions) {
  const ctxRef = useRef<Context | null>(null);
  const getCtx = useCallback((): Context => {
    if (!ctxRef.current) throw new Error('RichEditor is not mounted');
    return ctxRef.current;
  }, []);

  useEffect(() => {
    ctxRef.current = {
      props: options.props,
      locale: options.locale,
      getEditor: options.getEditor,
      reportError: options.reportError,
      getCurRange: options.getCurRange,
      setCurRange: options.setCurRange,
      openLinkModal: options.openLinkModal,
      openVideoModal: options.openVideoModal,
      openImageModal: options.openImageModal,
      openAttachmentModal: options.openAttachmentModal,
      pickLocalImage: options.pickLocalImage,
      pickLocalFile: options.pickLocalFile,
    };
  }, [options]);

  // Only creates lazy closures; getCtx reads the ref exclusively inside event callbacks.
  // eslint-disable-next-line react-hooks/refs
  const baseHandlers = useMemo(() => createHandlers(getCtx), [getCtx]);
  // eslint-disable-next-line react-hooks/refs
  const customHandlers = useMemo(() => buildCustomLinkHandlers(options.props.customLink ?? {}, getCtx), [options.props.customLink, getCtx]);
  const allHandlers = useMemo(
    () => ({ ...baseHandlers, ...customHandlers }),
    [baseHandlers, customHandlers],
  );

  const {
    pastePlainText,
    fileDrop,
    customDropFile,
    imageDrop,
    customDropImage,
  } = options.props;

  const moduleOpts = useMemo(() => {
    const opts: Record<string, any> = {
      toolbar: { container: options.toolbarNode, handlers: allHandlers },
      clipboard: { pastePlainText },
    };
    if (fileDrop && customDropFile) {
      opts.fileDrop = { customDropFile, attachmentPrefix: options.locale.file };
    } else if (imageDrop) {
      opts.imageDrop = { customDropImage };
    }
    return opts;
  }, [allHandlers, customDropFile, customDropImage, fileDrop, imageDrop, options.locale.file, options.toolbarNode, pastePlainText]);

  return { baseHandlers, moduleOpts };
}
