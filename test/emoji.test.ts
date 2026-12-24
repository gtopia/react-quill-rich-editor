import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { Quill } from '../src/quill/mixin';
import { registerQuillExtensions } from '../src/formats/register';
import { emojiList } from '../src/data/emojiList';

function collectFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? collectFiles(path) : [path];
  });
}

describe('built-in Unicode emoji set', () => {
  it('maps every built-in emoji to a unique non-empty Unicode character sequence', () => {
    expect(emojiList.length).toBeGreaterThanOrEqual(300);
    expect(new Set(emojiList.map((item) => item.title)).size).toBe(emojiList.length);
    expect(new Set(emojiList.map((item) => item.unicode)).size).toBe(emojiList.length);
    for (const item of emojiList) {
      expect(item.title, item.unicode).toMatch(/^\[.+\]$/);
      expect(item.unicode.length, item.title).toBeGreaterThan(0);
      expect(item.unicode).not.toMatch(/[a-z0-9]/i);
    }
  });

  it('includes popular modern emojis', () => {
    const byTitle = new Map(emojiList.map((item) => [item.title, item.unicode]));
    expect(byTitle.get('[笑哭]')).toBe('😂');
    expect(byTitle.get('[破涕为笑]')).toBe('🥹');
    expect(byTitle.get('[比心]')).toBe('🫶');
    expect(byTitle.get('[奶茶]')).toBe('🧋');
    expect(byTitle.get('[粉心]')).toBe('🩷');
  });

  it('contains no hardcoded external emoji CDN URLs in shipped source or README', () => {
    const files = [...collectFiles(join(process.cwd(), 'src')), join(process.cwd(), 'README.md')];
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/\/\/[a-z0-9.-]+\.(com|net)\/[^'"\s]*emoji/i);
    }
  });
});

describe('emoji clipboard conversion', () => {
  beforeAll(() => {
    registerQuillExtensions();
  });

  it('keeps pasted Unicode emoji text as plain text', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const quill = new Quill(el, { theme: 'snow' });
    const delta = quill.clipboard.convert('<p>hi 😄 🥰</p>');
    expect(delta.ops).toEqual([{ insert: 'hi 😄 🥰' }]);
    el.remove();
  });
});
