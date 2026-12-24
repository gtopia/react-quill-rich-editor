import React, { useState } from 'react';
import type { ReactNode } from 'react';
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from '@floating-ui/react';
import type { Placement } from '../types';

interface PopoverProps {
  content: ReactNode;
  placement?: Placement;
  className?: string;
  getPopupContainer?: (node: HTMLElement) => HTMLElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

/** Accessible click popover built on Floating UI. */
export const Popover = React.memo(function Popover({
  content,
  placement = 'top',
  className,
  getPopupContainer,
  open: controlledOpen,
  onOpenChange,
  children,
}: PopoverProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement,
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip(), shift({ padding: 8 })],
  });
  const click = useClick(context);
  const dismiss = useDismiss(context);
  const role = useRole(context);
  const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss, role]);

  return (
    <>
      <span ref={refs.setReference} className="rich-editor-popover-trigger" {...getReferenceProps()}>
        {children}
      </span>
      {open ? (
        <FloatingPortal root={getPopupContainer?.(document.body)}>
          <div
            ref={refs.setFloating}
            className={`rich-editor-popover ${className ?? ''}`}
            style={floatingStyles}
            {...getFloatingProps()}
          >
            {content}
          </div>
        </FloatingPortal>
      ) : null}
    </>
  );
});
