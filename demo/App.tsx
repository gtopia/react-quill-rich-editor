import { useRef, useState } from 'react';
import RichEditor, { enUS, zhCN, zhTW } from '../src';
import type { InsertCallback, InsertImageInfo, RichEditorLocale, RichEditorRef, ToolbarItem } from '../src';
import '../src/styles/index.css';
import './demo.css';
import { Example } from './Example';

type DemoLocale = 'zh_CN' | 'zh_TW' | 'en_US';

const LOCALE_MAP: Record<DemoLocale, RichEditorLocale> = {
  zh_CN: zhCN,
  zh_TW: zhTW,
  en_US: enUS,
};

const TOC = [
  { id: 'basic', label: '基本使用' },
  { id: 'size', label: '定制文字大小' },
  { id: 'color', label: '定制文字颜色' },
  { id: 'emoji', label: '定制表情包' },
  { id: 'insert-value', label: '扩展插入文本' },
  { id: 'custom-link', label: '扩展添加超链接' },
  { id: 'async-link', label: '自定义异步插入超链接' },
  { id: 'insert-image', label: '自定义插入图片' },
  { id: 'drop-image', label: '自定义拖入/粘贴图片' },
  { id: 'resizable', label: '拖拽改变大小' },
  { id: 'plain-text', label: '粘贴纯文本' },
  { id: 'lite', label: '轻量版' },
  { id: 'full', label: '完整版' },
  { id: 'api', label: 'API 速览' },
];

const SAMPLE_HTML =
  '<p>基于 <strong>Quill 1.3.7</strong> 的 React 富文本编辑器，支持 <em>斜体</em>、<u>下划线</u>、<a href="https://example.com">超链接</a> 与原生表情 😀。</p><p>试试工具栏中的字号、颜色、表情、图片与格式刷，或把文件直接拖进编辑区。</p>';

const TOOLBAR_SIZE: ToolbarItem[][] = [
  [{ size: ['32px', '24px', '20px', '18px', '16px', '14px', '12px'] }],
  ['bold', 'clean'],
];

const TOOLBAR_COLOR: ToolbarItem[][] = [
  [{ color: ['#1f2329', '#E53333', '#E56600', '#009900', '#337FE5', '#9933E5'] }],
  [{ background: ['#ffffff', '#FFE500', '#60D978', '#00D5FF', '#DFC5A4'] }],
  ['bold', 'clean'],
];

const TOOLBAR_EMOJI: ToolbarItem[][] = [['emoji', 'bold', 'clean']];

const TOOLBAR_PHRASES: ToolbarItem[][] = [['phrases', 'signature', 'bold', 'clean']];

const TOOLBAR_LINKS: ToolbarItem[][] = [['link', 'docLink', 'bold']];

const TOOLBAR_ASYNC_LINK: ToolbarItem[][] = [['link', 'asyncLink', 'bold']];

const TOOLBAR_IMAGE: ToolbarItem[][] = [['image', 'bold', 'clean']];

const TOOLBAR_DROP: ToolbarItem[][] = [['image', 'bold', 'clean']];

const TOOLBAR_LITE: ToolbarItem[][] = [['bold', 'italic'], ['emoji']];

const TOOLBAR_FULL: ToolbarItem[][] = [
  ['link', 'bold', 'italic', 'underline'],
  ['color', 'background'],
  [{ align: '' }, { align: 'center' }, { align: 'right' }, { align: 'justify' }],
  ['size'],
  [{ list: 'ordered' }, { list: 'bullet' }],
  ['emoji'],
  ['image', 'attachment'],
  ['video'],
  ['strike'],
  ['blockquote'],
  ['code-block'],
  [{ script: 'sub' }, { script: 'super' }],
  [{ indent: '-1' }, { indent: '+1' }],
  [{ direction: 'rtl' }],
  [{ header: ['', '1', '2', '3'] }],
  ['font', 'code'],
  ['clean', 'formatPainter'],
];

const emojiSvg = (label: string, bg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" rx="8" fill="${bg}"/><text x="16" y="22" font-size="15" text-anchor="middle" fill="#ffffff" font-family="sans-serif">${label}</text></svg>`,
  )}`;

const CUSTOM_EMOJI = [
  {
    name: '团队表情',
    data: [
      { title: '点赞', url: emojiSvg('赞', '#337FE5') },
      { title: '庆祝', url: emojiSvg('庆', '#00B42A') },
      { title: '注意', url: emojiSvg('注', '#FF7D00') },
    ],
  },
];

const CUSTOM_INSERT_VALUE = {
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
    title: '系统签名',
    editable: false,
    option: [{ title: '自动签名', value: '[客服小助手]' }],
  },
};

const CUSTOM_LINK = {
  docLink: {
    title: '插入文档链接',
    url: 'https://example.com/docs',
  },
};

const ASYNC_LINK = {
  asyncLink: {
    title: '异步获取链接',
    url: (setUrl: (url: string) => void) => {
      window.setTimeout(() => setUrl('https://example.com/docs/quick-start'), 400);
    },
  },
};

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const filesFromInput = (files: FileList | DataTransferItemList): File[] => {
  const result: File[] = [];
  for (let i = 0; i < files.length; i += 1) {
    const item = files[i];
    if (item instanceof File) {
      result.push(item);
    } else if (item.kind === 'file') {
      const file = item.getAsFile();
      if (file) result.push(file);
    }
  }
  return result;
};

const insertLocalImages = async (
  files: FileList | DataTransferItemList,
  insert: InsertCallback<InsertImageInfo>,
) => {
  const picked = filesFromInput(files).filter((file) => file.type.startsWith('image/'));
  const images = await Promise.all(
    picked.map(async (file) => ({ src: await readAsDataUrl(file), alt: file.name })),
  );
  if (images.length > 0) insert(images);
};

function Demo() {
  const basicRef = useRef<RichEditorRef>(null);
  const [html, setHtml] = useState(SAMPLE_HTML);
  const [locale, setLocale] = useState<DemoLocale>('zh_CN');
  const [readOnly, setReadOnly] = useState(false);
  const [installCopied, setInstallCopied] = useState(false);
  const activeLocale = LOCALE_MAP[locale];

  const copyInstall = async () => {
    try {
      await navigator.clipboard.writeText('npm install react-quill-rich-editor');
      setInstallCopied(true);
      window.setTimeout(() => setInstallCopied(false), 1600);
    } catch {
      setInstallCopied(false);
    }
  };

  const openLocalImagePicker = (insert: InsertCallback<InsertImageInfo>) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      if (input.files) void insertLocalImages(input.files, insert);
    };
    input.click();
  };

  return (
    <div className="demo-page">
      <header className="demo-header">
        <div className="demo-wrap demo-header-inner">
          <a className="demo-brand" href="#top">
            <span className="demo-brand-mark" aria-hidden="true">
              R
            </span>
            <span>react-quill-rich-editor</span>
            <span className="demo-version">v1.0.0</span>
          </a>
          <nav className="demo-nav" aria-label="全局设置">
            <label className="demo-check">
              <input
                type="checkbox"
                checked={readOnly}
                onChange={(event) => setReadOnly(event.target.checked)}
              />
              只读预览
            </label>
            <select
              aria-label="界面语言"
              value={locale}
              onChange={(event) => setLocale(event.target.value as DemoLocale)}
            >
              <option value="zh_CN">简体中文</option>
              <option value="zh_TW">繁體中文</option>
              <option value="en_US">English</option>
            </select>
            <a
              className="demo-link"
              href="https://github.com/gtopia/react-quill-rich-editor"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
            <a
              className="demo-link"
              href="https://www.npmjs.com/package/react-quill-rich-editor"
              target="_blank"
              rel="noreferrer"
            >
              npm
            </a>
          </nav>
        </div>
      </header>

      <div className="demo-wrap demo-layout" id="top">
        <aside className="demo-sidebar" aria-label="示例目录">
          <div className="demo-sidebar-title">示例目录</div>
          <ul>
            {TOC.map((item) => (
              <li key={item.id}>
                <a href={'#' + item.id}>{item.label}</a>
              </li>
            ))}
          </ul>
          <div className="demo-sidebar-note">基于 Quill 1.3.7 · MIT License</div>
        </aside>

        <main className="demo-main">
          <div className="demo-intro">
            <h1>React 富文本编辑器</h1>
            <p>
              基于 Quill 1.3.7 封装，内置表情、图片、视频、附件、格式刷与拖拽上传。下面的示例均对应组件真实 API，可直接编辑体验并复制代码。
            </p>
            <div className="demo-install">
              <code>npm install react-quill-rich-editor</code>
              <button type="button" className="demo-btn" onClick={copyInstall}>
                {installCopied ? '已复制' : '复制'}
              </button>
            </div>
          </div>

          <Example
            id="basic"
            title="基本使用"
            description="受控模式：传入 value 并通过 onChange 回传最新 HTML；使用 ref 可主动聚焦或获取 Quill 实例。"
            defaultOpen
            output={html}
            code={`import { useRef, useState } from 'react';
import RichEditor from 'react-quill-rich-editor';
import 'react-quill-rich-editor/style.css';

export function App() {
  const ref = useRef<RichEditorRef>(null);
  const [html, setHtml] = useState('<p>Hello</p>');
  return (
    <RichEditor
      ref={ref}
      value={html}
      onChange={(nextHtml) => setHtml(nextHtml)}
    />
  );
}`}
          >
            <RichEditor
              ref={basicRef}
              value={html}
              onChange={(nextHtml) => setHtml(nextHtml)}
              readOnly={readOnly}
              locale={activeLocale}
              placeholder={activeLocale.placeholder}
            />
            <div className="ex-actions">
              <button type="button" className="demo-btn" onClick={() => basicRef.current?.focus()}>
                聚焦编辑器
              </button>
              <button type="button" className="demo-btn" onClick={() => basicRef.current?.blur()}>
                失焦
              </button>
            </div>
          </Example>

          <Example
            id="size"
            title="定制文字大小"
            description="通过 toolbar 的 size 项传入自定义字号列表，输出为内联 font-size 样式。"
            code={`<RichEditor
  toolbar={[
    [{ size: ['32px', '24px', '20px', '18px', '16px', '14px', '12px'] }],
    ['bold', 'clean'],
  ]}
/>`}
          >
            <RichEditor
              defaultValue={SAMPLE_HTML}
              toolbar={TOOLBAR_SIZE}
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <Example
            id="color"
            title="定制文字颜色"
            description="分别配置 color 与 background 色板，不传数组时使用内置预设色板。"
            code={`<RichEditor
  toolbar={[
    [{ color: ['#1f2329', '#E53333', '#E56600', '#009900', '#337FE5', '#9933E5'] }],
    [{ background: ['#ffffff', '#FFE500', '#60D978', '#00D5FF', '#DFC5A4'] }],
    ['bold', 'clean'],
  ]}
/>`}
          >
            <RichEditor
              defaultValue={SAMPLE_HTML}
              toolbar={TOOLBAR_COLOR}
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <Example
            id="emoji"
            title="定制表情包"
            description="内置 401 个原生 Unicode 表情，支持按别名搜索；customEmoji 可附加自定义图片表情标签页。示例使用内联 SVG 数据，无外部图片请求。"
            code={`<RichEditor
  customEmoji={[
    {
      name: '团队表情',
      data: [
        { title: '点赞', url: '/assets/like.png' },
        { title: '庆祝', url: '/assets/party.png' },
        { title: '注意', url: '/assets/notice.png' },
      ],
    },
  ]}
/>`}
          >
            <RichEditor
              defaultValue={'<p>点击工具栏的表情按钮，可切换内置 Unicode 表情与「团队表情」标签页 😀</p>'}
              toolbar={TOOLBAR_EMOJI}
              customEmoji={CUSTOM_EMOJI}
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <Example
            id="insert-value"
            title="扩展插入文本（含不可编辑文本）"
            description="customInsertValue 可添加带搜索的常用语与不可编辑的系统签名；editable 为 false 的文本无法被用户修改。"
            code={`<RichEditor
  toolbar={[['phrases', 'signature', 'bold', 'clean']]}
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
      title: '系统签名',
      editable: false,
      option: [{ title: '自动签名', value: '[客服小助手]' }],
    },
  }}
/>`}
          >
            <RichEditor
              defaultValue={'<p>点击「常用语」搜索并插入文本，或点击「系统签名」插入不可编辑内容。</p>'}
              toolbar={TOOLBAR_PHRASES}
              customInsertValue={CUSTOM_INSERT_VALUE}
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <Example
            id="custom-link"
            title="扩展添加超链接"
            description="customLink 可在标准链接按钮之外追加自定义快捷链接按钮，url 支持静态地址或回调。"
            code={`<RichEditor
  toolbar={[['link', 'docLink', 'bold']]}
  customLink={{
    docLink: {
      title: '插入文档链接',
      url: 'https://example.com/docs',
    },
  }}
/>`}
          >
            <RichEditor
              defaultValue={'<p>选中一段文字后，点击「插入文档链接」即可快速添加超链接。</p>'}
              toolbar={TOOLBAR_LINKS}
              customLink={CUSTOM_LINK}
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <Example
            id="async-link"
            title="自定义异步插入超链接"
            description="customLink 的 url 传函数时，第一个参数为设置链接的回调，可在异步请求返回后再写入；本示例用定时器模拟接口。"
            code={`<RichEditor
  toolbar={[['link', 'asyncLink', 'bold']]}
  customLink={{
    asyncLink: {
      title: '异步获取链接',
      url: (setUrl) => {
        fetch('/api/link', { method: 'POST' })
          .then((res) => res.json())
          .then((data) => setUrl(data.url));
      },
    },
  }}
/>`}
          >
            <RichEditor
              defaultValue={'<p>选中文字后点击「异步获取链接」，约 0.4 秒后自动写入地址。</p>'}
              toolbar={TOOLBAR_ASYNC_LINK}
              customLink={ASYNC_LINK}
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <Example
            id="insert-image"
            title="自定义插入图片"
            description="默认图片按钮以 Data URL 嵌入；提供 customInsertImage 后可自行接管上传流程。本示例在浏览器本地读取文件并插入。"
            code={`<RichEditor
  customInsertImage={(insert) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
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
/>`}
          >
            <RichEditor
              defaultValue={'<p>点击工具栏的图片按钮选择本地图片，通过 customInsertImage 插入编辑区。</p>'}
              toolbar={TOOLBAR_IMAGE}
              customInsertImage={openLocalImagePicker}
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <Example
            id="drop-image"
            title="自定义拖入/粘贴图片"
            description="开启 imageDrop 后，拖入或粘贴图片会触发 customDropImage；同样可替换为上传到对象存储并返回 URL。"
            code={`<RichEditor
  imageDrop
  customDropImage={(files, insert) => {
    // 将 files 上传到服务器后调用 insert({ src: url })
    console.log(files);
  }}
/>`}
          >
            <RichEditor
              defaultValue={'<p>把本地图片拖进下方编辑区，或直接按 Ctrl/Cmd + V 粘贴图片。</p>'}
              toolbar={TOOLBAR_DROP}
              imageDrop
              customDropImage={insertLocalImages}
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <Example
            id="resizable"
            title="拖拽编辑器改变大小"
            description="resizable 开启原生 CSS 缩放，可拖动编辑器右下角调整高度。"
            code={`<RichEditor resizable />`}
          >
            <RichEditor
              defaultValue={'<p>拖动编辑区右下角可改变高度。</p>'}
              resizable
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <Example
            id="plain-text"
            title="支持粘贴纯文本"
            description="pastePlainText 为 true 时，粘贴的富文本会被清理为纯文本，适合从网页或 Word 复制内容。"
            code={`<RichEditor pastePlainText />`}
          >
            <RichEditor
              defaultValue={'<p>从任意网页复制带格式的文字，粘贴到这里只会保留纯文本。</p>'}
              pastePlainText
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <Example
            id="lite"
            title="轻量版"
            description="只保留加粗、斜体与表情，适合评论、客服对话等简洁场景。"
            code={`<RichEditor toolbar={[['bold', 'italic'], ['emoji']]} />`}
          >
            <RichEditor
              defaultValue={'<p>轻量工具栏示例：适合评论与即时消息输入。</p>'}
              toolbar={TOOLBAR_LITE}
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <Example
            id="full"
            title="完整版"
            description="展示全部内置工具栏分组，涵盖文字颜色、背景色、文字方向、标题、字体、行内代码、媒体与附件，以及格式刷。图片与视频均支持本地文件或链接插入。"
            code={`<RichEditor
  toolbar={[
    ['link', 'bold', 'italic', 'underline'],
    ['color', 'background'],
    [{ align: '' }, { align: 'center' }, { align: 'right' }, { align: 'justify' }],
    ['size'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['emoji'],
    ['image', 'attachment'],
    ['video'],
    ['strike'],
    ['blockquote'],
    ['code-block'],
    [{ script: 'sub' }, { script: 'super' }],
    [{ indent: '-1' }, { indent: '+1' }],
    [{ direction: 'rtl' }],
    [{ header: ['', '1', '2', '3'] }],
    ['font', 'code'],
    ['clean', 'formatPainter'],
  ]}
/>`}
          >
            <RichEditor
              defaultValue={SAMPLE_HTML}
              toolbar={TOOLBAR_FULL}
              readOnly={readOnly}
              locale={activeLocale}
            />
          </Example>

          <section className="ex-section" id="api">
            <div className="ex-head">
              <h2>API 速览</h2>
            </div>
            <p className="ex-desc">常用属性与 ref 方法；完整说明见项目 README。</p>
            <div className="api-table-wrap">
              <table className="api-table">
                <thead>
                  <tr>
                    <th>属性 / 方法</th>
                    <th>说明</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>value</code> / <code>defaultValue</code></td>
                    <td>受控 HTML 内容 / 非受控初始 HTML</td>
                  </tr>
                  <tr>
                    <td><code>onChange(html, delta, source, editor)</code></td>
                    <td>内容变化回调，第一个参数为最新 HTML</td>
                  </tr>
                  <tr>
                    <td><code>toolbar</code></td>
                    <td>二维数组，每个子数组为一个工具栏分组；传空数组隐藏工具栏</td>
                  </tr>
                  <tr>
                    <td><code>customEmoji</code></td>
                    <td>附加自定义图片表情标签页</td>
                  </tr>
                  <tr>
                    <td><code>customInsertValue</code></td>
                    <td>扩展插入预定义文本，支持搜索与不可编辑文本</td>
                  </tr>
                  <tr>
                    <td><code>customLink</code></td>
                    <td>扩展自定义快捷链接按钮，支持异步获取 URL</td>
                  </tr>
                  <tr>
                    <td><code>customInsertImage</code> / <code>customDropImage</code></td>
                    <td>自定义图片插入与拖入/粘贴上传逻辑</td>
                  </tr>
                  <tr>
                    <td><code>customInsertVideo</code> / <code>customInsertAttachment</code></td>
                    <td>自定义视频与附件选择器；不传时内置以 Data URL 插入本地文件</td>
                  </tr>
                  <tr>
                    <td><code>imageDrop</code> / <code>fileDrop</code></td>
                    <td>开启图片或文件拖入/粘贴；启用 fileDrop 时 imageDrop 失效</td>
                  </tr>
                  <tr>
                    <td><code>readOnly</code> / <code>loading</code> / <code>resizable</code></td>
                    <td>只读、加载遮罩、拖拽缩放</td>
                  </tr>
                  <tr>
                    <td><code>pastePlainText</code> / <code>supportFontTag</code></td>
                    <td>粘贴转纯文本 / 将 font 标签转换为 span 样式</td>
                  </tr>
                  <tr>
                    <td><code>locale</code></td>
                    <td>内置 zhCN、zhTW、enUS，也可传部分覆盖对象</td>
                  </tr>
                  <tr>
                    <td><code>ref.focus()</code> / <code>ref.blur()</code> / <code>ref.getEditor()</code></td>
                    <td>聚焦、失焦与获取 Quill 实例</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      <footer className="demo-wrap demo-footer">
        MIT License · Quill pinned at 1.3.7 ·{' '}
        <a href="https://github.com/gtopia/react-quill-rich-editor" target="_blank" rel="noreferrer">
          gtopia/react-quill-rich-editor
        </a>
      </footer>
    </div>
  );
}

export default Demo;
