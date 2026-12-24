import React, { useState } from 'react';
import type { ReactNode } from 'react';
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole,
} from '@floating-ui/react';
import type { Placement } from '../types';

interface TooltipProps {
  title?: ReactNode;
  placement?: Placement;
  getPopupContainer?: (node: HTMLElement) => HTMLElement;
  /** Suppress the tooltip while a popover on the same trigger is open. */
  disabled?: boolean;
  children: ReactNode;
}

/** Lightweight accessible tooltip built on Floating UI. */
export const Tooltip = React.memo(function Tooltip({
  title,
  placement = 'bottom',
  getPopupContainer,
  disabled = false,
  children,
}: TooltipProps) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement,
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip(), shift({ padding: 8 })],
  });
  const hover = useHover(context, { enabled: !disabled, delay: { open: 300, close: 0 }, move: false });
  const focus = useFocus(context, { enabled: !disabled });
  const dismiss = useDismiss(context, { enabled: !disabled });
  const role = useRole(context, { role: 'tooltip' });
  const { getReferenceProps, getFloatingProps } = useInteractions([hover, focus, dismiss, role]);

  if (!title) return <>{children}</>;

  return (
    <>
      <span ref={refs.setReference} className="rich-editor-tooltip-trigger" {...getReferenceProps()}>
        {children}
      </span>
      {open && !disabled ? (
        <FloatingPortal root={getPopupContainer?.(document.body)}>
          <div
            ref={refs.setFloating}
            className="rich-editor-tooltip"
            style={floatingStyles}
            {...getFloatingProps()}
          >
            {title}
          </div>
        </FloatingPortal>
      ) : null}
    </>
  );
});
