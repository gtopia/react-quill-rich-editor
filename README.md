# rich-editor

[English](./README.en.md) | 简体中文

基于 **Quill 1.3.7** 的 React 富文本编辑器，采用单组件库结构，包含完整目录、构建链路、类型定义与轻量 UI 依赖。

## 依赖策略

| 依赖 | 版本策略 | 说明 |
| --- | --- | --- |
| `quill` | **严格锁定 `1.3.7`** | 核心依赖，禁止 caret / tilde 范围；升级需单独评估与审核 |
| `@floating-ui/react` | `^0.27.20` | 提供可访问的 Tooltip / Popover 定位 |
| `react` / `react-dom` | `>=18` (peer) | 使用 hooks + `forwardRef` + `useImperativeHandle` 实现 |

图标为内联 SVG，样式为无预处理器的 CSS（通过 CSS 自定义属性支持主题覆盖），不引入重量级 UI 组件库或 iconfont 字体。

## 安装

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

## 使用

```bash
npm run dev        # 启动本地演示页 (http://127.0.0.1:5173)
npm run build      # 产出 dist/index.js (ESM)、dist/index.cjs (CJS)、dist/index.d.ts、dist/style.css
npm run typecheck  # TypeScript 严格类型检查
npm run test       # Vitest + Testing Library
npm run lint       # ESLint 10 + typescript-eslint
```

## 目录结构

```
src/
  index.ts                  公共入口（仅导出 API）
  RichEditor.tsx            主组件（hooks 实现）
  handlers.ts               Quill 工具栏 handler 工厂（延迟读取最新 context）
  types.ts / constants.ts   类型与常量
  quill/                    Quill 1.3.7 的 React 封装及纯工具函数
  formats/                  自定义 Blot（emoji/image/link/size/video）与一次性注册
  modules/                  fileDrop / imageDrop / plainClipboard 模块
  components/               Toolbar、Icon、Tooltip、Popover、Modal、Spin、Toast
  locale/                   zh_CN / zh_TW / en_US 及类型
  data/                     内置表情列表（中文别名 → Unicode 映射）
  styles/index.css          完整样式（CSS 变量可主题化）
test/                       单元测试与组件测试
demo/                       Vite 交互演示页
```

## 主要 API

`RichEditorProps` 提供以下配置：`value` / `defaultValue` / `placeholder` / `toolbar` / `customEmoji` / `customLink` / `customInsertValue` / `supportFontTag` / `pastePlainText` / `imageDrop` / `fileDrop` / `customDropImage` / `customDropFile` / `customInsertImage` / `customInsertVideo` / `customInsertAttachment` / `insertImageModalVisible` / `insertAttachmentModalVisible` / `insertImageTip` / `insertAttachmentTip` / `insertVideoTip` / `insertLinkTip` / `videoTagAttrs` / `loading` / `resizable` / `readOnly` / `popoverPlacement` / `tooltipPlacement` / `getPopupContainer` / `onClickToolbarBtn` / `onChange` / `onSelectionChange` / `onFocus` / `onBlur` / `onKeyPress` / `onKeyDown` / `onKeyUp`。

此外还提供：

- `locale?: Partial<RichEditorLocale>` — 直接传入语言包，默认 `zhCN`；同时导出 `zhCN` / `zhTW` / `enUS`。
- `onError?: (message: string) => void` — 自定义错误提示；默认使用内置轻量 Toast。
- `ref: RichEditorRef` — 暴露 `focus()` / `blur()` / `getEditor()`。
- `Quill` 命名导出，方便注册自定义 Blot。

## 实现说明

- Quill 工具栏通过 DOM 类名（`ql-*`）与 `handlers` 连接；颜色、字号、表情与自定义插入值直接调用 Quill API，减少 DOM 副作用。
- 内置表情采用原生 Unicode 字符（165 条中文别名映射，随包内置，零外部图片请求、零运行时依赖），以纯文本形式写入 Delta/HTML，可直接存储到后端。加载含 `img.portrait_icon` / `span.portrait_icon` 的 HTML 时会自动解析为纯 Unicode 文本；自定义图片表情可通过 `customEmoji` 传入图片 URL。
- 样式类名前缀统一为 `rich-editor`，可通过 `prefixCls` 附加自定义类名。

## 许可

本项目采用 [MIT](./LICENSE) 许可。第三方依赖的许可声明（含 Quill 1.3.7 的 BSD-3-Clause 全文）见 [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md)。
