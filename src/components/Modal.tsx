import React, { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../utils/cx';
import { Icon } from './Icon';

interface ModalProps {
  title?: ReactNode;
  open: boolean;
  className?: string;
  footer?: ReactNode | null;
  destroyOnClose?: boolean;
  getPopupContainer?: (node: HTMLElement) => HTMLElement;
  onOk?: () => void;
  onCancel?: () => void;
  okText?: string;
  cancelText?: string;
  children?: ReactNode;
}

/** Minimal portal-based dialog. */
export const Modal = React.memo(function Modal({
  title,
  open,
  className,
  footer,
  destroyOnClose = true,
  getPopupContainer,
  onOk,
  onCancel,
  okText = 'OK',
  cancelText = 'Cancel',
  children,
}: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const rendered = open || !destroyOnClose;

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCancel?.();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const timer = setTimeout(() => {
      const focusable = dialogRef.current?.querySelector<HTMLElement>('input, button, [tabindex]:not([tabindex="-1"])');
      focusable?.focus();
    }, 0);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      clearTimeout(timer);
      previousFocusRef.current?.focus?.();
    };
  }, [open, onCancel]);

  if (!rendered) return null;

  const container = getPopupContainer?.(document.body) ?? document.body;

  return createPortal(
    <div
      className={cx('rich-editor-modal-root', !open && 'rich-editor-modal-hidden')}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel?.();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx('rich-editor-modal', className)}
      >
        {title ? (
          <div className="rich-editor-modal-header">
            <div id={titleId} className="rich-editor-modal-title">
              {title}
            </div>
            <button type="button" className="rich-editor-modal-close" onClick={onCancel} aria-label="Close">
              <Icon name="close" />
            </button>
          </div>
        ) : null}
        <div className="rich-editor-modal-body">{children}</div>
        {footer !== null ? (
          <div className="rich-editor-modal-footer">
            {footer ?? (
              <>
                <button type="button" className="rich-editor-btn" onClick={onCancel}>
                  {cancelText}
                </button>
                <button type="button" className="rich-editor-btn rich-editor-btn-primary" onClick={onOk}>
                  {okText}
                </button>
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>,
    container,
  );
});
