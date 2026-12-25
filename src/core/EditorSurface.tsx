import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import type { Delta } from 'quill';
import { deepEqual } from '../utils/deepEqual';
import { useLatest } from '../utils/useLatest';
import type { EditorRange, EditorSource, UnprivilegedEditor } from '../types';
import {
  createEditor,
  createUnprivilegedEditor,
  setEditorContents,
  setEditorReadOnly,
  setEditorSelection,
  type EditorEngine,
} from './editorEngine';
import { registerEditorExtensions } from './register';
import { EDITOR_THEME } from './theme';

export interface EditorSurfaceProps {
  className?: string;
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  readOnly?: boolean;
  tabIndex?: number;
  bounds?: HTMLElement | string | null;
  scrollingContainer?: HTMLElement | string | null;
  modules?: Record<string, any>;
  onChange?: (html: string, delta: Delta, source: EditorSource, editor: UnprivilegedEditor) => void;
  onSelectionChange?: (
    range: EditorRange | null,
    source: EditorSource,
    editor: UnprivilegedEditor,
  ) => void;
  onFocus?: (range: EditorRange | null, source: EditorSource, editor: UnprivilegedEditor) => void;
  onKeyPress?: (event: KeyboardEvent<HTMLDivElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
  onKeyUp?: (event: KeyboardEvent<HTMLDivElement>) => void;
}

export interface EditorSurfaceHandle {
  getEditor: () => EditorEngine | null;
  focus: () => void;
  blur: () => void;
}

interface EngineMountProps {
  value?: string;
  defaultValue?: string;
  isControlled: boolean;
  modules?: Record<string, any>;
  placeholder?: string;
  readOnly?: boolean;
  tabIndex?: number;
  bounds?: HTMLElement | string | null;
  scrollingContainer?: HTMLElement | string | null;
  onChange?: EditorSurfaceProps['onChange'];
  onSelectionChange?: EditorSurfaceProps['onSelectionChange'];
  onFocus?: EditorSurfaceProps['onFocus'];
}

interface EngineMountHandle {
  getEditor: () => EditorEngine | null;
  focus: () => void;
  blur: () => void;
}

/** Owns one engine instance for the lifetime of a single structural configuration. */
const EngineMount = forwardRef<EngineMountHandle, EngineMountProps>(
  function EngineMount(props, ref) {
    const { value, defaultValue, isControlled, readOnly, tabIndex } = props;
    const containerRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<EditorEngine | null>(null);
    const lastValueRef = useRef(isControlled ? (value ?? '') : (defaultValue ?? ''));
    const lastSelectionRef = useRef<EditorRange | null>(null);
    const suppressChangeRef = useRef(false);
    const propsRef = useLatest(props);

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

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      // The engine mutates its container; reset it so Strict Mode remounts are safe.
      el.innerHTML = '';
      const config = propsRef.current;
      registerEditorExtensions();
      const editor = createEditor(el, {
        bounds: config.bounds,
        modules: config.modules ?? {},
        placeholder: config.placeholder,
        readOnly: config.readOnly,
        scrollingContainer: config.scrollingContainer,
        tabIndex: config.tabIndex,
        theme: EDITOR_THEME,
      });
      editorRef.current = editor;
      const unprivilegedEditor = createUnprivilegedEditor(editor);

      const handleEditorChange = (
        eventType: string,
        rangeOrDelta: any,
        _oldRangeOrOldDelta: any,
        source: EditorSource,
      ) => {
        const callbacks = propsRef.current;
        if (eventType === 'text-change') {
          const nextHtml = editor.getRawHTML();
          if (nextHtml === lastValueRef.current) return;
          lastValueRef.current = nextHtml;
          if (!suppressChangeRef.current) {
            callbacks.onChange?.(editor.root.innerHTML, rangeOrDelta, source, unprivilegedEditor);
          }
        } else if (eventType === 'selection-change') {
          const nextSelection = rangeOrDelta as EditorRange | null;
          if (deepEqual(nextSelection, lastSelectionRef.current)) return;
          const gainedFocus = !lastSelectionRef.current && nextSelection;
          lastSelectionRef.current = nextSelection;
          callbacks.onSelectionChange?.(nextSelection, source, unprivilegedEditor);
          if (gainedFocus) callbacks.onFocus?.(nextSelection, source, unprivilegedEditor);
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
    }, [propsRef]);

    useEffect(() => {
      const editor = editorRef.current;
      const nextValue = value ?? '';
      if (!isControlled || !editor || nextValue === lastValueRef.current) return;
      suppressChangeRef.current = true;
      setEditorContents(editor, nextValue);
      lastValueRef.current = nextValue;
      suppressChangeRef.current = false;
    }, [isControlled, value]);

    useEffect(() => {
      if (editorRef.current) setEditorReadOnly(editorRef.current, readOnly ?? false);
    }, [readOnly]);

    return <div ref={containerRef} tabIndex={tabIndex} />;
  },
);

/** React mount bridge for the editor engine; remounts when structural config changes. */
export const EditorSurface = forwardRef<EditorSurfaceHandle, EditorSurfaceProps>(
  function EditorSurface(props, ref) {
    const {
      className,
      value,
      defaultValue,
      placeholder,
      readOnly,
      tabIndex,
      bounds,
      scrollingContainer,
      modules,
      onKeyPress,
      onKeyDown,
      onKeyUp,
      onChange,
      onSelectionChange,
      onFocus,
    } = props;
    const mountRef = useRef<EngineMountHandle>(null);
    const nextKeyRef = useRef(0);
    const currentHtmlRef = useRef(value ?? defaultValue ?? '');
    const handleChange = useCallback<NonNullable<EditorSurfaceProps['onChange']>>(
      (html, delta, source, editor) => {
        currentHtmlRef.current = html;
        onChange?.(html, delta, source, editor);
      },
      [onChange],
    );

    // Structural changes recreate the engine; other props sync in place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const mountKey = useMemo(() => ++nextKeyRef.current, [modules, bounds, scrollingContainer]);

    useImperativeHandle(
      ref,
      () => ({
        getEditor: () => mountRef.current?.getEditor() ?? null,
        focus: () => mountRef.current?.focus(),
        blur: () => mountRef.current?.blur(),
      }),
      [],
    );

    return (
      <div className={className} onKeyPress={onKeyPress} onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
        <EngineMount
          key={mountKey}
          ref={mountRef}
          value={value}
          defaultValue={currentHtmlRef.current}
          isControlled={'value' in props}
          modules={modules}
          placeholder={placeholder}
          readOnly={readOnly}
          tabIndex={tabIndex}
          bounds={bounds}
          scrollingContainer={scrollingContainer}
          onChange={handleChange}
          onSelectionChange={onSelectionChange}
          onFocus={onFocus}
        />
      </div>
    );
  },
);

export default EditorSurface;
