const CONTENTEDITABLE_ATTR = /(<[^&<>]+)(contenteditable\s*=\s*['"]\w*['"])([^&<>]*>)/gi;
const JAVASCRIPT_PROTOCOL = /javascript\s*:/gi;

/** Strips `contenteditable` attributes from output HTML. */
export function formatOutputHTML(html: string): string {
  return html.replace(CONTENTEDITABLE_ATTR, (_match, before: string, _attr: string, after: string) =>
    `${before.replace(/\s+$/, '')}${after.replace(/^\s+/, '')}`,
  );
}

/** Neutralises `javascript:` URLs in output HTML. */
export function xssFilter(html: string): string {
  return html.replace(JAVASCRIPT_PROTOCOL, '');
}

/** Whether a Quill Delta contains only blank characters (spaces, tabs, newlines, BOM). */
export function isEmptyDelta(delta: { ops?: Array<{ insert?: unknown; attributes?: Record<string, unknown> }> } | null | undefined): boolean {
  if (!delta || !Array.isArray(delta.ops)) return false;
  for (let i = 0; i < delta.ops.length; i++) {
    const op = delta.ops[i];
    if (!op || !Object.prototype.hasOwnProperty.call(op, 'insert')) return false;
    if (op.attributes && op.attributes.list) return false;
    const insert = op.insert;
    if (typeof insert !== 'string') return false;
    const chars = Array.from(insert);
    if (!chars.length) continue;
    for (let j = 0; j < chars.length; j++) {
      const ch = chars[j];
      if (ch !== '' && ch !== ' ' && ch !== '\t' && ch !== '\n' && ch !== '\ufeff') {
        return false;
      }
    }
  }
  return true;
}
