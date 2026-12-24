import Quill from 'quill';

const Inline = Quill.import('blots/inline');

export interface CustomAttrValue {
  editable?: boolean | string;
  fontSize?: string | number;
}

function setAttr(node: HTMLElement, value: string | number | CustomAttrValue): HTMLElement {
  if (typeof value === 'string' || typeof value === 'number') {
    node.style.fontSize = String(value);
  } else if (value && typeof value === 'object') {
    if (value.editable != null) {
      node.setAttribute('contenteditable', String(value.editable));
    }
    if (value.fontSize != null) {
      node.style.fontSize = String(value.fontSize);
    }
  }
  return node;
}

class CustomAttrBlot extends Inline {
  static blotName = 'customAttr';
  static tagName = 'span';

  static create(value: string | number | CustomAttrValue): HTMLElement {
    return setAttr(super.create(), value);
  }

  static formats(node: HTMLElement): CustomAttrValue {
    // Returning null here breaks Quill's mutation handling.
    return {
      fontSize: node.style.fontSize,
      editable: node.getAttribute('contenteditable') ?? undefined,
    };
  }

  format(name: string, value?: string | number | CustomAttrValue): void {
    if (name !== (this.constructor as typeof CustomAttrBlot).blotName || !value) {
      super.format(name, value);
      return;
    }
    setAttr(this.domNode, value);
  }
}

export default CustomAttrBlot;
