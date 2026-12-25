import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { Quill } from '../src/core/editorEngine';
import { registerEditorExtensions } from '../src/core/register';
import {
  emojiList,
  EMOJI_EN_LABELS,
  EMOJI_ZH_TW_LABELS,
  resolveEmojiTitle,
} from '../src/data/emojiList';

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

describe('multilingual emoji labels', () => {
  it('provides a unique English label for every built-in emoji', () => {
    expect(Object.keys(EMOJI_EN_LABELS)).toHaveLength(emojiList.length);
    const labels = new Set<string>();
    for (const item of emojiList) {
      const label = EMOJI_EN_LABELS[item.unicode];
      expect(label, item.unicode).toBeTruthy();
      expect(labels.has(label), label).toBe(false);
      labels.add(label);
    }
  });

  it('only lists Traditional Chinese overrides that differ from Simplified Chinese', () => {
    const byUnicode = new Map(emojiList.map((item) => [item.unicode, item.title]));
    for (const [unicode, label] of Object.entries(EMOJI_ZH_TW_LABELS)) {
      expect(byUnicode.has(unicode), unicode).toBe(true);
      expect(label).not.toBe(byUnicode.get(unicode));
    }
  });

  it('resolves titles by locale with custom overrides taking precedence', () => {
    expect(resolveEmojiTitle('😂')).toBe('[笑哭]');
    expect(resolveEmojiTitle('😂', 'en')).toBe('Face with tears of joy');
    expect(resolveEmojiTitle('👍', 'zh-TW')).toBe('[讚]');
    expect(resolveEmojiTitle('👀', 'zh-TW')).toBe('[眼睛]');
    expect(resolveEmojiTitle('😂', 'en', { '😂': '[笑出眼泪]' })).toBe('[笑出眼泪]');
    expect(resolveEmojiTitle('😄', 'en', { '😂': '[笑出眼泪]' })).toBe(
      'Smiling face with open mouth and smiling eyes',
    );
    expect(resolveEmojiTitle('🆕', 'en')).toBe('🆕');
  });
});

describe('emoji clipboard conversion', () => {
  beforeAll(() => {
    registerEditorExtensions();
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
