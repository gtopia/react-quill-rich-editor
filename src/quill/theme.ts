import Quill from 'quill';

const SnowTheme = Quill.import('themes/snow');

/**
 * Snow-based theme that keeps Quill's editor/tooltip styles while leaving
 * toolbar icons to the React Toolbar. Quill's default buildButtons() replaces
 * button.innerHTML with its own mixed-size 18x18 SVG icons.
 */
class RichEditorSnowTheme extends SnowTheme {
  buildButtons() {
    // Icons are rendered by the React Toolbar.
  }

  buildPickers() {
    // Pickers are rendered by the React Toolbar.
  }
}

export const RICH_EDITOR_THEME = 'richEditorSnow';

export function registerRichEditorTheme(): void {
  Quill.register(`themes/${RICH_EDITOR_THEME}`, RichEditorSnowTheme, true);
}
