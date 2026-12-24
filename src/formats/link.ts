import Quill from 'quill';

const Inline = Quill.import('blots/inline');

export interface LinkData {
  url: string;
  type?: string | null;
  name?: string;
}

function applyLinkData(node: HTMLElement, data: LinkData): void {
  node.setAttribute('target', '_blank');
  node.setAttribute('href', data.url);
  if (data.type != null) {
    node.setAttribute('data-ql-link-type', data.type);
    if (data.type === 'attachment') {
      node.setAttribute('download', data.name || '');
      node.setAttribute('contenteditable', 'false');
    }
  }
}

class Link extends Inline {
  static blotName = 'link';
  static tagName = 'A';
  static formatCursor = false;

  static create(data: LinkData): HTMLElement {
    Link.formatCursor = false;
    const node: HTMLElement = super.create(data);
    if (data) applyLinkData(node, data);
    return node;
  }

  static formats(node: HTMLElement): Partial<LinkData> {
    // Fix: pressing Enter right after a link should not inherit the link on the cursor.
    const children = node.children;
    if (
      !Link.formatCursor &&
      children &&
      children.length === 1 &&
      (children[0] as HTMLElement).innerText === '\ufeff'
    ) {
      return {};
    }
    return {
      url: node.getAttribute('href') ?? undefined,
      type: node.getAttribute('data-ql-link-type') ?? undefined,
      name: node.getAttribute('download') ?? undefined,
    };
  }

  format(name: string, data?: LinkData): void {
    if (name !== (this.constructor as typeof Link).blotName || !data) {
      super.format(name, data);
      return;
    }
    // Keep the link on the cursor when pressing Enter inside a link.
    Link.formatCursor = true;
    applyLinkData(this.domNode, data);
  }
}

export function sanitize(url: string, protocols: string[]): boolean {
  const anchor = document.createElement('a');
  anchor.href = url;
  const protocol = anchor.href.slice(0, anchor.href.indexOf(':'));
  return protocols.includes(protocol);
}

export default Link;
