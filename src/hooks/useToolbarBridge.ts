import { useCallback, useMemo } from 'react';
import { buildCustomLinkHandlers, createToolbarHandlers, type ToolbarContext } from '../handlers';
import type { RichEditorLocale } from '../locale';
import type { EditorEngine } from '../core/editorEngine';
import type { EditorRange, RichEditorProps } from '../types';
import { useLatest } from '../utils/useLatest';

export interface ToolbarBridgeOptions {
  props: RichEditorProps;
  locale: RichEditorLocale;
  getEditor: () => EditorEngine;
  reportError: (message: string) => void;
  getCurRange: () => EditorRange | null;
  setCurRange: (range: EditorRange | null) => void;
  openLinkModal: (value?: string, fromAction?: boolean) => void;
  openVideoModal: () => void;
  openImageModal: () => void;
  openAttachmentModal: () => void;
  pickLocalImage: () => void;
  pickLocalFile: () => void;
  toolbarNode: HTMLDivElement | null;
}

/** Wires the latest React props to lazy Quill toolbar handlers and module options. */
export function useToolbarBridge(options: ToolbarBridgeOptions) {
  const optionsRef = useLatest(options);
  const getCtx = useCallback((): ToolbarContext => {
    const o = optionsRef.current;
    return {
      props: o.props,
      locale: o.locale,
      getEditor: o.getEditor,
      reportError: o.reportError,
      getCurRange: o.getCurRange,
      setCurRange: o.setCurRange,
      openLinkModal: o.openLinkModal,
      openVideoModal: o.openVideoModal,
      openImageModal: o.openImageModal,
      openAttachmentModal: o.openAttachmentModal,
      pickLocalImage: o.pickLocalImage,
      pickLocalFile: o.pickLocalFile,
    };
  }, [optionsRef]);

  // Only creates lazy closures; getCtx reads the ref exclusively inside event callbacks.
  // eslint-disable-next-line react-hooks/refs
  const baseHandlers = useMemo(() => createToolbarHandlers(getCtx), [getCtx]);
  const customHandlers = useMemo(
    // eslint-disable-next-line react-hooks/refs
    () => buildCustomLinkHandlers(options.props.customLink ?? {}, getCtx),
    [options.props.customLink, getCtx],
  );
  const allHandlers = useMemo(
    () => ({ ...baseHandlers, ...customHandlers }),
    [baseHandlers, customHandlers],
  );

  const { pastePlainText, fileDrop, customDropFile, imageDrop, customDropImage } = options.props;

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
  }, [
    allHandlers,
    customDropFile,
    customDropImage,
    fileDrop,
    imageDrop,
    options.locale.file,
    options.toolbarNode,
    pastePlainText,
  ]);

  return { baseHandlers, moduleOpts };
}
