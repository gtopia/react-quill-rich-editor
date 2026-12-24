import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { Quill } from '../src/quill/mixin';
import { registerQuillExtensions } from '../src/formats/register';
import { emojiList, findEmojiByImageData, findEmojiByTitle } from '../src/data/emojiList';

function collectFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? collectFiles(path) : [path];
  });
}

describe('built-in Unicode emoji set', () => {
  it('maps all 165 built-in emojis to non-empty Unicode characters', () => {
    expect(emojiList).toHaveLength(165);
    expect(new Set(emojiList.map((item) => item.title)).size).toBe(165);
    for (const item of emojiList) {
      expect(item.unicode.length, item.title).toBeGreaterThan(0);
      expect(item.unicode).not.toMatch(/[a-z0-9]/i);
    }
  });

  it('resolves image identifiers and titles', () => {
    expect(findEmojiByTitle('[大笑]')?.unicode).toBe('😄');
    expect(findEmojiByTitle('大笑')?.unicode).toBe('😄');
    expect(findEmojiByImageData('[可爱]', 'emoticon_emoji_99')?.unicode).toBe('🥰');
    expect(findEmojiByImageData(null, 'emoticon_emoji_00')?.unicode).toBe('😄');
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

  it('converts <img class="portrait_icon"> into a Unicode emoji delta', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const quill = new Quill(el, { theme: 'snow' });
    const delta = quill.clipboard.convert(
      '<p>hi <img class="portrait_icon" data-type="defaultEmoji" data-id="emoticon_emoji_00" alt="[大笑]" src="https://example.com/image.png"></p>',
    );
    expect(delta.ops).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          insert: expect.objectContaining({ emoji: expect.objectContaining({ type: 'defaultEmoji', unicode: '😄' }) }),
        }),
      ]),
    );
    expect(JSON.stringify(delta.ops)).not.toContain('example.com/image.png');
    el.remove();
  });

  it('converts native <span class="portrait_icon"> into a Unicode emoji delta', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const quill = new Quill(el, { theme: 'snow' });
    const delta = quill.clipboard.convert(
      '<p><span class="portrait_icon" data-type="defaultEmoji" data-id="emoticon_emoji_01" alt="[可爱]" data-unicode="🥰">🥰</span></p>',
    );
    expect(delta.ops).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          insert: expect.objectContaining({ emoji: expect.objectContaining({ type: 'defaultEmoji', unicode: '🥰' }) }),
        }),
      ]),
    );
    el.remove();
  });
});
