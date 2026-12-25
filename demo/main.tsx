import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import RichEditor, { enUS, zhCN, zhTW } from '../src';
import type { RichEditorLocale, RichEditorRef, ToolbarItem } from '../src';
import '../src/styles/index.css';
import './demo.css';

type DemoLocale = 'zh_CN' | 'zh_TW' | 'en_US';

const DEMO_TOOLBAR: ToolbarItem[][] = [
  ['link', 'demoLink', 'bold', 'italic', 'underline'],
  ['size'],
  ['color'],
  [{ align: '' }, { align: 'center' }, { align: 'right' }],
  [{ list: 'ordered' }, { list: 'bullet' }],
  ['emoji'],
  ['image'],
  ['clean', 'formatPainter'],
];

const LOCALE_MAP: Record<DemoLocale, RichEditorLocale> = {
  zh_CN: zhCN,
  zh_TW: zhTW,
  en_US: enUS,
};

const INITIAL_CONTENT = `
  <p>这是一段可编辑的示例内容，支持 <strong>加粗</strong>、<em>斜体</em>、<u>下划线</u>、<a href="https://example.com">超链接</a> 与字体颜色。</p>
  <p>试试工具栏中的字号、表情、图片与格式刷，或把文件直接拖进编辑区。</p>
`;

function Demo() {
  const editorRef = useRef<RichEditorRef>(null);
  const [html, setHtml] = useState(INITIAL_CONTENT);
  const [locale, setLocale] = useState<DemoLocale>('zh_CN');
  const [readOnly, setReadOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resizable, setResizable] = useState(false);
  const [pastePlainText, setPastePlainText] = useState(false);

  return (
    <div className="demo-page">
      <header className="demo-header">
        <div className="demo-wrap demo-header-inner">
          <div className="demo-brand">
            <span className="demo-brand-mark" aria-hidden="true">R</span>
            <span>react-quill-rich-editor</span>
            <span className="demo-version">Quill 1.3.7</span>
          </div>
          <nav className="demo-nav" aria-label="demo controls">
            <label>
              <input
                type="checkbox"
                checked={readOnly}
                onChange={(e) => setReadOnly(e.target.checked)}
              />
              只读
            </label>
            <label>
              <input
                type="checkbox"
                checked={resizable}
                onChange={(e) => setResizable(e.target.checked)}
              />
              可缩放
            </label>
            <label>
              <input
                type="checkbox"
                checked={pastePlainText}
                onChange={(e) => setPastePlainText(e.target.checked)}
              />
              纯文本粘贴
            </label>
            <label>
              <input
                type="checkbox"
                checked={loading}
                onChange={(e) => setLoading(e.target.checked)}
              />
              加载态
            </label>
            <select value={locale} onChange={(e) => setLocale(e.target.value as DemoLocale)}>
              <option value="zh_CN">简体中文</option>
              <option value="zh_TW">繁體中文</option>
              <option value="en_US">English</option>
            </select>
          </nav>
        </div>
      </header>

      <main className="demo-wrap demo-main">
        <div className="demo-intro">
          <h1>一个组件，完整的富文本编辑能力</h1>
          <p>基于 Quill 1.3.7，独立封装工具栏、表情、图片、视频、附件与拖拽上传，React 18/19 可用。</p>
        </div>

        <section className="demo-editor-card" aria-label="编辑器演示">
          <RichEditor
            ref={editorRef}
            value={html}
            onChange={(nextHtml) => setHtml(nextHtml)}
            readOnly={readOnly}
            loading={loading}
            resizable={resizable}
            pastePlainText={pastePlainText}
            locale={LOCALE_MAP[locale]}
            toolbar={DEMO_TOOLBAR}
            customLink={{
              demoLink: { title: '插入示例链接', url: 'https://example.com' },
            }}
            imageDrop
            placeholder={LOCALE_MAP[locale].placeholder}
            onError={(message) => console.warn('[react-quill-rich-editor]', message)}
          />
        </section>

        <section className="demo-output">
          <div className="demo-output-head">
            <h2>输出 HTML</h2>
            <button
              type="button"
              className="demo-btn"
              onClick={() => {
                editorRef.current?.focus();
              }}
            >
              聚焦编辑器
            </button>
          </div>
          <pre>{html}</pre>
        </section>
      </main>

      <footer className="demo-wrap demo-footer">MIT License · Quill pinned at 1.3.7</footer>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Demo />);
