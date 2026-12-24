import { useCallback, useEffect, useRef } from 'react';
import type { RangeStatic as QuillRange } from 'quill';
import type { RichEditorLocale } from '../locale';
import type { QuillInstance } from '../quill/mixin';
import type { InsertAttachmentInfo, InsertImageInfo, InsertVideoInfo } from '../types';
import { getImageSize } from '../utils/getImageSize';
import { useLatest } from '../utils/useLatest';

const FILE_ACCEPT = 'image/jpg, image/jpeg, image/png, image/gif, image/bmp';
const SORT_ORDER: Record<string, number> = { other: 0, image: 1, video: 2 };

function sortByMediaType(a: InsertAttachmentInfo, b: InsertAttachmentInfo): number {
  return (SORT_ORDER[b?.type ?? 'other'] ?? 0) - (SORT_ORDER[a?.type ?? 'other'] ?? 0);
}

export interface InsertMediaOptions {
  getEditor: () => QuillInstance;
  locale: RichEditorLocale;
  reportError: (message: string) => void;
  getCurRange: () => QuillRange | null;
  setCurRange: (range: QuillRange | null) => void;
  onImageInserted: () => void;
  customInsertImage?: (insert: (value: InsertImageInfo | InsertImageInfo[]) => void) => void;
  customInsertVideo?: (insert: (value: InsertVideoInfo | InsertVideoInfo[]) => void) => void;
  customInsertAttachment?: (insert: (value: InsertAttachmentInfo | InsertAttachmentInfo[]) => void) => void;
  videoTagAttrs?: Record<string, string | number | boolean>;
}

/** Media insertion pipelines shared by modals, toolbar actions and custom choosers. */
export function useInsertMedia(options: InsertMediaOptions) {
  const optionsRef = useLatest(options);
  const localImageInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(
    () => () => {
      localImageInputRef.current?.remove();
      localImageInputRef.current = null;
    },
    [],
  );

  const insertImage = useCallback((info: InsertImageInfo) => {
    const { getEditor, locale, reportError, getCurRange, setCurRange, onImageInserted } = optionsRef.current;
    const quill = getEditor();
    if (!quill) return;
    if (info.src == null) {
      reportError(locale.noPicSrcTip);
      return;
    }
    const normalized: InsertImageInfo = { ...info, src: String(info.src).trim() };
    const range = getCurRange() ?? quill.getSelection(true);
    if (!range) return;

    const doInsert = (finalInfo: InsertImageInfo) => {
      quill.insertEmbed(range.index, 'myImage', finalInfo);
      quill.setSelection(range.index + 1);
      setCurRange(null);
      onImageInserted();
    };

    if (normalized.width == null || normalized.height == null) {
      getImageSize(normalized.src, (width, height) => {
        doInsert({ ...normalized, width, height });
      });
    } else {
      doInsert(normalized);
    }
  }, [optionsRef]);

  const insertVideo = useCallback((rangeIndex: number, attrs: Record<string, unknown>) => {
    const { getEditor, locale, reportError } = optionsRef.current;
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
  }, [optionsRef]);

  const insertAttachments = useCallback((fileList: InsertAttachmentInfo | InsertAttachmentInfo[]) => {
    const { getEditor, locale, reportError, getCurRange, setCurRange } = optionsRef.current;
    const quill = getEditor();
    if (!quill) return;
    const sorted = Array.isArray(fileList) ? fileList.slice().sort(sortByMediaType) : [fileList];
    for (const file of sorted) {
      if (!file || !file.url || !file.name) {
        reportError(locale.noFileInfoTip);
        continue;
      }
      const range = getCurRange() ?? quill.getSelection(true);
      if (!range) continue;
      setCurRange(null);
      const curFormat = quill.getFormat(range);
      const listFormat = curFormat?.list ? { list: curFormat.list } : {};
      const displayFileName = locale.file + file.name;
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
  }, [optionsRef]);

  const pickLocalImage = useCallback(() => {
    const { customInsertImage: customChooser } = optionsRef.current;
    if (typeof customChooser === 'function') {
      customChooser((result) => {
        (Array.isArray(result) ? result : [result]).forEach(insertImage);
      });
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
  }, [insertImage, optionsRef]);

  const pickLocalFile = useCallback(() => {
    const { customInsertAttachment: customChooser, setCurRange } = optionsRef.current;
    if (typeof customChooser === 'function') {
      customChooser((result) => {
        insertAttachments(result);
        setCurRange(null);
      });
    }
  }, [insertAttachments, optionsRef]);

  const pickLocalVideo = useCallback(() => {
    const {
      customInsertVideo: customChooser,
      getEditor,
      locale,
      reportError,
      getCurRange,
      setCurRange,
      videoTagAttrs,
    } = optionsRef.current;
    if (typeof customChooser !== 'function') return;
    customChooser((result) => {
      const quill = getEditor();
      if (!quill) return;
      const values = Array.isArray(result) ? result : [result];
      for (const info of values) {
        if (info.src == null) {
          reportError(locale.noVideoLinkErrorTip);
          continue;
        }
        const range = getCurRange() ?? quill.getSelection(true);
        if (!range) continue;
        insertVideo(range.index, { ...videoTagAttrs, ...info, src: String(info.src).trim() });
        setCurRange(null);
      }
      setCurRange(null);
    });
  }, [insertVideo, optionsRef]);

  return { insertImage, insertVideo, insertAttachments, pickLocalImage, pickLocalFile, pickLocalVideo };
}
