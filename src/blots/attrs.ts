/** Collects all HTML attributes of a node into a plain object. */
export function getAttrs(node: Element): Record<string, string> {
  const result: Record<string, string> = {};
  if (node.hasAttributes()) {
    const { attributes } = node;
    for (let i = attributes.length - 1; i >= 0; i--) {
      result[attributes[i].name] = attributes[i].value;
    }
  }
  return result;
}

/** Sets attributes on a node, skipping values that cannot be serialised. */
export function setAttrs(node: HTMLElement, attrs: Record<string, unknown>): HTMLElement {
  if (attrs && typeof attrs === 'object') {
    for (const key of Object.keys(attrs)) {
      const value = attrs[key];
      if (value == null || typeof value === 'function' || typeof value === 'object') continue;
      try {
        node.setAttribute(key, String(value));
      } catch (error) {
        console.error(error);
      }
    }
  }
  return node;
}
