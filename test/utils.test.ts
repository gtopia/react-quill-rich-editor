import { describe, expect, it } from 'vitest';
import { cx } from '../src/utils/cx';
import { deepEqual } from '../src/utils/deepEqual';
import { formatFontTag } from '../src/utils/formatFontTag';
import { formatOutputHTML, isEmptyDelta, xssFilter } from '../src/utils/sanitize';

describe('cx', () => {
  it('joins truthy class values', () => {
    expect(cx('a', false, null, undefined, { b: true, c: false }, 'd')).toBe('a b d');
  });
});

describe('deepEqual', () => {
  it('compares Quill Delta-like objects structurally', () => {
    expect(deepEqual({ ops: [{ insert: 'hi' }] }, { ops: [{ insert: 'hi' }] })).toBe(true);
    expect(deepEqual({ ops: [{ insert: 'hi' }] }, { ops: [{ insert: 'bye' }] })).toBe(false);
  });
});

describe('formatFontTag', () => {
  it('converts color, size and face attributes into inline styles', () => {
    expect(formatFontTag('<font color="#f00" size="3" face="Arial">Hello</font>')).toBe(
      '<span style="color:#f00;font-size:16px;font-family:Arial;">Hello</span>',
    );
  });

  it('falls back to the default font size for invalid size values', () => {
    expect(formatFontTag('<font size="9">text</font>')).toBe('<span style="font-size:14px;">text</span>');
  });

  it('preserves other attributes and closing tags', () => {
    expect(formatFontTag('<font class="x">a</font>')).toBe('<span style="" class=x>a</span>');
  });
});

describe('sanitize helpers', () => {
  it('strips contenteditable attributes', () => {
    expect(formatOutputHTML('<a href="x" contenteditable="false">file</a>')).toBe('<a href="x">file</a>');
  });

  it('neutralises javascript protocol', () => {
    expect(xssFilter('<a href="JavaScript:alert(1)">x</a>')).toBe('<a href="alert(1)">x</a>');
  });

  it('detects blank deltas', () => {
    expect(isEmptyDelta({ ops: [{ insert: ' \t\n\ufeff' }, { insert: '\n' }] })).toBe(true);
    expect(isEmptyDelta({ ops: [{ insert: '  ' }, { insert: '\n', attributes: { list: 'bullet' } }] })).toBe(false);
    expect(isEmptyDelta({ ops: [{ insert: 'text' }] })).toBe(false);
  });
});
