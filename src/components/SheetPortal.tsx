import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface SheetPortalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
  hideHeader?: boolean;
  zIndex?: number;
}

export function SheetPortal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-[480px]',
  hideHeader = false,
  zIndex = 60,
}: SheetPortalProps) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 flex items-end justify-center sm:items-center sm:p-4"
          style={{ zIndex }}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className={`relative w-full ${maxWidthClass} max-h-[92dvh] flex flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] border`}
            style={{
              background: 'var(--sheet-bg)',
              borderColor: 'var(--border-strong)',
              boxShadow: '0 28px 80px -20px rgba(0,0,0,0.65)',
              paddingBottom: 'var(--safe-bottom)',
            }}
          >
            {!hideHeader && (
              <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
                <div className="min-w-0">
                  <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-current opacity-15 sm:hidden" />
                  {title && (
                    <h2 className="font-display text-lg font-bold tracking-tight truncate">
                      {title}
                    </h2>
                  )}
                  {subtitle && (
                    <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                      {subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fermer"
                  className="shrink-0 h-8 w-8 rounded-full flex items-center justify-center transition-colors"
                  style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}
                >
                  <X size={16} />
                </button>
              </div>
            )}
            <div className="overflow-y-auto px-5 py-4 no-scrollbar flex-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
