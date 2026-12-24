import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

type ToastItem = { id: number; message: string };

let nextId = 0;
let notify: ((message: string) => void) | null = null;
let host: HTMLDivElement | null = null;
const queue: ToastItem[] = [];

/** Built-in error toast — can be replaced via the `onError` prop. */
export function showError(message: string): void {
  if (notify) {
    notify(message);
    return;
  }
  if (typeof document === 'undefined') return;
  queue.push({ id: ++nextId, message });
  if (!host) {
    host = document.createElement('div');
    host.className = 'rich-editor-toast-host';
    document.body.appendChild(host);
    createRoot(host).render(<ToastHost />);
  }
}

function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>(() => queue.splice(0, queue.length));

  useEffect(() => {
    const dismiss = (id: number) => setItems((prev) => prev.filter((item) => item.id !== id));
    notify = (message: string) => {
      const id = ++nextId;
      setItems((prev) => [...prev, { id, message }]);
      setTimeout(() => dismiss(id), 3000);
    };
    items.forEach((item) => setTimeout(() => dismiss(item.id), 3000));
    return () => {
      notify = null;
    };
    // Initial items are scheduled once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!items.length) return null;
  return (
    <>
      {items.map((item) => (
        <div key={item.id} className="rich-editor-toast" role="alert">
          {item.message}
        </div>
      ))}
    </>
  );
}
