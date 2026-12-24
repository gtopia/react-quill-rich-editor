import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { Delta, RangeStatic as QuillRange, Sources } from 'quill';
import ReactQuill, { type ReactQuillHandle } from './quill/ReactQuill';
import { makeUnprivilegedEditor } from './quill/mixin';
import { RICH_EDITOR_THEME } from './quill/theme';
import LinkBlot from './formats/link';
import { buildCustomLinkHandlers, createHandlers, type Context } from './handlers';
import { Toolbar } from './components/Toolbar';
import { Modal } from './components/Modal';
import { Spin } from './components/Spin';
import { showError } from './components/Toast';
import { zhCN } from './locale';
import type { RichEditorLocale } from './locale';
import {
  DEFAULT_LINK_PREFIX,
  DEFAULT_TOOLBAR,
  DEFAULT_VIDEO_TYPE,
  EMPTY_ARRAY,
  EMPTY_OBJECT,
  MAX_LINK_LENGTH,
  PREFIX,
} from './constants';
import type {
  CustomEmojiGroup,
  CustomInsertValueConfig,
  CustomLinkConfig,
  InsertAttachmentInfo,
  InsertImageInfo,
  InsertVideoInfo,
  RichEditorProps,
  RichEditorRef,
  UnprivilegedEditor,
} from './types';
import { cx } from './utils/cx';
import { DEFAULT_FONT_SIZE, formatFontTag } from './utils/formatFontTag';
import { getImageSize } from './utils/getImageSize';
import { useLatest } from './utils/useLatest';

const FILE_ACCEPT = 'image/jpg, image/jpeg, image/png, image/gif, image/bmp';

const DEFAULT_LOCALE: RichEditorLocale = zhCN;
const DEFAULT_GET_POPUP_CONTAINER = (): HTMLElement => document.body;

type VideoType = 'video_link' | 'video_local';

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
    pastePlainText = false,
    resizable = false,
    loading = false,
    readOnly = false,
    imageDrop = false,
    fileDrop = false,
    customDropFile,
    customDropImage,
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
  const reactQuillRef = useRef<ReactQuillHandle>(null);
  const linkInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const localImageInputRef = useRef<HTMLInputElement | null>(null);
  const prevSelectionFormatRef = useRef<Record<string, any> | null>(null);
  const linkRangeRef = useRef<{ index: number; length: number } | null>(null);

  const [toolbarNode, setToolbarNode] = useState<HTMLDivElement | null>(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const curRangeRef = useRef<QuillRange | null>(null);
  const setCurRange = useCallback((range: QuillRange | null) => {
    curRangeRef.current = range;
  }, []);
  const [curVideoType, setCurVideoType] = useState<VideoType>(DEFAULT_VIDEO_TYPE);
  const [defaultInputLink, setDefaultInputLink] = useState(DEFAULT_LINK_PREFIX);
  const [linkModalTitle, setLinkModalTitle] = useState('');
  const [formatPainterActive, setFormatPainterActive] = useState(false);

  const isSupportCustomInsertVideo = typeof customInsertVideo === 'function';
  const getEditor = useCallback(() => reactQuillRef.current?.getEditor() ?? null, []);
  const ctxRef = useRef<Context | null>(null);
  const getCtx = useCallback((): Context => {
    if (!ctxRef.current) throw new Error('RichEditor is not mounted');
    return ctxRef.current;
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      focus: () => reactQuillRef.current?.focus(),
      blur: () => reactQuillRef.current?.blur(),
      getEditor,
    }),
    [getEditor],
  );

  // Derive formatted value during render instead of getDerivedStateFromProps + setState in cDU.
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

  const insertImage = useCallback(
    (info: InsertImageInfo) => {
      const quill = getEditor();
      if (!quill) return;
      if (info.src == null) {
        reportError(locale.noPicSrcTip);
        return;
      }
      const normalized: InsertImageInfo = { ...info, src: String(info.src).trim() };
      const range = curRangeRef.current ?? quill.getSelection(true);
      if (!range) return;

      const doInsert = (finalInfo: InsertImageInfo) => {
        quill.insertEmbed(range.index, 'myImage', finalInfo);
        quill.setSelection(range.index + 1);
        setCurRange(null);
        setShowImageModal(false);
      };

      if (normalized.width == null || normalized.height == null) {
        getImageSize(normalized.src, (width, height) => {
          doInsert({ ...normalized, width, height });
        });
      } else {
        doInsert(normalized);
      }
    },
    [getEditor, locale.noPicSrcTip, reportError, setCurRange],
  );

  const insertVideo = useCallback(
    (rangeIndex: number, attrs: Record<string, unknown>) => {
      const quill = getEditor();
      if (!quill) return;
      const prevChar = quill.getText(rangeIndex - 1, 1);
      const nextChar = quill.getText(rangeIndex + 1, 1);
      const src = typeof attrs.src === 'string' ? attrs.src.trim() : attrs.src;

      const probe = document.createElement('video');
      probe.onerror = () => reportError(locale.VideoCantPlayTip);
      if (typeof src === 'string') probe.src = src;

      if (rangeIndex > 0 && prevChar !== '\n') {
        if (nextChar && nextChar !== '\n') {
          quill.insertText(rangeIndex, '\n');
          quill.insertEmbed(rangeIndex + 1, 'myVideo', { ...attrs, src });
          quill.setSelection(rangeIndex + 1);
        } else {
          quill.insertEmbed(rangeIndex + 1, 'myVideo', { ...attrs, src });
          quill.insertText(rangeIndex + 2, '\n');
          quill.setSelection(rangeIndex + 2);
        }
      } else {
        quill.insertEmbed(rangeIndex, 'myVideo', { ...attrs, src });
        quill.setSelection(rangeIndex + 1);
      }
    },
    [getEditor, locale.VideoCantPlayTip, reportError],
  );

  const pickLocalImage = useCallback(() => {
    if (typeof customInsertImage === 'function') {
      // Close the tip modal immediately so a custom chooser is never blocked by it.
      setShowImageModal(false);
      const cb = (result: InsertImageInfo | InsertImageInfo[]) => {
        (Array.isArray(result) ? result : [result]).forEach(insertImage);
      };
      customInsertImage(cb);
      return;
    }
    let input = localImageInputRef.current;
    if (!input) {
      input = document.createElement('input');
      input.type = 'file';
      input.accept = FILE_ACCEPT;
      input.multiple = true;
      input.className = 'rich-editor-hidden-file-input';
      input.addEventListener('change', () => {
        const files = input?.files;
        if (!files?.length) return;
        for (let i = 0; i < files.length; i++) {
          const reader = new FileReader();
          reader.onload = (event) => {
            insertImage({ src: String(event.target?.result ?? '') });
            if (input) input.value = '';
          };
          reader.readAsDataURL(files[i]);
        }
      });
      localImageInputRef.current = input;
      document.body.appendChild(input);
    }
    input.click();
  }, [customInsertImage, insertImage]);

  const handleInsertFiles = useCallback((fileList: InsertAttachmentInfo | InsertAttachmentInfo[]) => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const quill = ctx.getEditor();
    if (!quill) return;
    const sorted = Array.isArray(fileList) ? fileList.slice().sort(sortByMediaType) : [fileList];
    for (const file of sorted) {
      if (!file || !file.url || !file.name) {
        ctx.reportError(ctx.locale.noFileInfoTip);
        continue;
      }
      const range = ctx.getCurRange() ?? quill.getSelection(true);
      if (!range) continue;
      setCurRange(null);
      const curFormat = quill.getFormat(range);
      const listFormat = curFormat?.list ? { list: curFormat.list } : {};
      const displayFileName = ctx.locale.file + file.name;
      const delta: any[] = [
        {
          insert: displayFileName,
          attributes: {
            ...listFormat,
            link: { type: 'attachment', url: String(file.url).trim(), name: file.name },
          },
        },
        { insert: '\n', attributes: { ...listFormat } },
      ];
      if (range.index > 0) delta.unshift({ retain: range.index });
      quill.updateContents(delta, 'silent');
      quill.setSelection(range.index + displayFileName.length + 1);
    }
    setCurRange(null);
  }, [setCurRange]);

  const pickLocalFile = useCallback(() => {
    if (typeof customInsertAttachment === 'function') {
      setShowAttachmentModal(false);
      customInsertAttachment((result) => {
        handleInsertFiles(result);
        setCurRange(null);
      });
    }
  }, [customInsertAttachment, handleInsertFiles, setCurRange]);

  const pickLocalVideo = useCallback(() => {
    if (typeof customInsertVideo === 'function') {
      setShowVideoModal(false);
      setCurVideoType(DEFAULT_VIDEO_TYPE);
      const cb = (result: InsertVideoInfo | InsertVideoInfo[]) => {
        const quill = getEditor();
        if (!quill) return;
        const values = Array.isArray(result) ? result : [result];
        for (const info of values) {
          if (info.src == null) {
            reportError(locale.noVideoLinkErrorTip);
            continue;
          }
          const range = curRangeRef.current ?? quill.getSelection(true);
          if (!range) continue;
          insertVideo(range.index, { ...videoTagAttrs, ...info, src: String(info.src).trim() });
          setCurRange(null);
        }
        setCurRange(null);
      };
      customInsertVideo(cb);
    }
  }, [customInsertVideo, getEditor, insertVideo, locale.noVideoLinkErrorTip, reportError, setCurRange, videoTagAttrs]);

  useEffect(() => {
    ctxRef.current = {
      props,
      locale,
      getEditor,
      reportError,
      getCurRange: () => curRangeRef.current,
      setCurRange,
      setShowLinkModal,
      setShowVideoModal,
      setShowImageModal,
      setShowAttachmentModal,
      setDefaultInputLink,
      setLinkModalTitle,
      pickLocalImage,
      pickLocalFile,
      pickLocalVideo,
      insertVideo,
      insertImage,
    };
  }, [props, locale, getEditor, reportError, setCurRange, pickLocalImage, pickLocalFile, pickLocalVideo, insertVideo, insertImage]);

  // Only creates lazy closures; getCtx reads the ref exclusively inside event callbacks.
  // eslint-disable-next-line react-hooks/refs
  const baseHandlers = useMemo(() => createHandlers(getCtx), [getCtx]);
  // eslint-disable-next-line react-hooks/refs
  const customHandlers = useMemo(() => buildCustomLinkHandlers(customLink, getCtx), [customLink, getCtx]);
  const allHandlers = useMemo(
    () => ({ ...baseHandlers, ...customHandlers }),
    [baseHandlers, customHandlers],
  );

  const moduleOpts = useMemo(() => {
    const opts: Record<string, any> = {
      toolbar: { container: toolbarNode, handlers: allHandlers },
      clipboard: { pastePlainText },
    };
    if (fileDrop && customDropFile) {
      opts.fileDrop = { customDropFile, attachmentPrefix: locale.file };
    } else if (imageDrop) {
      opts.imageDrop = { customDropImage };
    }
    return opts;
  }, [allHandlers, customDropFile, customDropImage, fileDrop, imageDrop, locale.file, pastePlainText, toolbarNode]);

  const syncTooltipAttributes = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const tooltip = root.querySelector('.ql-snow .ql-tooltip');
    tooltip?.setAttribute('data-before-content', locale.accessLink);
    tooltip?.querySelector('a.ql-action')?.setAttribute('data-after-content', locale.edit);
    tooltip?.querySelector('a.ql-remove')?.setAttribute('data-before-content', locale.deleteText);
  }, [locale.accessLink, locale.deleteText, locale.edit]);

  const handleSelectionChange = useCallback(
    (nextSelection: QuillRange | null, source: Sources, editor: UnprivilegedEditor) => {
      onSelectionChange?.(nextSelection, source, editor);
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
            if (bounds && tooltip.root) {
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
    [getEditor, onSelectionChange, syncTooltipAttributes],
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
        onBlur?.(quill.getSelection(), 'user', makeUnprivilegedEditor(quill));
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
          baseHandlers.link(tooltip.preview?.getAttribute('href') ?? undefined, true);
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
  }, [baseHandlers, getEditor, onBlur, syncTooltipAttributes]);

  useEffect(() => {
    const root = getEditor()?.root as HTMLElement | undefined;
    root?.setAttribute('data-placeholder', placeholder || locale.placeholder);
  }, [getEditor, locale.placeholder, placeholder, toolbarNode]);

  useEffect(() => {
    return () => {
      localImageInputRef.current?.remove();
      localImageInputRef.current = null;
    };
  }, []);

  const handleLinkModalOk = () => {
    const val = linkInputRef.current?.value.trim() ?? '';
    if (!val) {
      reportError(locale.linkEmptyTip);
      return;
    }
    if (val.length > MAX_LINK_LENGTH) {
      reportError(locale.linkToolongError);
      return;
    }
    const quill = getEditor();
    const range = curRangeRef.current;
    if (!quill || !range) return;
    quill.formatText(range, 'link', { url: val }, 'user');
    quill.setSelection(range);
    setShowLinkModal(false);
    setCurRange(null);
    setDefaultInputLink(DEFAULT_LINK_PREFIX);
  };

  const handleLinkModalCancel = () => {
    setShowLinkModal(false);
    setCurRange(null);
    setDefaultInputLink(DEFAULT_LINK_PREFIX);
  };

  const handleVideoModalOk = () => {
    const val = videoInputRef.current?.value.trim() ?? '';
    if (!val) {
      reportError(locale.noVideoUrlErrorTip);
      return;
    }
    if (val.length > MAX_LINK_LENGTH) {
      reportError(locale.videoLinkTooLongError);
      return;
    }
    if (!val.includes('//')) {
      reportError(locale.videoUrlFormattingError);
      return;
    }
    const quill = getEditor();
    if (!quill) return;
    const range = curRangeRef.current ?? quill.getSelection(true);
    insertVideo(range.index, { ...videoTagAttrs, src: val });
    if (videoInputRef.current) videoInputRef.current.value = '';
    setShowVideoModal(false);
    setCurVideoType(DEFAULT_VIDEO_TYPE);
    setCurRange(null);
  };

  const handleVideoModalCancel = () => {
    if (videoInputRef.current) videoInputRef.current.value = '';
    setCurVideoType(DEFAULT_VIDEO_TYPE);
    setShowVideoModal(false);
    setCurRange(null);
  };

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

  const handleSaveSelectionFormat = useCallback(() => {
    const quill = getEditor();
    if (!quill) return;
    prevSelectionFormatRef.current = quill.getFormat();
    setFormatPainterActive(true);
  }, [getEditor]);

  const handleUnsaveSelectionFormat = useCallback(() => {
    prevSelectionFormatRef.current = null;
    setFormatPainterActive(false);
  }, []);

  // Keep callback refs stable for Quill event subscriptions.
  const handlersRef = useLatest({
    onChange,
    onFocus,
    onSelectionChange,
    handleSelectionChange,
  });

  const handleChange = useCallback((html: string, delta: Delta, source: Sources, editor: UnprivilegedEditor) => {
    handlersRef.current.onChange?.(html, delta, source, editor);
  }, [handlersRef]);

  const handleFocus = useCallback((range: any, source: Sources, editor: UnprivilegedEditor) => {
    handlersRef.current.onFocus?.(range, source, editor);
  }, [handlersRef]);

  const stableSelectionChange = useCallback((range: any, source: Sources, editor: UnprivilegedEditor) => {
    handlersRef.current.handleSelectionChange(range, source, editor);
  }, [handlersRef]);

  const handleFormatColor = useCallback((color: string) => {
    const quill = getEditor();
    quill?.format('color', color);
    quill?.focus();
  }, [getEditor]);
  const handleFormatBackground = useCallback((color: string) => {
    const quill = getEditor();
    quill?.format('background', color);
    quill?.focus();
  }, [getEditor]);
  const handleFormatSize = useCallback(
    (size: string) => {
      const quill = getEditor();
      quill?.format('customAttr', { fontSize: size });
      quill?.focus();
    },
    [getEditor],
  );

  const cls = cx(PREFIX, resizable && 'resizable', prefixCls && prefixCls !== PREFIX && prefixCls, className);
  const videoFooter = curVideoType === 'video_local' ? null : undefined;

  return (
    <div className={cls} style={style} ref={setRoot}>
      <Modal
        title={linkModalTitle || locale.linkModalTitle}
        className="rich-editor-link-modal"
        open={showLinkModal}
        okText={locale.ok}
        cancelText={locale.cancel}
        onOk={handleLinkModalOk}
        onCancel={handleLinkModalCancel}
        destroyOnClose
        getPopupContainer={getPopupContainer}
      >
        <div className="rich-editor-modal-field">
          <label htmlFor="rich-editor-link-input">{locale.HyperlinkAddress}</label>
          <input id="rich-editor-link-input" ref={linkInputRef} defaultValue={defaultInputLink} />
        </div>
        {insertLinkTip ? <div className="rich-editor-modal-tip">{insertLinkTip}</div> : null}
      </Modal>

      <Modal
        title={locale.insertPicture}
        className="rich-editor-image-modal"
        open={showImageModal}
        footer={null}
        onCancel={() => {
          setShowImageModal(false);
          setCurRange(null);
        }}
        getPopupContainer={getPopupContainer}
      >
        <button type="button" className="rich-editor-btn rich-editor-btn-primary" onClick={pickLocalImage}>
          {locale.selectLocalImage}
        </button>
        {insertImageTip ? (
          <div className="rich-editor-modal-tip">
            {insertImageTip === true ? locale.insertImageTip : insertImageTip}
          </div>
        ) : null}
      </Modal>

      <Modal
        title={locale.insertAttachment}
        className="rich-editor-attachment-modal"
        open={showAttachmentModal}
        footer={null}
        onCancel={() => {
          setShowAttachmentModal(false);
          setCurRange(null);
        }}
        getPopupContainer={getPopupContainer}
      >
        <button
          type="button"
          className="rich-editor-btn rich-editor-btn-primary"
          disabled={!customInsertAttachment}
          onClick={pickLocalFile}
        >
          {locale.selectLocalFile}
        </button>
        {insertAttachmentTip ? <div className="rich-editor-modal-tip">{insertAttachmentTip}</div> : null}
      </Modal>

      <Modal
        title={locale.insertVideo}
        className="rich-editor-video-modal"
        open={showVideoModal}
        footer={videoFooter}
        okText={locale.ok}
        cancelText={locale.cancel}
        onOk={handleVideoModalOk}
        onCancel={handleVideoModalCancel}
        getPopupContainer={getPopupContainer}
      >
        <div className="rich-editor-video-type" role="radiogroup">
          {isSupportCustomInsertVideo ? (
            <label>
              <input
                type="radio"
                name="rich-editor-video-type"
                value="video_local"
                checked={curVideoType === 'video_local'}
                onChange={() => setCurVideoType('video_local')}
              />
              {locale.localVideo}
            </label>
          ) : null}
          <label>
            <input
              type="radio"
              name="rich-editor-video-type"
              value="video_link"
              checked={curVideoType === 'video_link'}
              onChange={() => setCurVideoType('video_link')}
            />
            {locale.videoLink}
          </label>
        </div>
        {curVideoType === 'video_local' ? (
          <>
            <button type="button" className="rich-editor-btn rich-editor-btn-primary" onClick={pickLocalVideo}>
              {locale.selectLocalVideo}
            </button>
            {insertVideoTip ? (
              <div className="rich-editor-modal-tip">
                {insertVideoTip === true ? (
                  <>
                    <span>{locale.rule1}</span>
                    <br />
                    <span>{locale.rule2}</span>
                  </>
                ) : (
                  insertVideoTip
                )}
              </div>
            ) : null}
          </>
        ) : (
          <input
            ref={videoInputRef}
            className="rich-editor-video-url-input"
            type="text"
            placeholder={locale.PleaseEnterTheVideolinkURL}
          />
        )}
      </Modal>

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
          onFormatColor={handleFormatColor}
          onFormatBackground={handleFormatBackground}
          onFormatSize={handleFormatSize}
          onInsertValue={baseHandlers.customInsertValue}
          getCurrentSize={getCurrentSize}
          onSaveSelectionFormat={handleSaveSelectionFormat}
          onUnsaveSelectionFormat={handleUnsaveSelectionFormat}
        />
      </div>

      {toolbarNode ? (
        <ReactQuill
          ref={reactQuillRef}
          {...(displayValue !== undefined ? { value: displayValue } : { defaultValue: initialValue })}
          className="rich-editor-body"
          modules={moduleOpts}
          placeholder={placeholder || locale.placeholder}
          readOnly={readOnly}
          tabIndex={tabIndex}
          bounds={bounds ?? rootNode ?? undefined}
          scrollingContainer={scrollingContainer}
          theme={RICH_EDITOR_THEME}
          onChange={handleChange}
          onSelectionChange={stableSelectionChange}
          onFocus={handleFocus}
          onKeyPress={onKeyPress}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
        />
      ) : null}

      {loading ? <Spin /> : null}
    </div>
  );
});

const SORT_ORDER: Record<string, number> = { other: 0, image: 1, video: 2 };

function sortByMediaType(a: InsertAttachmentInfo, b: InsertAttachmentInfo): number {
  return (SORT_ORDER[b?.type ?? 'other'] ?? 0) - (SORT_ORDER[a?.type ?? 'other'] ?? 0);
}

export default RichEditor;
