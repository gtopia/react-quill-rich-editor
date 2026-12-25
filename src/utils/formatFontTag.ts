import { DEFAULT_FONT_SIZE } from '../constants';

const FONT_TAG_START = /(<\s*?)font(\s+)(.*?)(>)/gi;
const FONT_TAG_END = /(<\s*?\/\s*?)font(\s*?>)/gi;
const FONT_ATTR = /(\w+-?\w+)\s*=\s*["']\s*(.*?)\s*["']/gi;
const DIGITS_ONLY = /^\d+$/;

const FONT_SIZE_MAP: Record<string, string> = {
  '1': '12px',
  '2': '13px',
  '3': '16px',
  '4': '18px',
  '5': '24px',
  '6': '32px',
  '7': '48px',
};

/** Converts `<font color size face>` tags into `<span style="...">`. */
export function formatFontTag(value: string | undefined, defaultFontSize = DEFAULT_FONT_SIZE): string {
  if (!value) return value ?? '';

  const converted = value.replace(FONT_TAG_START, (_match, $1: string, $2: string, attrs: string, $4: string) => {
    let tagStyle = 'style="';
    let tagAttr = '';

    attrs.replace(FONT_ATTR, (_attrMatch, key: string, attrValue: string) => {
      switch (key) {
        case 'color':
          tagStyle += `color:${attrValue};`;
          break;
        case 'size': {
          const val = attrValue?.trim();
          const size =
            val && DIGITS_ONLY.test(val) && Number(val) >= 1 && Number(val) <= 7
              ? FONT_SIZE_MAP[val] ?? defaultFontSize
              : defaultFontSize;
          tagStyle += `font-size:${size};`;
          break;
        }
        case 'face':
          tagStyle += `font-family:${attrValue};`;
          break;
        default:
          tagAttr += ` ${key}=${attrValue}`;
          break;
      }
      return '';
    });

    return `${$1}span${$2}${tagStyle}"${tagAttr}${$4}`;
  });

  return converted.replace(FONT_TAG_END, '$1span$2');
}
