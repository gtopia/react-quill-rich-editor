# rich-editor

English | [简体中文](./README.md)

A React rich text editor built on **Quill 1.3.7**, packaged as a single-component library with a complete directory layout, build pipeline, type definitions, and lightweight UI dependencies.

## Dependency Policy

| Dependency | Version Policy | Notes |
| --- | --- | --- |
| `quill` | **Pinned to `1.3.7`** | Core dependency; no caret / tilde ranges. Any upgrade requires separate evaluation and approval |
| `@floating-ui/react` | `^0.27.20` | Accessible Tooltip / Popover positioning |
| `react` / `react-dom` | `>=18` (peer) | Implemented with hooks + `forwardRef` + `useImperativeHandle` |

Icons are inline SVG and styles are plain CSS with custom properties for theming, with no heavyweight UI kit or iconfont dependency.

## Installation

```bash
npm install rich-editor quill@1.3.7
```

```tsx
import { useState } from 'react';
import RichEditor from 'rich-editor';
import 'rich-editor/style.css';

export function App() {
  const [html, setHtml] = useState('<p>Hello</p>');
  return <RichEditor value={html} onChange={(nextHtml) => setHtml(nextHtml)} />;
}
```

## Scripts

```bash
npm run dev        # Start the local demo (http://127.0.0.1:5173)
npm run build      # Emit dist/index.js (ESM), dist/index.cjs (CJS), dist/index.d.ts, dist/style.css
npm run typecheck  # Strict TypeScript check
npm run test       # Vitest + Testing Library
npm run lint       # ESLint 10 + typescript-eslint
```

## Project Structure

```
src/
  index.ts                  Public entry point (API exports only)
  RichEditor.tsx            Main component (hooks implementation)
  handlers.ts               Quill toolbar handler factory (reads latest context lazily)
  types.ts / constants.ts   Types and constants
  quill/                    React wrapper for Quill 1.3.7 and pure utilities
  formats/                  Custom Blots (emoji/image/link/size/video) and one-time registration
  modules/                  fileDrop / imageDrop / plainClipboard modules
  components/               Toolbar, Icon, Tooltip, Popover, Modal, Spin, Toast
  locale/                   zh_CN / zh_TW / en_US and types
  data/                     Built-in emoji list (Chinese aliases → Unicode mapping)
  styles/index.css          Complete stylesheet (themeable via CSS variables)
test/                       Unit and component tests
demo/                       Vite interactive demo
```

## Main API

`RichEditorProps` provides: `value` / `defaultValue` / `placeholder` / `toolbar` / `customEmoji` / `customLink` / `customInsertValue` / `supportFontTag` / `pastePlainText` / `imageDrop` / `fileDrop` / `customDropImage` / `customDropFile` / `customInsertImage` / `customInsertVideo` / `customInsertAttachment` / `insertImageModalVisible` / `insertAttachmentModalVisible` / `insertImageTip` / `insertAttachmentTip` / `insertVideoTip` / `insertLinkTip` / `videoTagAttrs` / `loading` / `resizable` / `readOnly` / `popoverPlacement` / `tooltipPlacement` / `getPopupContainer` / `onClickToolbarBtn` / `onChange` / `onSelectionChange` / `onFocus` / `onBlur` / `onKeyPress` / `onKeyDown` / `onKeyUp`.

Additional API:

- `locale?: Partial<RichEditorLocale>` — Pass a locale pack directly, defaults to `zhCN`; `zhCN` / `zhTW` / `enUS` are also exported.
- `onError?: (message: string) => void` — Custom error notifications; defaults to the built-in lightweight Toast.
- `ref: RichEditorRef` — Exposes `focus()` / `blur()` / `getEditor()`.
- Named export `Quill` for registering custom Blots.

## Implementation Notes

- Quill's toolbar connects through DOM class names (`ql-*`) and `handlers`; color, font size, emoji, and custom inserted values call the Quill API directly to minimize DOM side effects.
- Built-in emojis are native Unicode characters (165 Chinese alias mappings bundled with the package, with zero external image requests and no extra runtime dependencies) stored as plain text in Delta/HTML so they can be persisted directly. HTML containing `img.portrait_icon` or `span.portrait_icon` is resolved to plain Unicode text; custom image emojis can be supplied as image URLs via `customEmoji`.
- All class names use the `rich-editor` prefix, and `prefixCls` can attach an additional custom class name.

## License

This project is licensed under [MIT](./LICENSE). Third-party license notices, including the full BSD-3-Clause text for Quill 1.3.7, are provided in [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md).
