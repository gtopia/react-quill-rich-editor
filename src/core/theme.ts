import Quill from 'quill';

const SnowTheme = Quill.import('themes/snow');

/** Editor theme that keeps the base tooltip styles but leaves toolbar icons to React. */
class EditorTheme extends SnowTheme {
  buildButtons() {
    // Toolbar buttons are rendered by the React Toolbar.
  }

  buildPickers() {
    // Toolbar pickers are rendered by the React Toolbar.
  }
}

export const EDITOR_THEME = 'richEditor';

export function registerEditorTheme(): void {
  Quill.register(`themes/${EDITOR_THEME}`, EditorTheme, true);
}
