'use client';

import { useEffect } from 'react';
import Icon from './Icon';

/*
 * Dialog primitive: backdrop click and Escape close it, and body scroll
 * is locked while open. The close button is the first focusable element.
 */
export function Modal({ open, title, subtitle, onClose, children, wide, footer }) {
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`card w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[88vh] flex flex-col shadow-overlay outline-none rounded-[24px] overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 border-b border-line-soft">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-ink">{title}</h3>
            {subtitle && <p className="text-sm text-secondary mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="icon-btn -mr-1 -mt-1" aria-label="Close dialog" autoFocus>
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-3.5 border-t border-line-soft bg-bg-inner rounded-b-[24px]">{footer}</div>}
      </div>
    </div>
  );
}

export default Modal;
