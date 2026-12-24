import { useEffect, useRef } from 'react';

/** Keeps a stable ref pointing to the latest value — avoids re-subscribing Quill listeners. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}
