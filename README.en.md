<p align="right">🌐 <a href="./README.md"><b>← 简体中文</b></a> · <b>English</b></p>

<div align="center">

# react-quill-rich-editor

<p align="center">
  A React rich text editor built on <b>Quill 1.3.7</b><br/>
  Built-in emoji, images, videos, attachments, format painter and drag-and-drop, ready to use
</p>

[![CI](https://github.com/gtopia/react-quill-rich-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/gtopia/react-quill-rich-editor/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/gtopia/react-quill-rich-editor/graph/badge.svg)](https://codecov.io/gh/gtopia/react-quill-rich-editor)
[![npm version](https://img.shields.io/npm/v/react-quill-rich-editor.svg)](https://www.npmjs.com/package/react-quill-rich-editor)
[![npm downloads](https://img.shields.io/npm/dm/react-quill-rich-editor.svg)](https://www.npmjs.com/package/react-quill-rich-editor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![React 18+](https://img.shields.io/badge/React-18%2B-61DAFB.svg?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6.svg?logo=typescript&logoColor=white)](tsconfig.json)

</div>

---

[Live Demo (GitHub Pages)](https://gtopia.github.io/react-quill-rich-editor/)

## When to Use

Use this editor when content requires richer formatting and media capabilities than a plain textarea: typography, emoji, images, videos, attachments, links, and more.

## Installation

```bash
npm install react-quill-rich-editor
```

`quill@1.3.7` is pinned in this package's `dependencies` and installed automatically; no manual install is needed. If your application also declares `quill`, keep it on the same version to avoid duplicate copies.

## Basic Usage

```tsx
import { useState } from 'react';
import RichEditor from 'react-quill-rich-editor';
import 'react-quill-rich-editor/style.css';

export function App() {
  const [html, setHtml] = useState('<p>Hello</p>');
  return <RichEditor value={html} onChange={(nextHtml) => setHtml(nextHtml)} />;
}
```

`value` enables controlled mode: every change is reported through `onChange` with the latest HTML. For uncontrolled mode, pass `defaultValue` instead. To persist content, use the first `html` argument of `onChange` or call `ref.current.getEditor().getHTML()`.

## Common Recipes

### Custom Toolbar

`toolbar` is a two-dimensional array; each inner array is rendered as a group. Pass `[]` to hide the toolbar.

```tsx
<RichEditor
  toolbar={[
    ['link', 'bold', 'italic', 'underline'],
    ['size'],
    ['color'],
    [{ align: '' }, { align: 'center' }, { align: 'right' }],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['emoji'],
    ['image'],
    ['clean', 'formatPainter'],
  ]}
/>
```

This is also the default toolbar. See [Toolbar Items](#toolbar-items) for all available entries.

### Custom Font Sizes and Colors

```tsx
<RichEditor
  toolbar={[
    [{ size: ['32px', '24px', '18px', '16px', '14px', '12px'] }],
    [{ color: ['#000000', '#E53333', '#337FE5'] }],
    [{ background: ['#ffffff', '#FFE500', '#60D978'] }],
  ]}
/>
```

When no array is supplied, the built-in palettes and size list are used. Font size is emitted as an inline `font-size` via the `customAttr` format.

### Custom Emoji Packs

The built-in picker provides 401 native Unicode emojis (ordered by popularity and theme, searchable by Chinese alias). They are written as plain text in Delta/HTML, so they can be stored and searched directly on the backend. `customEmoji` adds custom image emoji tabs:

```tsx
<RichEditor
  customEmoji={[
    {
      name: 'Team',
      data: [
        { title: 'Thumbs up', url: 'https://example.com/assets/like.png' },
        { title: 'Party', url: 'https://example.com/assets/party.png', className: 'my-emoji' },
      ],
    },
  ]}
/>
```

Built-in emojis insert plain Unicode text; `customEmoji` images are inserted as separate embeds.

Built-in emoji tooltip titles and picker search follow `locale.emojiLanguage`: `zhCN` uses Simplified Chinese aliases, `zhTW` uses Traditional Chinese overrides, and `enUS` uses English CLDR short names. `locale.emojiLabels` can override any title by Unicode character with highest precedence. All of these affect the UI only and never change the plain Unicode text written to the document.

### Inserting Predefined Values (Including Non-editable Text)

```tsx
<RichEditor
  toolbar={[['bold'], ['phrases'], ['signature']]}
  customInsertValue={{
    phrases: {
      title: 'Phrases',
      showSearch: true,
      searchPlaceholder: 'Search phrases',
      option: [
        { title: 'Welcome', value: 'Welcome! We will reply shortly.' },
        { title: 'Follow up', value: 'We will contact you later.', editable: false },
      ],
    },
    signature: {
      title: 'Signature',
      className: 'my-signature-btn',
      editable: false,
      option: [{ title: 'Auto signature', value: '[System signature]' }],
    },
  }}
/>
```

Text inserted with `editable: false` is tagged with `customAttr: { editable: false }`. Option-level `editable` takes precedence over module-level `editable`.

### Extending Hyperlinks (Including Async Resolution)

```tsx
<RichEditor
  toolbar={[['link', 'crmLink', 'asyncLink', 'bold']]}
  customLink={{
    crmLink: {
      title: 'Insert ticket link',
      className: 'my-crm-btn',
      url: 'https://example.com/tickets',
    },
    asyncLink: {
      title: 'Resolve link asynchronously',
      url: (setUrl, prevUrl) => {
        fetch('/api/link', { method: 'POST' })
          .then((res) => res.json())
          .then((data) => setUrl(data.url));
      },
    },
  }}
/>
```

When `url` is a function, its first argument is the callback that applies the link, and its second argument is the existing link URL on the selected text.

### Custom Image Insertion

By default, clicking the image button opens a dialog with a "Local image / Image link" switch. Local images are embedded as Data URLs (which are large; production apps should upload to a server), while image links are inserted directly from a URL. Provide `customInsertImage` to take over local uploads:

```tsx
<RichEditor
  customInsertImage={(insert) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: form });
      const data = await res.json();
      insert({ src: data.url, width: data.width, height: data.height });
    };
    input.click();
  }}
/>
```

`insert` accepts a single `InsertImageInfo` or an array. Set `insertImageModalVisible={false}` to skip the dialog and call `customInsertImage` directly.

### Custom Image Drag-and-Drop / Paste

```tsx
<RichEditor
  imageDrop
  customDropImage={(files, insert) => {
    const list = Array.from(files as FileList);
    Promise.all(list.map(uploadImage)).then((results) => insert(results));
  }}
/>
```

With `imageDrop` enabled, dropped or pasted images invoke `customDropImage`; without it, images are embedded as Data URLs. `imageDrop` is ignored when `fileDrop` is enabled.

### Custom Video Insertion

```tsx
<RichEditor
  videoTagAttrs={{ width: 400, height: 270, controls: true }}
  customInsertVideo={(insert) => {
    // Upload a local video or resolve a playback URL, then call insert
    insert({ src: 'https://example.com/media/demo.mp4' });
  }}
/>
```

The video dialog uses the same "Local / Link" segmented switch as the image dialog, defaults to the "Local" source just like the image dialog, and always offers both "Local video" and "Video link" options. Without `customInsertVideo`, choosing a local video reads the file and inserts it as a Data URL (up to 10 MB per video); with `customInsertVideo`, your own chooser takes over so you can upload to a server and return a playback URL.

### Custom Attachment Insertion

```tsx
<RichEditor
  customInsertAttachment={(insert) => {
    insert({ type: 'other', url: 'https://example.com/files/report.pdf', name: 'report.pdf' });
  }}
/>
```

Without `customInsertAttachment`, clicking "Select local file" reads the chosen files and inserts them as Data URL attachments; for large files, provide `customInsertAttachment` to upload them to a server. Attachments are inserted as links with `data-ql-link-type="attachment"`, `download`, and `contenteditable="false"`. Their display text prefix comes from `locale.file` (`[文件] ` in Simplified Chinese, `[檔案] ` in Traditional Chinese, `[File] ` in English). Set `insertAttachmentModalVisible={false}` to skip the dialog.

### Custom File Drag-and-Drop / Paste

```tsx
<RichEditor
  fileDrop
  customDropFile={(files, insert) => {
    // files: FileList | DataTransferItemList
    // Upload and report items by type: video / image use src, other uses url + name
    insert([
      { type: 'other', url: 'https://example.com/files/a.pdf', name: 'a.pdf' },
      { type: 'image', src: 'https://example.com/images/b.png' },
    ]);
  }}
/>
```

`fileDrop` must be paired with `customDropFile`. When inserting multiple items of mixed types in one call, they are ordered **video → image → other**. The attachment prefix matches toolbar insertion and also comes from `locale.file`.

### Resizing, `<font>` Tags, and Plain-text Paste

```tsx
<RichEditor
  resizable
  supportFontTag
  pastePlainText
  defaultValue={'<font color="#f00" size="3">Legacy font tag</font>'}
/>
```

- `resizable`: allows CSS `resize` on the editor container.
- `supportFontTag`: converts `<font color size face>` tags to `<span style>`; `size` 1–7 maps to 12/13/16/18/24/32/48px, with invalid values falling back to 14px. Disabled by default.
- `pastePlainText`: pastes rich content as plain text.

### Localization and Popup Container

```tsx
import RichEditor, { enUS, zhTW } from 'react-quill-rich-editor';

<RichEditor locale={enUS} placeholder="Start writing..." />;
<RichEditor locale={zhTW} />;
// Override only selected strings
<RichEditor locale={{ placeholder: 'Type here...' }} />;
```

The default locale is `zhCN`; `zhTW` and `enUS` are also exported. Popovers and modals mount to `document.body` by default; use `getPopupContainer` if you need to anchor them inside a scrollable container.

## API

### Props (`RichEditorProps`)

#### Content, Appearance, and State

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `value` | Controlled HTML content | `string` | - |
| `defaultValue` | Initial HTML content (uncontrolled) | `string` | - |
| `placeholder` | Placeholder shown when empty | `string` | `locale.placeholder` (`请输入内容`) |
| `className` | Extra class on the root container | `string` | - |
| `style` | Inline style on the root container | `CSSProperties` | - |
| `prefixCls` | Additional custom class on the root element | `string` | - |
| `readOnly` | Read-only mode | `boolean` | `false` |
| `tabIndex` | `tabindex` of the editable area | `number` | - |
| `loading` | Show loading overlay | `boolean` | `false` |
| `resizable` | Allow drag-to-resize | `boolean` | `false` |
| `locale` | Locale pack (including `emojiLanguage` / `emojiLabels`); partial overrides are supported | `Partial<RichEditorLocale>` | `zhCN` |
| `bounds` | Element or selector bounding Quill tooltips/popovers | `HTMLElement \| string \| null` | Component root |
| `scrollingContainer` | Quill scrolling container | `HTMLElement \| string \| null` | - |
| `getPopupContainer` | Parent node for popovers and modals | `(triggerNode: HTMLElement) => HTMLElement` | `() => document.body` |
| `popoverPlacement` | Placement of toolbar Popovers | `Placement` | `'top'` |
| `tooltipPlacement` | Placement of toolbar Tooltips | `Placement` | `'bottom'` |

`Placement` accepts: `'top'`, `'top-start'`, `'top-end'`, `'bottom'`, `'bottom-start'`, `'bottom-end'`, `'left'`, `'left-start'`, `'left-end'`, `'right'`, `'right-start'`, `'right-end'`.

#### Toolbar and Extensions

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `toolbar` | Toolbar groups; pass `[]` to hide the toolbar | `ToolbarItem[][]` | Default toolbar (see above) |
| `customEmoji` | Custom image emoji groups added as extra tabs in the emoji picker | `CustomEmojiGroup[]` | `[]` |
| `customLink` | Custom hyperlink toolbar buttons | `Record<string, CustomLinkConfig>` | `{}` |
| `customInsertValue` | Custom toolbar items that insert predefined values | `Record<string, CustomInsertValueConfig>` | `{}` |
| `supportFontTag` | Convert `<font>` tags into `<span style>` | `boolean` | `false` |
| `pastePlainText` | Paste rich content as plain text | `boolean` | `false` |

#### Images, Videos, and Attachments

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `imageDrop` | Enable image drag-and-drop / paste; ignored when `fileDrop` is enabled | `boolean` | `false` |
| `fileDrop` | Enable file drag-and-drop / paste; requires `customDropFile`; overrides `imageDrop` | `boolean` | `false` |
| `customDropImage` | Custom image upload for drag-and-drop / paste; effective when `imageDrop` is `true` | `(files: FileList \| DataTransferItemList, insert: InsertCallback<InsertImageInfo>) => void` | - |
| `customDropFile` | Custom file upload for drag-and-drop / paste; effective when `fileDrop` is `true` | `(files: FileList \| DataTransferItemList, insert: InsertCallback<InsertAttachmentInfo>) => void` | - |
| `customInsertImage` | Custom image chooser for the image dialog / toolbar button | `(insert: InsertCallback<InsertImageInfo>) => void` | - |
| `customInsertVideo` | Custom local video chooser; without it, local videos are embedded as Data URLs (≤10 MB) | `(insert: InsertCallback<InsertVideoInfo>) => void` | - |
| `customInsertAttachment` | Custom local attachment chooser; without it, local files are embedded as Data URLs | `(insert: InsertCallback<InsertAttachmentInfo>) => void` | - |
| `insertImageModalVisible` | Show the confirmation dialog before inserting an image; `false` calls `customInsertImage` directly | `boolean` | `true` |
| `insertAttachmentModalVisible` | Show the confirmation dialog before inserting an attachment; `false` calls `customInsertAttachment` directly | `boolean` | `true` |
| `insertImageTip` | Tip under the "Local image" source in the image dialog; `true` uses the locale default | `boolean \| ReactNode` | `true` |
| `insertAttachmentTip` | Tip under the attachment dialog action | `ReactNode` | - |
| `insertVideoTip` | Tip under the local video dialog action; `true` uses the locale default | `boolean \| ReactNode` | `true` |
| `insertLinkTip` | Tip under the link dialog input | `ReactNode` | - |
| `videoTagAttrs` | Extra attributes for inserted `<video>` elements (e.g. `width`, `height`, `poster`, `controls`) | `Record<string, string \| number \| boolean>` | - |

`InsertCallback<T>` is `(value: T | T[]) => void`, so every custom insertion callback accepts either one item or an array.

#### Events

| Prop | Description | Type |
| --- | --- | --- |
| `onChange` | Fired when content changes; the first argument is sanitized HTML | `(html: string, delta: Delta, source: EditorSource, editor: UnprivilegedEditor) => void` |
| `onSelectionChange` | Fired when the selection changes | `(range: EditorRange \| null, source: EditorSource, editor: UnprivilegedEditor) => void` |
| `onFocus` | Fired when the editor gains focus | `(range: EditorRange \| null, source: EditorSource, editor: UnprivilegedEditor) => void` |
| `onBlur` | Fired when the editor loses focus | `(range: EditorRange \| null, source: EditorSource, editor: UnprivilegedEditor) => void` |
| `onClickToolbarBtn` | Fired on toolbar clicks; return `false` to cancel the action. Values: `'link'`, `'image'`, `'video'`, `'attachment'` | `(action: string) => boolean \| void` |
| `onError` | Error notification handler; defaults to a built-in toast. Pass a no-op to silence | `(message: string) => void` |
| `onKeyPress` | Fired after a key is pressed and released | `(event: KeyboardEvent<HTMLDivElement>) => void` |
| `onKeyDown` | Fired when a key is pressed down | `(event: KeyboardEvent<HTMLDivElement>) => void` |
| `onKeyUp` | Fired when a key is released | `(event: KeyboardEvent<HTMLDivElement>) => void` |

### Toolbar Items

| Item | Description |
| --- | --- |
| `'link'` | Insert / edit hyperlink |
| `'bold'` / `'italic'` / `'underline'` / `'strike'` / `'code'` | Bold / italic / underline / strikethrough / inline code |
| `'header'` / `'font'` | Heading / font family; customize with `{ header: ['', '1', '2', '3'] }` or `{ font: ['', 'serif', 'monospace'] }`; the dropdown always includes the empty-string "Normal / Default font" reset option |
| `'color'` / `'background'` | Text color / background color; customize with `{ color: ['#000', '#f00'] }` or `{ background: [...] }` |
| `'size'` | Font size; customize with `{ size: ['32px', '16px', '14px'] }` |
| `{ align: '' \| 'center' \| 'right' \| 'justify' }` | Align left / center / right / justify |
| `{ list: 'ordered' \| 'bullet' }` | Ordered / bulleted list |
| `{ script: 'super' \| 'sub' }` | Superscript / subscript |
| `{ indent: '+1' \| '-1' }` | Increase / decrease indent |
| `{ direction: 'rtl' \| 'ltr' }` | Text direction |
| `'blockquote'` / `'code-block'` | Blockquote / code block |
| `'emoji'` | Emoji picker (built-in Unicode emojis + `customEmoji` groups) |
| `'image'` / `'video'` / `'attachment'` | Insert image / video / attachment |
| `'clean'` / `'formatPainter'` | Clear formatting / format painter |
| Keys of `customLink` | Custom hyperlink buttons |
| Keys of `customInsertValue` | Custom predefined-value buttons |

### Methods

Access `RichEditorRef` through `ref`:

```tsx
import { useRef } from 'react';
import RichEditor, { type RichEditorRef } from 'react-quill-rich-editor';

function Example() {
  const editorRef = useRef<RichEditorRef>(null);
  return (
    <>
      <RichEditor ref={editorRef} />
      <button onClick={() => editorRef.current?.focus()}>Focus</button>
      <button onClick={() => console.log(editorRef.current?.getEditor().getHTML())}>Read HTML</button>
    </>
  );
}
```

**RichEditorRef**

| Method | Description |
| --- | --- |
| `focus()` | Focus the editor |
| `blur()` | Blur the editor |
| `getEditor()` | Returns the Quill instance. Do not cache it or mutate its internal state directly, as that can desynchronize it from React's controlled value; call read methods on demand |

**`editor` argument of `onChange` / `onFocus` / `onBlur` / `onSelectionChange` (`UnprivilegedEditor`)**

| Method | Description |
| --- | --- |
| `getLength()` | Returns content length in characters (including the trailing newline) |
| `getText(index?, length?)` | Returns plain text (ends with a newline) |
| `getHTML()` | Returns sanitized HTML without `contenteditable` attributes; use this when persisting content |
| `getRawHTML()` | Returns sanitized raw HTML (preserving attributes such as `contenteditable`) |
| `getContents()` | Returns the full content as a Quill Delta |
| `getSelection()` | Returns `{ index, length }`, or `null` when unfocused |
| `getBounds(index, length?)` | Returns pixel position and dimensions relative to the editor container |
| `isEmptyContents()` | Checks whether the content contains only whitespace (spaces, newlines, tabs) |

**Common methods on the Quill instance returned by `getEditor()`**

In addition to the read-only accessors above, the Quill instance provides `deleteText(index, length)`, `insertText(index, text, formats?)`, `insertEmbed(index, type, value)`, `format(name, value)`, `formatText(range, name, value)`, `setSelection(range)`, `setContents(delta)`, and more. See the [Quill API docs](https://quilljs.com/docs/api/) for details. `getHTML()`, `getRawHTML()`, and `isEmptyContents()` are convenience methods attached by this component.

### Data Types

```ts
interface CustomEmojiGroup {
  name: string;                 // Tab label
  data: Array<{
    title: string;              // Tooltip and alt text
    url: string;                // Image URL
    className?: string;
  }>;
}

interface CustomLinkConfig {
  url: string | ((callback: (url: string) => void, prevValue?: string) => void);
  title?: string;
  className?: string;
}

interface CustomInsertValueConfig {
  title?: string;
  className?: string;
  editable?: boolean;           // Defaults to true
  showSearch?: boolean;         // Defaults to false
  searchPlaceholder?: string;
  option?: Array<{ title: string; value: string; editable?: boolean }>;
}

interface InsertImageInfo {
  src: string;
  width?: number | string;
  height?: number | string;
  [key: string]: unknown;
}

interface InsertVideoInfo {
  src: string;
  [key: string]: unknown;
}

interface InsertAttachmentInfo {
  url?: string;                 // Required when type is 'other'
  src?: string;                 // Required when type is 'image' | 'video'
  name?: string;                // Required when type is 'other'
  type?: 'video' | 'image' | 'other' | string;
  [key: string]: unknown;
}
```

### Exports

```ts
import RichEditor, { Quill, zhCN, zhTW, enUS } from 'react-quill-rich-editor';
import type {
  RichEditorProps, RichEditorRef, RichEditorLocale, EmojiLanguage, ToolbarItem, Placement,
  EditorInstance, EditorRange, EditorSource,
  EmojiItem, CustomEmojiGroup, CustomLinkConfig, CustomInsertValueConfig,
  CustomInsertValueOption, InsertImageInfo, InsertVideoInfo,
  InsertAttachmentInfo, InsertCallback, UnprivilegedEditor,
} from 'react-quill-rich-editor';
```

## Dependency Policy

| Dependency | Version Policy | Notes |
| --- | --- | --- |
| `quill` | **Pinned to `1.3.7`** | Core dependency; no caret / tilde ranges. Any upgrade requires separate evaluation and approval |
| `@floating-ui/react` | `^0.27.20` | Accessible Tooltip / Popover positioning |
| `react` / `react-dom` | `>=18` (peer) | Implemented with hooks + `forwardRef` + `useImperativeHandle` |

Icons are inline SVG and styles are plain CSS with custom properties for theming, with no heavyweight UI kit or iconfont dependency.

## Local Development

```bash
npm run dev        # Start the local demo (http://127.0.0.1:5173)
npm run build      # Emit dist/index.js (ESM), dist/index.cjs (CJS), dist/index.d.ts, dist/style.css
npm run typecheck  # Strict TypeScript check
npm run test       # Vitest + Testing Library
npm run test:coverage  # Generate text and lcov coverage reports
npm run lint       # ESLint 10 + typescript-eslint
```

## Project Structure

```
src/
  index.ts                  Public entry point (API exports only)
  RichEditor.tsx            Main component (state and composition)
  handlers.ts               Toolbar handler factory (reads latest context lazily)
  hooks/                    useToolbarBridge / useInsertMedia / useLinkTooltip / useFormatters
  types.ts / constants.ts   Types and constants
  core/                     React mount bridge, engine helpers, theme and extension registration
  blots/                    Custom Blots (emoji/image/link/size/video)
  modules/                  fileDrop / imageDrop / plainClipboard modules
  components/               Toolbar, EditorModals, Icon, Tooltip, Popover, Modal, Spin, Toast
  locale/                   zh_CN / zh_TW / en_US and types
  data/                     Built-in emoji list (Chinese aliases → Unicode)
  styles/index.css          Complete stylesheet (themeable via CSS variables)
test/                       Unit and component tests
demo/                       Vite interactive demo
```

## Implementation Notes

- Quill's toolbar connects through DOM class names (`ql-*`) and `handlers`; color, font size, emoji, and custom inserted values call the Quill API directly to minimize DOM side effects.
- Toolbar popovers are mutually exclusive and close automatically after selecting an emoji, color, font size, or preset value, returning focus to the editor. When `customInsertImage` / `customInsertVideo` / `customInsertAttachment` is provided, clicking the local-file action dismisses the tip modal immediately so it cannot block the host chooser; a later `insert` call still uses the selection captured at click time.
- Built-in emojis are native Unicode characters (401 Chinese aliases bundled with the package, ordered by popularity and theme, searchable by alias, with zero external image requests and no extra runtime dependencies) stored as plain text in Delta/HTML so they can be persisted directly without any alias mapping. Custom image emojis can be supplied as image URLs via `customEmoji`.
- All class names use the `rich-editor` prefix, and `prefixCls` can attach an additional custom class name.

## License

This project is licensed under [MIT](./LICENSE). Third-party license notices, including the full BSD-3-Clause text for Quill 1.3.7, are provided in [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md).
