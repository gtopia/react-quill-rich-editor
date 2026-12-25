<p align="right">🌐 <b>简体中文</b> · <a href="./README.en.md"><b>English →</b></a></p>

<div align="center">

# react-quill-rich-editor

<p align="center">
  基于 <b>Quill 1.3.7</b> 的 React 富文本编辑器<br/>
  内置表情、图片、视频、附件、格式刷与拖拽上传，开箱即用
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

[在线示例（GitHub Pages）](https://gtopia.github.io/react-quill-rich-editor/)

## 何时使用

当需要对信息内容及内容格式有更复杂的要求（富文本排版、表情、图片、视频、附件、超链接等）时，使用本组件进行内容编辑。

## 安装

```bash
npm install react-quill-rich-editor
```

`quill@1.3.7` 已作为精确版本写入本包的 `dependencies`，安装时会自动安装，无需手动指定；若宿主项目也依赖 `quill`，请保持同一版本以避免重复安装。

## 基本使用

```tsx
import { useState } from 'react';
import RichEditor from 'react-quill-rich-editor';
import 'react-quill-rich-editor/style.css';

export function App() {
  const [html, setHtml] = useState('<p>Hello</p>');
  return <RichEditor value={html} onChange={(nextHtml) => setHtml(nextHtml)} />;
}
```

`value` 为受控模式，每次内容变化都通过 `onChange` 回传最新 HTML；若只需初始值，改传 `defaultValue`（非受控模式）。保存富文本时建议使用 `onChange` 的第一个参数 `html`，或调用 `ref.current.getEditor().getHTML()`。

## 常见用法

### 定制工具栏

`toolbar` 为二维数组，每个子数组渲染为一个分组；传 `[]` 可隐藏工具栏。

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

默认工具栏与上面一致。可用工具栏项见 [工具栏项](#工具栏项)。

### 定制字号与颜色

```tsx
<RichEditor
  toolbar={[
    [{ size: ['32px', '24px', '18px', '16px', '14px', '12px'] }],
    [{ color: ['#000000', '#E53333', '#337FE5'] }],
    [{ background: ['#ffffff', '#FFE500', '#60D978'] }],
  ]}
/>
```

不传数组时使用内置预设色板与字号列表；字号通过 `customAttr` 格式输出为内联 `font-size`。

### 定制表情包

内置 401 个原生 Unicode 表情（按热度与主题分组，支持按中文别名搜索），以纯文本写入 Delta/HTML，后端可直接存储与检索。通过 `customEmoji` 可附加自定义图片表情标签页：

```tsx
<RichEditor
  customEmoji={[
    {
      name: '团队表情',
      data: [
        { title: '点赞', url: 'https://example.com/assets/like.png' },
        { title: '庆祝', url: 'https://example.com/assets/party.png', className: 'my-emoji' },
      ],
    },
  ]}
/>
```

内置表情点击后插入纯 Unicode 文本；`customEmoji` 图片表情以独立 embed 插入。

内置表情的悬浮标题与搜索关键词随 `locale.emojiLanguage` 切换：`zhCN` 使用简体中文别名、`zhTW` 使用繁体差异标签、`enUS` 使用英文 CLDR 短名；也可通过 `locale.emojiLabels` 按 Unicode 覆盖任意标题（优先级最高），这些都只影响 UI 展示，不改变输出的纯 Unicode 文本。

### 扩展插入文本（含不可编辑文本）

```tsx
<RichEditor
  toolbar={[['bold'], ['phrases'], ['signature']]}
  customInsertValue={{
    phrases: {
      title: '常用语',
      showSearch: true,
      searchPlaceholder: '搜索常用语',
      option: [
        { title: '欢迎咨询', value: '欢迎咨询，我们将尽快回复。' },
        { title: '稍后联系', value: '稍后与您联系。', editable: false },
      ],
    },
    signature: {
      title: '签名',
      className: 'my-signature-btn',
      editable: false,
      option: [{ title: '自动签名', value: '[系统签名]' }],
    },
  }}
/>
```

`editable: false` 的文本会以 `customAttr: { editable: false }` 标记，选项级配置优先级高于模块级配置。

### 扩展超链接与异步获取链接

```tsx
<RichEditor
  toolbar={[['link', 'crmLink', 'asyncLink', 'bold']]}
  customLink={{
    crmLink: {
      title: '插入工单链接',
      className: 'my-crm-btn',
      url: 'https://example.com/tickets',
    },
    asyncLink: {
      title: '异步获取链接',
      url: (setUrl, prevUrl) => {
        fetch('/api/link', { method: 'POST' })
          .then((res) => res.json())
          .then((data) => setUrl(data.url));
      },
    },
  }}
/>
```

`url` 为函数时，第一个参数是设置超链接的回调，第二个参数是当前选中文本已有的链接地址。

### 自定义插入图片

默认点击图片按钮会弹出提示框，可在「本地图片 / 图片链接」之间切换：本地图片以 Data URL 嵌入内容（体积较大，生产环境建议上传至服务器），图片链接则按 URL 直接加载；两种来源共用同一套分段切换面板。提供 `customInsertImage` 后可自行接管本地图片上传：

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

`insert` 接受单个 `InsertImageInfo` 或数组。设置 `insertImageModalVisible={false}` 可跳过提示弹窗，直接调用 `customInsertImage`。

### 自定义拖入 / 粘贴图片

```tsx
<RichEditor
  imageDrop
  customDropImage={(files, insert) => {
    const list = Array.from(files as FileList);
    Promise.all(list.map(uploadImage)).then((results) => insert(results));
  }}
/>
```

`imageDrop` 开启后，拖入或粘贴图片会触发 `customDropImage`；未设置时图片以 Data URL 嵌入。`fileDrop` 开启时 `imageDrop` 会被忽略。

### 自定义插入视频

```tsx
<RichEditor
  videoTagAttrs={{ width: 400, height: 270, controls: true }}
  customInsertVideo={(insert) => {
    // 上传本地视频或异步获取播放地址后调用 insert
    insert({ src: 'https://example.com/media/demo.mp4' });
  }}
/>
```

视频弹窗与图片弹窗共用同一套「本地 / 链接」分段切换面板，均默认选中「本地」来源，始终提供「本地视频 / 视频链接」两个选项：未设置 `customInsertVideo` 时，选择本地视频会读取文件并以 Data URL 插入（单个视频不超过 10 MB）；设置 `customInsertVideo` 后则改由自定义选择器接管，适合上传到服务器并返回播放地址。

### 自定义插入附件

```tsx
<RichEditor
  customInsertAttachment={(insert) => {
    insert({ type: 'other', url: 'https://example.com/files/report.pdf', name: 'report.pdf' });
  }}
/>
```

未提供 `customInsertAttachment` 时，点击「选择本地文件」会读取本地文件并以 Data URL 作为附件地址插入；大文件建议提供 `customInsertAttachment` 上传到服务器。附件以带 `data-ql-link-type="attachment"`、`download` 与 `contenteditable="false"` 的超链接形式插入，显示文本前缀取自 `locale.file`（简体中文 `[文件] `、繁体中文 `[檔案] `、英文 `[File] `）。设置 `insertAttachmentModalVisible={false}` 可跳过提示弹窗。

### 自定义拖入 / 粘贴文件

```tsx
<RichEditor
  fileDrop
  customDropFile={(files, insert) => {
    // files: FileList | DataTransferItemList
    // 上传后按类型回传：video / image 使用 src，other 使用 url + name
    insert([
      { type: 'other', url: 'https://example.com/files/a.pdf', name: 'a.pdf' },
      { type: 'image', src: 'https://example.com/images/b.png' },
    ]);
  }}
/>
```

`fileDrop` 需搭配 `customDropFile`。单次插入多个不同类型的文件时，按 **video → image → other** 的顺序排列；附件前缀与工具栏插入附件一致，均取自 `locale.file`。

### 拖拽改变大小、font 标签与纯文本粘贴

```tsx
<RichEditor
  resizable
  supportFontTag
  pastePlainText
  defaultValue={'<font color="#f00" size="3">旧式字体标签</font>'}
/>
```

- `resizable`：允许通过 CSS `resize` 拖拽改变编辑区域大小。
- `supportFontTag`：将输入的 `<font color size face>` 标签转换为 `<span style>`，`size` 1–7 依次映射为 12/13/16/18/24/32/48px，非法值回退 14px；默认关闭。
- `pastePlainText`：粘贴富文本时仅保留纯文本。

### 多语言与弹窗挂载节点

```tsx
import RichEditor, { enUS, zhTW } from 'react-quill-rich-editor';

<RichEditor locale={enUS} placeholder="Start writing..." />;
<RichEditor locale={zhTW} />;
// 仅覆盖部分文案
<RichEditor locale={{ placeholder: '请输入正文...' }} />;
```

默认语言包为 `zhCN`；同时导出 `zhTW`、`enUS`。弹出菜单与模态框默认挂载到 `document.body`，遇到滚动容器内的定位问题时可通过 `getPopupContainer` 指定容器。

## API

### 属性（`RichEditorProps`）

#### 内容、外观与状态

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `value` | 受控模式的编辑器 HTML 内容 | `string` | - |
| `defaultValue` | 非受控模式的初始 HTML 内容 | `string` | - |
| `placeholder` | 内容为空时的占位文案 | `string` | `locale.placeholder`（`请输入内容`） |
| `className` | 容器额外类名 | `string` | - |
| `style` | 容器行内样式 | `CSSProperties` | - |
| `prefixCls` | 附加到根元素的自定义类名 | `string` | - |
| `readOnly` | 只读模式 | `boolean` | `false` |
| `tabIndex` | 编辑区域的 `tabindex` | `number` | - |
| `loading` | 显示加载遮罩 | `boolean` | `false` |
| `resizable` | 允许拖拽改变编辑区域大小 | `boolean` | `false` |
| `locale` | 语言包（含 `emojiLanguage` / `emojiLabels`），可只传需要覆盖的字段 | `Partial<RichEditorLocale>` | `zhCN` |
| `bounds` | Quill 工具提示/弹层的边界元素或选择器 | `HTMLElement \| string \| null` | 组件根节点 |
| `scrollingContainer` | Quill 滚动容器 | `HTMLElement \| string \| null` | - |
| `getPopupContainer` | 弹出菜单与模态框的挂载父节点 | `(triggerNode: HTMLElement) => HTMLElement` | `() => document.body` |
| `popoverPlacement` | 工具栏 Popover 弹出位置 | `Placement` | `'top'` |
| `tooltipPlacement` | 工具栏 Tooltip 弹出位置 | `Placement` | `'bottom'` |

`Placement` 可取：`'top'`、`'top-start'`、`'top-end'`、`'bottom'`、`'bottom-start'`、`'bottom-end'`、`'left'`、`'left-start'`、`'left-end'`、`'right'`、`'right-start'`、`'right-end'`。

#### 工具栏与扩展

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `toolbar` | 工具栏分组配置，传 `[]` 隐藏工具栏 | `ToolbarItem[][]` | 默认工具栏（见上文） |
| `customEmoji` | 自定义图片表情分组，作为表情面板的附加标签页 | `CustomEmojiGroup[]` | `[]` |
| `customLink` | 扩展超链接按钮配置 | `Record<string, CustomLinkConfig>` | `{}` |
| `customInsertValue` | 扩展插入预设文本的配置 | `Record<string, CustomInsertValueConfig>` | `{}` |
| `supportFontTag` | 是否将 `<font>` 标签转换为 `<span style>` | `boolean` | `false` |
| `pastePlainText` | 粘贴富文本时转换为纯文本 | `boolean` | `false` |

#### 图片、视频与附件

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `imageDrop` | 支持拖入 / 粘贴图片；`fileDrop` 开启时失效 | `boolean` | `false` |
| `fileDrop` | 支持拖入 / 粘贴文件，需搭配 `customDropFile`；开启时 `imageDrop` 失效 | `boolean` | `false` |
| `customDropImage` | 自定义拖入 / 粘贴图片上传逻辑，`imageDrop` 为 `true` 时有效 | `(files: FileList \| DataTransferItemList, insert: InsertCallback<InsertImageInfo>) => void` | - |
| `customDropFile` | 自定义拖入 / 粘贴文件上传逻辑，`fileDrop` 为 `true` 时有效 | `(files: FileList \| DataTransferItemList, insert: InsertCallback<InsertAttachmentInfo>) => void` | - |
| `customInsertImage` | 自定义点击插入图片 / 选择本地图片的逻辑 | `(insert: InsertCallback<InsertImageInfo>) => void` | - |
| `customInsertVideo` | 自定义本地视频选择器；未提供时内置以 Data URL 插入本地视频（≤10 MB） | `(insert: InsertCallback<InsertVideoInfo>) => void` | - |
| `customInsertAttachment` | 自定义本地附件选择器；未提供时内置以 Data URL 插入本地文件 | `(insert: InsertCallback<InsertAttachmentInfo>) => void` | - |
| `insertImageModalVisible` | 插入图片时是否展示提示弹窗；设为 `false` 时直接调用 `customInsertImage` | `boolean` | `true` |
| `insertAttachmentModalVisible` | 插入附件时是否展示提示弹窗；设为 `false` 时直接调用 `customInsertAttachment` | `boolean` | `true` |
| `insertImageTip` | 图片弹窗「本地图片」来源下的操作提示；`true` 使用语言包默认文案 | `boolean \| ReactNode` | `true` |
| `insertAttachmentTip` | 附件弹窗的操作提示 | `ReactNode` | - |
| `insertVideoTip` | 本地视频弹窗的操作提示；`true` 使用语言包默认文案 | `boolean \| ReactNode` | `true` |
| `insertLinkTip` | 超链接弹窗输入框下方的提示 | `ReactNode` | - |
| `videoTagAttrs` | 插入 `<video>` 时附加的标签属性（如 `width`、`height`、`poster`、`controls`） | `Record<string, string \| number \| boolean>` | - |

`InsertCallback<T>` 定义为 `(value: T | T[]) => void`，因此所有自定义插入回调都支持一次插入单个或多个条目。

#### 事件回调

| 属性 | 说明 | 类型 |
| --- | --- | --- |
| `onChange` | 内容变化时的回调，第一个参数为编辑器当前 HTML | `(html: string, delta: Delta, source: EditorSource, editor: UnprivilegedEditor) => void` |
| `onSelectionChange` | 选区变化时的回调 | `(range: EditorRange \| null, source: EditorSource, editor: UnprivilegedEditor) => void` |
| `onFocus` | 编辑器获得焦点时的回调 | `(range: EditorRange \| null, source: EditorSource, editor: UnprivilegedEditor) => void` |
| `onBlur` | 编辑器失去焦点时的回调 | `(range: EditorRange \| null, source: EditorSource, editor: UnprivilegedEditor) => void` |
| `onClickToolbarBtn` | 点击工具栏按钮的回调；返回 `false` 可阻止对应操作。取值为 `'link'`、`'image'`、`'video'`、`'attachment'` | `(action: string) => boolean \| void` |
| `onError` | 错误提示回调；默认使用内置轻量 Toast，传入空函数可静默 | `(message: string) => void` |
| `onKeyPress` | 按键按下并释放后的回调 | `(event: KeyboardEvent<HTMLDivElement>) => void` |
| `onKeyDown` | 按键按下时的回调 | `(event: KeyboardEvent<HTMLDivElement>) => void` |
| `onKeyUp` | 按键释放时的回调 | `(event: KeyboardEvent<HTMLDivElement>) => void` |

### 工具栏项

| 工具栏项 | 说明 |
| --- | --- |
| `'link'` | 插入 / 编辑超链接 |
| `'bold'` / `'italic'` / `'underline'` / `'strike'` / `'code'` | 粗体 / 斜体 / 下划线 / 删除线 / 行内代码 |
| `'header'` / `'font'` | 标题 / 字体，可写成 `{ header: ['', '1', '2', '3'] }`、`{ font: ['', 'serif', 'monospace'] }` 定制选项；下拉面板始终包含空字符串对应的「正文 / 默认字体」重置项 |
| `'color'` / `'background'` | 文字颜色 / 背景色，可写成 `{ color: ['#000', '#f00'] }`、`{ background: [...] }` 定制色板 |
| `'size'` | 字号，可写成 `{ size: ['32px', '16px', '14px'] }` 定制字号列表 |
| `{ align: '' \| 'center' \| 'right' \| 'justify' }` | 左对齐 / 居中 / 右对齐 / 两端对齐 |
| `{ list: 'ordered' \| 'bullet' }` | 有序列表 / 无序列表 |
| `{ script: 'super' \| 'sub' }` | 上标 / 下标 |
| `{ indent: '+1' \| '-1' }` | 增加 / 减少缩进 |
| `{ direction: 'rtl' \| 'ltr' }` | 文字方向 |
| `'blockquote'` / `'code-block'` | 块引用 / 代码块 |
| `'emoji'` | 表情面板（内置 Unicode 表情 + `customEmoji` 分组） |
| `'image'` / `'video'` / `'attachment'` | 插入图片 / 视频 / 附件 |
| `'clean'` / `'formatPainter'` | 清除格式 / 格式刷 |
| `customLink` 的键名 | 自定义超链接按钮 |
| `customInsertValue` 的键名 | 自定义插入预设文本按钮 |

### 方法

通过 `ref` 获取 `RichEditorRef`：

```tsx
import { useRef } from 'react';
import RichEditor, { type RichEditorRef } from 'react-quill-rich-editor';

function Example() {
  const editorRef = useRef<RichEditorRef>(null);
  return (
    <>
      <RichEditor ref={editorRef} />
      <button onClick={() => editorRef.current?.focus()}>聚焦</button>
      <button onClick={() => console.log(editorRef.current?.getEditor().getHTML())}>读取 HTML</button>
    </>
  );
}
```

**RichEditorRef**

| 方法 | 说明 |
| --- | --- |
| `focus()` | 使编辑器获得焦点 |
| `blur()` | 使编辑器失去焦点 |
| `getEditor()` | 返回 Quill 实例。请勿缓存该实例或直接修改其内部状态，以免与 React 受控值不同步；读取内容请临时调用其方法 |

**`onChange` / `onFocus` / `onBlur` / `onSelectionChange` 的 `editor` 参数（`UnprivilegedEditor`）**

| 方法 | 说明 |
| --- | --- |
| `getLength()` | 返回内容长度（字符数，包含末尾换行符） |
| `getText(index?, length?)` | 返回纯文本内容（末尾包含一个换行符） |
| `getHTML()` | 返回经过安全过滤、且不含 `contenteditable` 属性的完整 HTML，保存富文本时应使用此 API |
| `getRawHTML()` | 返回经过安全过滤的原始 HTML（保留 `contenteditable` 等属性） |
| `getContents()` | 返回 Quill Delta 格式的完整内容 |
| `getSelection()` | 返回当前选区 `{ index, length }`；编辑器失焦时返回 `null` |
| `getBounds(index, length?)` | 返回指定位置相对于编辑器容器的像素位置与尺寸 |
| `isEmptyContents()` | 检查内容是否全为空字符（空格、回车、制表符） |

**`getEditor()` 返回的 Quill 实例常用方法**

除上面的只读访问器外，Quill 实例还提供 `deleteText(index, length)`、`insertText(index, text, formats?)`、`insertEmbed(index, type, value)`、`format(name, value)`、`formatText(range, name, value)`、`setSelection(range)`、`setContents(delta)` 等方法，完整说明见 [Quill 官方文档](https://quilljs.com/docs/api/)。`getHTML()`、`getRawHTML()`、`isEmptyContents()` 为本组件在 Quill 实例上附加的便捷方法。

### 数据结构

```ts
interface CustomEmojiGroup {
  name: string;                 // 标签页名称
  data: Array<{
    title: string;              // 悬浮提示与 alt
    url: string;                // 图片地址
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
  editable?: boolean;           // 默认 true
  showSearch?: boolean;         // 默认 false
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
  url?: string;                 // type 为 'other' 时必填
  src?: string;                 // type 为 'image' | 'video' 时必填
  name?: string;                // type 为 'other' 时必填
  type?: 'video' | 'image' | 'other' | string;
  [key: string]: unknown;
}
```

### 导出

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

## 依赖策略

| 依赖 | 版本策略 | 说明 |
| --- | --- | --- |
| `quill` | **严格锁定 `1.3.7`** | 核心依赖，禁止 caret / tilde 范围；升级需单独评估与审核 |
| `@floating-ui/react` | `^0.27.20` | 提供可访问的 Tooltip / Popover 定位 |
| `react` / `react-dom` | `>=18` (peer) | 使用 hooks + `forwardRef` + `useImperativeHandle` 实现 |

图标为内联 SVG，样式为无预处理器的 CSS（通过 CSS 自定义属性支持主题覆盖），不引入重量级 UI 组件库或 iconfont 字体。

## 本地开发

```bash
npm run dev        # 启动本地演示页 (http://127.0.0.1:5173)
npm run build      # 产出 dist/index.js (ESM)、dist/index.cjs (CJS)、dist/index.d.ts、dist/style.css
npm run typecheck  # TypeScript 严格类型检查
npm run test       # Vitest + Testing Library
npm run test:coverage  # 生成文本与 lcov 覆盖率报告
npm run lint       # ESLint 10 + typescript-eslint
```

## 目录结构

```
src/
  index.ts                  公共入口（仅导出 API）
  RichEditor.tsx            主组件（状态与编排）
  handlers.ts               工具栏 handler 工厂（延迟读取最新上下文）
  hooks/                    useToolbarBridge / useInsertMedia / useLinkTooltip / useFormatters
  types.ts / constants.ts   类型与常量
  core/                     React 挂载桥接、引擎操作、主题与扩展注册
  blots/                    自定义 Blot（emoji/image/link/size/video）
  modules/                  fileDrop / imageDrop / plainClipboard 模块
  components/               Toolbar、EditorModals、Icon、Tooltip、Popover、Modal、Spin、Toast
  locale/                   zh_CN / zh_TW / en_US 及类型
  data/                     内置表情列表（中文别名 → Unicode）
  styles/index.css          完整样式（CSS 变量可主题化）
test/                       单元测试与组件测试
demo/                       Vite 交互演示页
```

## 实现说明

- Quill 工具栏通过 DOM 类名（`ql-*`）与 `handlers` 连接；颜色、字号、表情与自定义插入值直接调用 Quill API，减少 DOM 副作用。
- 工具栏 Popover 互斥展开，选中表情、颜色、字号或预设值后自动关闭并将光标交还编辑器；提供 `customInsertImage` / `customInsertVideo` / `customInsertAttachment` 时，点击「选择本地…」会立即关闭提示弹窗，避免遮挡宿主选择器，随后调用 `insert` 仍按点击时的选区插入。
- 内置表情采用原生 Unicode 字符（401 条中文别名，按热度与主题排序，支持按别名搜索，随包内置，零外部图片请求、零运行时依赖），以纯文本形式写入 Delta/HTML，可直接存储到后端，无需额外别名映射；自定义图片表情可通过 `customEmoji` 传入图片 URL。
- 样式类名前缀统一为 `rich-editor`，可通过 `prefixCls` 附加自定义类名。

## 许可

本项目采用 [MIT](./LICENSE) 许可。第三方依赖的许可声明（含 Quill 1.3.7 的 BSD-3-Clause 全文）见 [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md)。
