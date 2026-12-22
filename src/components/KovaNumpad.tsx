import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Delete, Check, X } from 'lucide-react';
import { getContrastText } from '../lib/constants';

export function formatRawAmount(raw: string): string {
  if (!raw) return '0';
  const normalized = raw.replace('.', ',');
  const [intPartRaw, decPart] = normalized.split(',');
  const intClean = intPartRaw.replace(/^0+(?=\d)/, '') || '0';
  const intFormatted = intClean.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return decPart !== undefined ? `${intFormatted},${decPart}` : intFormatted;
}

export function parseRawAmount(raw: string): number {
  const clean = raw.replace(/\s+/g, '').replace(',', '.');
  if (!clean || clean === '.') return 0;
  const n = Number(clean);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

export function numberToRaw(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace('.', ',');
}

function applyKey(prev: string, key: string): string {
  if (key === 'CLEAR') return '';
  if (key === 'BACK') return prev.slice(0, -1);
  if (key === ',' || key === '.') {
    if (prev.includes(',')) return prev;
    return prev === '' ? '0,' : `${prev},`;
  }
  if (/^\d$/.test(key)) {
    const [intPart, decPart] = prev.split(',');
    if (decPart !== undefined) {
      if (decPart.length >= 2) return prev;
      return `${intPart},${decPart}${key}`;
    }
    if (prev === '0') return key;
    if ((intPart || '').length >= 7) return prev;
    return `${prev}${key}`;
  }
  return prev;
}

interface KovaNumpadProps {
  value: string;
  onChange: (next: string) => void;
  onConfirm?: () => void;
  confirmLabel?: string;
  showShortcuts?: boolean;
  accent?: string;
  active?: boolean;
  allowZeroConfirm?: boolean;
}

const SHORTCUTS = [5, 10, 20, 50];

export function KovaNumpad({
  value,
  onChange,
  onConfirm,
  confirmLabel = 'Valider',
  showShortcuts = true,
  accent = 'var(--accent)',
  active = true,
  allowZeroConfirm = true,
}: KovaNumpadProps) {
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const longPressTimer = useRef<number | null>(null);
  const didLongPress = useRef(false);

  const flash = useCallback((k: string) => {
    setPressedKey(k);
    window.setTimeout(() => setPressedKey((cur) => (cur === k ? null : cur)), 95);
  }, []);

  const handleDigit = useCallback(
    (k: string) => {
      flash(k);
      onChange(applyKey(value, k));
    },
    [flash, onChange, value]
  );

  const handleShortcut = useCallback(
    (add: number) => {
      flash(`+${add}`);
      const nextVal = Math.round((parseRawAmount(value) + add) * 100) / 100;
      onChange(numberToRaw(nextVal));
    },
    [flash, onChange, value]
  );

  const handleBackStart = () => {
    didLongPress.current = false;
    flash('BACK');
    longPressTimer.current = window.setTimeout(() => {
      didLongPress.current = true;
      onChange('');
    }, 450);
  };

  const handleBackEnd = () => {
    if (longPressTimer.current) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    if (!didLongPress.current) {
      onChange(applyKey(value, 'BACK'));
    }
  };

  // Physical PC keyboard support when active
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTextField) return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === ',' || e.key === '.') {
        e.preventDefault();
        handleDigit(',');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        flash('BACK');
        onChange(applyKey(value, 'BACK'));
      } else if (e.key === 'Delete') {
        e.preventDefault();
        flash('BACK');
        onChange('');
      } else if (e.key === 'Enter' && onConfirm) {
        e.preventDefault();
        if (allowZeroConfirm || parseRawAmount(value) > 0) {
          onConfirm();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, allowZeroConfirm, flash, handleDigit, onChange, onConfirm, value]);

  const numericVal = parseRawAmount(value);
  const canConfirm = allowZeroConfirm || numericVal > 0;
  const accentIsVar = accent.startsWith('var(');
  const confirmInk = accentIsVar ? 'var(--accent-ink)' : getContrastText(accent);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'BACK'];

  return (
    <div className="select-none space-y-2.5" data-testid="kova-numpad">
      {showShortcuts && (
        <div className="grid grid-cols-4 gap-2">
          {SHORTCUTS.map((amt) => {
            const k = `+${amt}`;
            return (
              <button
                key={amt}
                type="button"
                onClick={() => handleShortcut(amt)}
                className="h-9 rounded-xl font-display text-xs font-semibold num border transition-transform active:scale-95"
                style={{
                  background: pressedKey === k ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                  borderColor: pressedKey === k ? 'var(--accent-border)' : 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                +{amt} €
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {keys.map((k) => {
          if (k === 'BACK') {
            return (
              <button
                key={k}
                type="button"
                aria-label="Effacer (appui long : tout vider)"
                data-testid="numpad-back"
                onPointerDown={handleBackStart}
                onPointerUp={handleBackEnd}
                onPointerLeave={() => {
                  if (longPressTimer.current) {
                    window.clearTimeout(longPressTimer.current);
                    longPressTimer.current = null;
                  }
                }}
                className="h-14 rounded-2xl flex items-center justify-center border transition-transform active:scale-95"
                style={{
                  background: pressedKey === 'BACK' ? 'var(--numpad-key-active)' : 'var(--numpad-key)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                <Delete size={21} strokeWidth={2} />
              </button>
            );
          }

          return (
            <button
              key={k}
              type="button"
              data-testid={`numpad-key-${k === ',' ? 'comma' : k}`}
              onClick={() => handleDigit(k)}
              className="h-14 rounded-2xl font-display text-[22px] font-semibold num border flex items-center justify-center transition-transform active:scale-95"
              style={{
                background: pressedKey === k ? 'var(--numpad-key-active)' : 'var(--numpad-key)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              {k}
            </button>
          );
        })}
      </div>

      {onConfirm && (
        <button
          type="button"
          data-testid="numpad-confirm"
          disabled={!canConfirm}
          onClick={onConfirm}
          className="w-full h-13 py-3.5 rounded-2xl font-display text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.985] disabled:opacity-40"
          style={{
            background: accent,
            color: confirmInk,
          }}
        >
          <Check size={17} strokeWidth={2.6} />
          {confirmLabel}
        </button>
      )}
    </div>
  );
}

interface AmountFieldProps {
  label?: string;
  value: number;
  placeholder?: string;
  onClick: () => void;
  size?: 'sm' | 'md' | 'lg';
  suffix?: string;
  testId?: string;
  className?: string;
}

/**
 * Clickable visual block for displaying/opening monetary inputs.
 * NEVER renders <input type="number"> or <input inputMode="decimal"> so iOS keyboard never pops up.
 */
export function AmountField({
  label,
  value,
  placeholder = '0',
  onClick,
  size = 'md',
  suffix = '€',
  testId,
  className = '',
}: AmountFieldProps) {
  const formatted =
    value > 0
      ? value.toLocaleString('fr-FR', {
          minimumFractionDigits: Math.abs(value - Math.round(value)) > 0.004 ? 2 : 0,
          maximumFractionDigits: 2,
        })
      : placeholder;

  const sizeClass =
    size === 'lg'
      ? 'px-4 py-4 text-3xl'
      : size === 'sm'
        ? 'px-3 py-2 text-base'
        : 'px-4 py-3 text-xl';

  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      className={`w-full text-left rounded-2xl border flex items-center justify-between gap-2 transition-all active:scale-[0.99] ${sizeClass} ${className}`}
      style={{
        background: 'var(--surface-subtle)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="min-w-0">
        {label && (
          <div className="text-[11px] font-medium mb-0.5" style={{ color: 'var(--text-muted)' }}>
            {label}
          </div>
        )}
        <div
          className="font-display font-bold num tracking-tight truncate"
          style={{ color: value > 0 ? 'var(--text)' : 'var(--text-subtle)' }}
        >
          {formatted}
        </div>
      </div>
      <span
        className="font-display font-semibold shrink-0 text-sm px-2.5 py-1 rounded-xl"
        style={{ background: 'var(--surface)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}
      >
        {suffix}
      </span>
    </button>
  );
}

interface NumpadSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  initialValue: number;
  allowZero?: boolean;
  showShortcuts?: boolean;
  confirmLabel?: string;
  accent?: string;
  onConfirm: (value: number) => void;
  onClose: () => void;
}

export function NumpadSheet({
  open,
  title,
  subtitle,
  initialValue,
  allowZero = true,
  showShortcuts = true,
  confirmLabel = 'Valider',
  accent = 'var(--accent)',
  onConfirm,
  onClose,
}: NumpadSheetProps) {
  const [raw, setRaw] = useState('');

  useEffect(() => {
    if (open) {
      setRaw(numberToRaw(initialValue));
    }
  }, [open, initialValue]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  const handleConfirm = useCallback(() => {
    onConfirm(parseRawAmount(raw));
    onClose();
  }, [onClose, onConfirm, raw]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[95] flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ y: '100%', opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            className="relative w-full max-w-[440px] rounded-t-[28px] sm:rounded-[28px] border p-5"
            style={{
              background: 'var(--sheet-bg)',
              borderColor: 'var(--border-strong)',
              paddingBottom: 'calc(20px + var(--safe-bottom))',
              boxShadow: '0 28px 80px -20px rgba(0,0,0,0.75)',
            }}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display text-base font-bold">{title}</h3>
                {subtitle && (
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer le pavé"
                className="h-8 w-8 rounded-full flex items-center justify-center"
                style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}
              >
                <X size={16} />
              </button>
            </div>

            <div
              className="mb-4 rounded-2xl border px-4 py-4 flex items-baseline justify-between"
              style={{
                background: 'var(--surface-subtle)',
                borderColor: 'var(--accent-border)',
              }}
            >
              <span className="font-display text-[36px] leading-none font-bold num tracking-tight">
                {formatRawAmount(raw)}
                <span className="kova-caret" />
              </span>
              <span className="font-display text-xl font-semibold" style={{ color: 'var(--text-muted)' }}>
                €
              </span>
            </div>

            <KovaNumpad
              value={raw}
              onChange={setRaw}
              onConfirm={handleConfirm}
              confirmLabel={confirmLabel}
              showShortcuts={showShortcuts}
              accent={accent}
              active={open}
              allowZeroConfirm={allowZero}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
