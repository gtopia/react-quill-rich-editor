import { useState } from 'react';
import type { ReactNode } from 'react';

interface ExampleProps {
  id: string;
  title: string;
  description: string;
  code: string;
  children: ReactNode;
  output?: string;
  defaultOpen?: boolean;
}

export function Example({
  id,
  title,
  description,
  code,
  children,
  output,
  defaultOpen = false,
}: ExampleProps) {
  const [showCode, setShowCode] = useState(defaultOpen);
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="ex-section" id={id}>
      <div className="ex-head">
        <h2>{title}</h2>
        <button
          type="button"
          className="ex-toggle"
          aria-expanded={showCode}
          onClick={() => setShowCode((prev) => !prev)}
        >
          {showCode ? '收起代码' : '查看代码'}
        </button>
      </div>
      <p className="ex-desc">{description}</p>
      <div className="ex-stage">{children}</div>
      {showCode && (
        <div className="ex-code">
          <div className="ex-code-bar">
            <span>tsx</span>
            <button type="button" className="ex-copy" onClick={copyCode}>
              {copied ? '已复制' : '复制代码'}
            </button>
          </div>
          <pre>
            <code>{code}</code>
          </pre>
        </div>
      )}
      {output && (
        <div className="ex-output">
          <div className="ex-output-bar">输出 HTML</div>
          <pre>{output}</pre>
        </div>
      )}
    </section>
  );
}
