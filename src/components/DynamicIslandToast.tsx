import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, Check } from 'lucide-react';

interface DynamicIslandToastProps {
  message: string | null;
  canUndo: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

export function DynamicIslandToast({
  message,
  canUndo,
  onUndo,
  onDismiss,
}: DynamicIslandToastProps) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed left-1/2 -translate-x-1/2 z-[110] pointer-events-none"
      style={{ top: 'calc(12px + var(--safe-top))' }}
    >
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ y: -28, opacity: 0, scale: 0.88 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -24, opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 460, damping: 30 }}
            onClick={onDismiss}
            className="pointer-events-auto flex items-center gap-2.5 rounded-full bg-[#0b0c0e] text-white border border-white/15 px-4 py-2 shadow-2xl max-w-[92vw]"
          >
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
              style={{ background: 'rgba(var(--accent-rgb), 0.18)', color: 'var(--accent)' }}
            >
              <Check size={12} strokeWidth={2.8} />
            </span>
            <span className="text-xs font-medium truncate">{message}</span>
            {canUndo && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUndo();
                }}
                className="ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold bg-white/12 hover:bg-white/20 transition-colors shrink-0"
              >
                <RotateCcw size={11} />
                Annuler
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
}
