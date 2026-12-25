import { useCallback, useEffect, useRef } from 'react';
import { MEDIA_SORT_ORDER } from '../constants';
import type { RichEditorLocale } from '../locale';
import type { EditorEngine } from '../core/editorEngine';
import type { EditorRange, InsertAttachmentInfo, InsertImageInfo, InsertVideoInfo } from '../types';
import { getImageSize } from '../utils/getImageSize';
import { useLatest } from '../utils/useLatest';

const IMAGE_ACCEPT = 'image/jpg, image/jpeg, image/png, image/gif, image/bmp';
const VIDEO_ACCEPT = 'video/mp4, video/3gpp, video/quicktime, video/webm';
const MAX_LOCAL_VIDEO_SIZE = 10 * 1024 * 1024;

type InputKind = 'image' | 'video' | 'attachment';

function sortByMediaType(a: InsertAttachmentInfo, b: InsertAttachmentInfo): number {
  return (MEDIA_SORT_ORDER[b?.type ?? 'other'] ?? 0) - (MEDIA_SORT_ORDER[a?.type ?? 'other'] ?? 0);
}

function inferAttachmentType(file: File): InsertAttachmentInfo['type'] {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  return 'other';
}

function readAsDataUrl(file: File, onLoad: (url: string) => void, onError: () => void): void {
  const reader = new FileReader();
  reader.onload = () => onLoad(String(reader.result ?? ''));
  reader.onerror = () => onError();
  reader.readAsDataURL(file);
}

export interface InsertMediaOptions {
  getEditor: () => EditorEngine;
  locale: RichEditorLocale;
  reportError: (message: string) => void;
  getCurRange: () => EditorRange | null;
  setCurRange: (range: EditorRange | null) => void;
  onImageInserted: () => void;
  customInsertImage?: (insert: (value: InsertImageInfo | InsertImageInfo[]) => void) => void;
  customInsertVideo?: (insert: (value: InsertVideoInfo | InsertVideoInfo[]) => void) => void;
  customInsertAttachment?: (insert: (value: InsertAttachmentInfo | InsertAttachmentInfo[]) => void) => void;
  videoTagAttrs?: Record<string, string | number | boolean>;
}

/** Media insertion pipelines shared by modals, toolbar actions and custom choosers. */
export function useInsertMedia(options: InsertMediaOptions) {
  const optionsRef = useLatest(options);
  const inputsRef = useRef<Record<InputKind, HTMLInputElement | null>>({
    image: null,
    video: null,
    attachment: null,
  });
  const onFilesRef = useRef<Record<InputKind, ((files: File[]) => void) | null>>({
    image: null,
    video: null,
    attachment: null,
  });

  useEffect(
    () => () => {
      for (const kind of ['image', 'video', 'attachment'] as const) {
        inputsRef.current[kind]?.remove();
        inputsRef.current[kind] = null;
        onFilesRef.current[kind] = null;
      }
    },
    [],
  );

  const getHiddenInput = useCallback(
    (kind: InputKind, accept: string, multiple: boolean, onFiles: (files: File[]) => void) => {
      onFilesRef.current[kind] = onFiles;
      let input = inputsRef.current[kind];
      if (!input) {
        input = document.createElement('input');
        input.type = 'file';
        if (accept) input.accept = accept;
        input.multiple = multiple;
        input.className = 'rich-editor-hidden-file-input';
        input.addEventListener('change', () => {
          const files = input?.files ? Array.from(input.files) : [];
          if (input) input.value = '';
          if (files.length) onFilesRef.current[kind]?.(files);
        });
        inputsRef.current[kind] = input;
        document.body.appendChild(input);
      }
      return input;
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
      getImageSize(
        normalized.src,
        (width, height) => {
          doInsert({ ...normalized, width, height });
        },
        () => reportError(locale.noPicSrcTip),
      );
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
    const input = getHiddenInput('image', IMAGE_ACCEPT, true, (files) => {
      for (const file of files) {
        readAsDataUrl(
          file,
          (src) => insertImage({ src }),
          () => optionsRef.current.reportError(optionsRef.current.locale.noPicSrcTip),
        );
      }
    });
    input.click();
  }, [getHiddenInput, insertImage, optionsRef]);

  const pickLocalFile = useCallback(() => {
    const { customInsertAttachment: customChooser, setCurRange } = optionsRef.current;
    if (typeof customChooser === 'function') {
      customChooser((result) => {
        insertAttachments(result);
        setCurRange(null);
      });
      return;
    }
    const input = getHiddenInput('attachment', '', true, (files) => {
      const collected: InsertAttachmentInfo[] = [];
      let pending = files.length;
      const finish = () => {
        pending -= 1;
        if (pending === 0 && collected.length) insertAttachments(collected);
      };
      for (const file of files) {
        readAsDataUrl(
          file,
          (url) => {
            collected.push({ url, name: file.name, type: inferAttachmentType(file) });
            finish();
          },
          () => {
            optionsRef.current.reportError(optionsRef.current.locale.noFileInfoTip);
            finish();
          },
        );
      }
    });
    input.click();
  }, [getHiddenInput, insertAttachments, optionsRef]);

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
    const insertInfos = (values: InsertVideoInfo[]) => {
      const quill = getEditor();
      if (!quill) return;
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
    };

    if (typeof customChooser === 'function') {
      customChooser((result) => insertInfos(Array.isArray(result) ? result : [result]));
      return;
    }

    const input = getHiddenInput('video', VIDEO_ACCEPT, false, (files) => {
      for (const file of files) {
        if (file.size > MAX_LOCAL_VIDEO_SIZE) {
          reportError(locale.rule1);
          continue;
        }
        readAsDataUrl(
          file,
          (src) => insertInfos([{ src }]),
          () => reportError(locale.VideoCantPlayTip),
        );
      }
    });
    input.click();
  }, [getHiddenInput, insertVideo, optionsRef]);

  return { insertImage, insertVideo, insertAttachments, pickLocalImage, pickLocalFile, pickLocalVideo };
}
