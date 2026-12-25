import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import EditorSurface, { type EditorSurfaceHandle } from './core/EditorSurface';
import { EditorModals, type EditorModalsHandle } from './components/EditorModals';
import { Toolbar } from './components/Toolbar';
import { Spin } from './components/Spin';
import { showError } from './components/Toast';
import { DEFAULT_FONT_SIZE, DEFAULT_TOOLBAR, EMPTY_ARRAY, EMPTY_OBJECT, PREFIX } from './constants';
import { useFormatters } from './hooks/useFormatters';
import { useInsertMedia } from './hooks/useInsertMedia';
import { useLinkTooltip } from './hooks/useLinkTooltip';
import { useToolbarBridge } from './hooks/useToolbarBridge';
import { zhCN } from './locale';
import type { RichEditorLocale } from './locale';
import type {
  CustomEmojiGroup,
  CustomInsertValueConfig,
  CustomLinkConfig,
  EditorRange,
  RichEditorProps,
  RichEditorRef,
} from './types';
import { cx } from './utils/cx';
import { formatFontTag } from './utils/formatFontTag';

const DEFAULT_LOCALE = zhCN;
const DEFAULT_GET_POPUP_CONTAINER = (): HTMLElement => document.body;

/** Quill 1.3.7 based React rich text editor. */
export const RichEditor = forwardRef<RichEditorRef, RichEditorProps>(function RichEditor(props, ref) {
  const {
    className,
    prefixCls,
    style,
    toolbar = DEFAULT_TOOLBAR,
    placeholder,
    customEmoji = EMPTY_ARRAY as CustomEmojiGroup[],
    customLink = EMPTY_OBJECT as Record<string, CustomLinkConfig>,
    customInsertValue = EMPTY_OBJECT as Record<string, CustomInsertValueConfig>,
    supportFontTag = false,
    resizable = false,
    loading = false,
    readOnly = false,
    customInsertImage,
    customInsertVideo,
    customInsertAttachment,
    insertImageTip = true,
    insertAttachmentTip,
    insertVideoTip = true,
    insertLinkTip,
    videoTagAttrs,
    popoverPlacement = 'top',
    tooltipPlacement = 'bottom',
    getPopupContainer = DEFAULT_GET_POPUP_CONTAINER,
    locale: localeOverride,
    onError,
    onChange,
    onSelectionChange,
    onFocus,
    onBlur,
    onKeyPress,
    onKeyDown,
    onKeyUp,
    value,
    defaultValue,
    tabIndex,
    bounds,
    scrollingContainer,
  } = props;

  const locale = useMemo<RichEditorLocale>(
    () => (localeOverride ? { ...DEFAULT_LOCALE, ...localeOverride } : DEFAULT_LOCALE),
    [localeOverride],
  );
  const reportError = useCallback((message: string) => (onError ?? showError)(message), [onError]);

  const rootRef = useRef<HTMLDivElement>(null);
  const [rootNode, setRootNode] = useState<HTMLDivElement | null>(null);
  const setRoot = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    setRootNode(node);
  }, []);
  const [toolbarNode, setToolbarNode] = useState<HTMLDivElement | null>(null);
  const surfaceRef = useRef<EditorSurfaceHandle>(null);
  const modalsRef = useRef<EditorModalsHandle>(null);
  const curRangeRef = useRef<EditorRange | null>(null);
  const setCurRange = useCallback((range: EditorRange | null) => {
    curRangeRef.current = range;
  }, []);
  const clearCurRange = useCallback(() => setCurRange(null), [setCurRange]);
  const getEditor = useCallback(() => surfaceRef.current?.getEditor() ?? null, []);

  useImperativeHandle(
    ref,
    () => ({
      focus: () => surfaceRef.current?.focus(),
      blur: () => surfaceRef.current?.blur(),
      getEditor,
    }),
    [getEditor],
  );

  const closeImageModal = useCallback(() => modalsRef.current?.closeImage(), []);
  const {
    insertImage,
    insertVideo,
    pickLocalImage,
    pickLocalFile,
    pickLocalVideo,
  } = useInsertMedia({
    getEditor,
    locale,
    reportError,
    getCurRange: () => curRangeRef.current,
    setCurRange,
    onImageInserted: closeImageModal,
    customInsertImage,
    customInsertVideo,
    customInsertAttachment,
    videoTagAttrs,
  });
  const {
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
  } = useFormatters(getEditor);

  const handleLinkSubmit = useCallback(
    (url: string) => {
      const quill = getEditor();
      const range = curRangeRef.current;
      if (!quill || !range) return;
      quill.formatText(range, 'link', { url }, 'user');
      quill.setSelection(range);
    },
    [getEditor],
  );

  const handleImageLinkSubmit = useCallback(
    (url: string) => {
      insertImage({ src: url });
      setCurRange(null);
    },
    [insertImage, setCurRange],
  );

  const handleVideoLinkSubmit = useCallback(
    (url: string) => {
      const quill = getEditor();
      if (!quill) return;
      const range = curRangeRef.current ?? quill.getSelection(true);
      if (!range) return;
      insertVideo(range.index, { ...videoTagAttrs, src: url });
      setCurRange(null);
    },
    [getEditor, insertVideo, setCurRange, videoTagAttrs],
  );

  const { baseHandlers, moduleOpts } = useToolbarBridge({
    props,
    locale,
    getEditor,
    reportError,
    getCurRange: () => curRangeRef.current,
    setCurRange,
    openLinkModal: (value, fromAction) => modalsRef.current?.openLink(value, fromAction),
    openVideoModal: () => modalsRef.current?.openVideo(),
    openImageModal: () => modalsRef.current?.openImage(),
    openAttachmentModal: () => modalsRef.current?.openAttachment(),
    pickLocalImage,
    pickLocalFile,
    toolbarNode,
  });

  const { formatPainterActive, handleSelectionChange, saveSelectionFormat, unsaveSelectionFormat } = useLinkTooltip({
    rootRef,
    getEditor,
    locale,
    onSelectionChange,
    onBlur,
    onEditLink: baseHandlers.link,
  });

  useEffect(() => {
    const root = getEditor()?.root as HTMLElement | undefined;
    root?.setAttribute('data-placeholder', placeholder || locale.placeholder);
  }, [getEditor, locale.placeholder, placeholder, toolbarNode]);

  // Derive formatted value during render so controlled input stays in sync.
  const displayValue = useMemo(
    () => (value !== undefined && supportFontTag ? formatFontTag(value, DEFAULT_FONT_SIZE) : value),
    [supportFontTag, value],
  );
  const initialValue = useMemo(
    () => (supportFontTag ? formatFontTag(defaultValue ?? value ?? '', DEFAULT_FONT_SIZE) : (defaultValue ?? value ?? '')),
    // Initial value is read only once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const cls = cx(PREFIX, resizable && 'resizable', prefixCls && prefixCls !== PREFIX && prefixCls, className);

  return (
    <div className={cls} style={style} ref={setRoot}>
      <EditorModals
        ref={modalsRef}
        locale={locale}
        getPopupContainer={getPopupContainer}
        insertLinkTip={insertLinkTip}
        insertImageTip={insertImageTip}
        insertAttachmentTip={insertAttachmentTip}
        insertVideoTip={insertVideoTip}
        reportError={reportError}
        onClose={clearCurRange}
        onLinkSubmit={handleLinkSubmit}
        onImageLinkSubmit={handleImageLinkSubmit}
        onVideoLinkSubmit={handleVideoLinkSubmit}
        onPickImage={pickLocalImage}
        onPickVideo={pickLocalVideo}
        onPickAttachment={pickLocalFile}
      />

      <div className="rich-editor-toolbar-container" ref={setToolbarNode}>
        <Toolbar
          toolbar={toolbar}
          locale={locale}
          customLink={customLink}
          customInsertValue={customInsertValue}
          customEmoji={customEmoji}
          formatPainterActive={formatPainterActive}
          popoverPlacement={popoverPlacement}
          tooltipPlacement={tooltipPlacement}
          getPopupContainer={getPopupContainer}
          onInsertEmoji={baseHandlers.emoji}
          onFormatColor={formatColor}
          onFormatBackground={formatBackground}
          onFormatSize={formatFontSize}
          onFormatHeader={formatHeader}
          onFormatFont={formatFont}
          onInsertValue={baseHandlers.customInsertValue}
          getCurrentSize={getCurrentSize}
          getCurrentHeader={getCurrentHeader}
          getCurrentFont={getCurrentFont}
          getCurrentColor={getCurrentColor}
          getCurrentBackground={getCurrentBackground}
          onSaveSelectionFormat={saveSelectionFormat}
          onUnsaveSelectionFormat={unsaveSelectionFormat}
        />
      </div>

      {toolbarNode ? (
        <EditorSurface
          ref={surfaceRef}
          {...(displayValue !== undefined ? { value: displayValue } : { defaultValue: initialValue })}
          className="rich-editor-body"
          modules={moduleOpts}
          placeholder={placeholder || locale.placeholder}
          readOnly={readOnly}
          tabIndex={tabIndex}
          bounds={bounds ?? rootNode ?? undefined}
          scrollingContainer={scrollingContainer}
          onChange={onChange}
          onSelectionChange={handleSelectionChange}
          onFocus={onFocus}
          onKeyPress={onKeyPress}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
        />
      ) : null}

      {loading ? <Spin /> : null}
    </div>
  );
});

export default RichEditor;
