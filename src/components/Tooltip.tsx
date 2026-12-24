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
  children: ReactNode;
}

/** Lightweight accessible tooltip built on Floating UI. */
export const Tooltip = React.memo(function Tooltip({
  title,
  placement = 'bottom',
  getPopupContainer,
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
  const hover = useHover(context, { delay: { open: 300, close: 0 }, move: false });
  const focus = useFocus(context);
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: 'tooltip' });
  const { getReferenceProps, getFloatingProps } = useInteractions([hover, focus, dismiss, role]);

  if (!title) return <>{children}</>;

  return (
    <>
      <span ref={refs.setReference} className="rich-editor-tooltip-trigger" {...getReferenceProps()}>
        {children}
      </span>
      {open ? (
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
