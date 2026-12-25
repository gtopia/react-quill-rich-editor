import type { ToolbarItem } from './types';

export const PREFIX = 'rich-editor';

export const DEFAULT_FONT_SIZE = '14px';
export const DEFAULT_LINK_PREFIX = 'https://';
export const DEFAULT_IMAGE_TYPE = 'image_local';
export const DEFAULT_VIDEO_TYPE = 'video_local';
export const MAX_LINK_LENGTH = 1000;
export const MEDIA_SORT_ORDER: Record<string, number> = { other: 0, image: 1, video: 2 };

export const COLORS: string[] = [
  '#E53333',
  '#E56600',
  '#FF9900',
  '#64451D',
  '#DFC5A4',
  '#FFE500',
  '#009900',
  '#006600',
  '#99BB00',
  '#B8D100',
  '#60D978',
  '#00D5FF',
  '#337FE5',
  '#003399',
  '#4C33E5',
  '#9933E5',
  '#CC33E5',
  '#EE33EE',
  '#ffffff',
  '#cccccc',
  '#999999',
  '#666666',
  '#333333',
  '#000000',
];

export const DEFAULT_SIZES: string[] = [
  '32px',
  '24px',
  '20px',
  '18px',
  '16px',
  '14px',
  '13px',
  '12px',
];

export const DEFAULT_TOOLBAR: ToolbarItem[][] = [
  ['link', 'bold', 'italic', 'underline'],
  ['size'],
  ['color'],
  [{ align: '' }, { align: 'center' }, { align: 'right' }],
  [{ list: 'ordered' }, { list: 'bullet' }],
  ['emoji'],
  ['image'],
  ['clean', 'formatPainter'],
];

export const EMPTY_OBJECT = Object.freeze({});
export const EMPTY_ARRAY: never[] = Object.freeze([]) as never[];
