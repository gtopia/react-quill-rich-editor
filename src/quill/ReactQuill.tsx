import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import type { Delta, Sources } from 'quill';
import { registerQuillExtensions } from '../formats/register';
import { RICH_EDITOR_THEME } from './theme';
import { cx } from '../utils/cx';
import { deepEqual } from '../utils/deepEqual';
import { useLatest } from '../utils/useLatest';
import type { UnprivilegedEditor } from '../types';
import {
  createEditor,
  isDeltaValue,
  isEqualValue,
  makeUnprivilegedEditor,
  setEditorContents,
  setEditorReadOnly,
  setEditorSelection,
  type QuillInstance,
} from './mixin';

export interface ReactQuillProps {
  id?: string;
  className?: string;
  style?: CSSProperties;
  theme?: string;
  readOnly?: boolean;
  value?: string | { ops: any[] };
  defaultValue?: string | { ops: any[] };
  placeholder?: string;
  tabIndex?: number;
  bounds?: HTMLElement | string | null;
  scrollingContainer?: HTMLElement | string | null;
  formats?: string[];
  modules?: Record<string, any>;
  children?: ReactNode;
  onChange?: (html: string, delta: Delta, source: Sources, editor: UnprivilegedEditor) => void;
  onSelectionChange?: (range: any, source: Sources, editor: UnprivilegedEditor) => void;
  onFocus?: (range: any, source: Sources, editor: UnprivilegedEditor) => void;
  onBlur?: (range: any, source: Sources, editor: UnprivilegedEditor) => void;
  onKeyPress?: (event: KeyboardEvent<HTMLDivElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
  onKeyUp?: (event: KeyboardEvent<HTMLDivElement>) => void;
}

export interface ReactQuillHandle {
  getEditor: () => QuillInstance | null;
  focus: () => void;
  blur: () => void;
}

const DIRTY_PROP_KEYS = ['modules', 'formats', 'bounds', 'theme', 'scrollingContainer', 'children'] as const;

/** React 18/19 wrapper around Quill 1.3.7. */
const ReactQuill = forwardRef<ReactQuillHandle, ReactQuillProps>(function ReactQuill(props, ref) {
  const {
    id,
    className,
    style,
    readOnly,
    tabIndex,
    onKeyPress,
    onKeyDown,
    onKeyUp,
    children,
  } = props;

  const isControlled = 'value' in props;
  const initialValue = isControlled ? (props.value ?? '') : (props.defaultValue ?? '');

  const editingAreaRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<QuillInstance | null>(null);
  const lastValueRef = useRef<string | { ops: any[] }>(initialValue);
  const lastSelectionRef = useRef<any>(null);
  const suppressChangeRef = useRef(false);
  const propsRef = useLatest(props);
  const dirtyPropsRef = useRef<unknown[]>(DIRTY_PROP_KEYS.map((key) => props[key]));
  const [generation, setGeneration] = useState(0);

  useImperativeHandle(
    ref,
    () => ({
      getEditor: () => editorRef.current,
      focus: () => editorRef.current?.focus(),
      blur: () => {
        if (editorRef.current) setEditorSelection(editorRef.current, null);
      },
    }),
    [],
  );

  // Recreate the Quill instance only when configuration props actually change.
  useEffect(() => {
    const nextDirty = DIRTY_PROP_KEYS.map((key) => propsRef.current[key]);
    const changed = nextDirty.some((val, i) => !deepEqual(val, dirtyPropsRef.current[i]));
    if (changed) {
      dirtyPropsRef.current = nextDirty;
      setGeneration((g) => g + 1);
    }
  }, [props.modules, props.formats, props.bounds, props.theme, props.scrollingContainer, children, propsRef]);

  // Create / destroy the Quill instance.
  useEffect(() => {
    const el = editingAreaRef.current;
    if (!el) return;

    // Quill mutates the container; reset it so Strict Mode remounts are safe.
    el.innerHTML = '';

    const current = propsRef.current;
    const config = {
      bounds: current.bounds,
      formats: current.formats,
      modules: current.modules ?? {},
      placeholder: current.placeholder,
      readOnly: current.readOnly,
      scrollingContainer: current.scrollingContainer,
      tabIndex: current.tabIndex,
      theme: current.theme ?? RICH_EDITOR_THEME,
    };

    registerQuillExtensions();
    const editor = createEditor(el, config);
    editorRef.current = editor;
    const unprivilegedEditor = makeUnprivilegedEditor(editor);

    const handleEditorChange = (
      eventType: string,
      rangeOrDelta: any,
      _oldRangeOrOldDelta: any,
      source: Sources,
    ) => {
      const callbacks = propsRef.current;
      if (eventType === 'text-change') {
        const currentContents = lastValueRef.current;
        const nextContents = isDeltaValue(currentContents)
          ? editor.getContents()
          : editor.getRawHTML();

        if (!isEqualValue(nextContents, currentContents)) {
          lastValueRef.current = nextContents;
          if (!suppressChangeRef.current) {
            callbacks.onChange?.(editor.root.innerHTML, rangeOrDelta, source, unprivilegedEditor);
          }
        }
      } else if (eventType === 'selection-change') {
        const nextSelection = rangeOrDelta;
        if (deepEqual(nextSelection, lastSelectionRef.current)) return;
        const hasGainedFocus = !lastSelectionRef.current && nextSelection;
        lastSelectionRef.current = nextSelection;
        callbacks.onSelectionChange?.(nextSelection, source, unprivilegedEditor);
        if (hasGainedFocus) {
          callbacks.onFocus?.(nextSelection, source, unprivilegedEditor);
        }
      }
    };

    editor.on('editor-change', handleEditorChange);

    if (lastValueRef.current) {
      suppressChangeRef.current = true;
      setEditorContents(editor, lastValueRef.current);
      suppressChangeRef.current = false;
    }

    return () => {
      editor.off('editor-change', handleEditorChange);
      editor.getModule?.('imageDrop')?.destroy?.();
      editor.getModule?.('fileDrop')?.destroy?.();
      editorRef.current = null;
      lastSelectionRef.current = null;
      el.innerHTML = '';
    };
  }, [generation, propsRef]);

  // Sync controlled value.
  useEffect(() => {
    if (!isControlled || !editorRef.current) return;
    const nextValue = props.value ?? '';
    if (isEqualValue(nextValue, lastValueRef.current)) return;
    suppressChangeRef.current = true;
    setEditorContents(editorRef.current, nextValue);
    lastValueRef.current = nextValue;
    suppressChangeRef.current = false;
  }, [isControlled, props.value]);

  // Sync readOnly.
  useEffect(() => {
    if (editorRef.current && readOnly !== undefined) {
      setEditorReadOnly(editorRef.current, readOnly);
    }
  }, [readOnly]);

  return (
    <div
      id={id}
      style={style}
      className={cx('quill', className)}
      onKeyPress={onKeyPress}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
    >
      <div key={generation} ref={editingAreaRef} tabIndex={tabIndex}>
        {children}
      </div>
    </div>
  );
});

export default ReactQuill;
