import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Delete, LogOut, ShieldCheck } from 'lucide-react';
import { KovaLogo } from './KovaLogo';
import { hashSecret } from '../lib/security';

interface PinLockScreenProps {
  mode: 'unlock' | 'setup';
  username: string;
  expectedPinHash: string | null;
  accent: string;
  onUnlock: () => void;
  onPinCreated: (pinHash: string) => void;
  onLogout: () => void;
}

export function PinLockScreen({
  mode,
  username,
  expectedPinHash,
  accent,
  onUnlock,
  onPinCreated,
  onLogout,
}: PinLockScreenProps) {
  const [digits, setDigits] = useState('');
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);

  const triggerError = useCallback((msg: string) => {
    setError(msg);
    setShakeCount((c) => c + 1);
    setDigits('');
  }, []);

  const handleComplete = useCallback(
    async (pin: string) => {
      if (mode === 'setup') {
        if (!firstPin) {
          setFirstPin(pin);
          setDigits('');
          setError(null);
          return;
        }
        if (pin !== firstPin) {
          setFirstPin(null);
          triggerError('Les deux codes ne correspondent pas. Recommence.');
          return;
        }
        const hashed = await hashSecret(pin);
        onPinCreated(hashed);
        return;
      }

      const hashed = await hashSecret(pin);
      if (expectedPinHash && hashed === expectedPinHash) {
        setError(null);
        onUnlock();
      } else {
        triggerError('Code PIN incorrect.');
      }
    },
    [expectedPinHash, firstPin, mode, onPinCreated, onUnlock, triggerError]
  );

  const pressDigit = useCallback(
    (d: string) => {
      setError(null);
      if (digits.length >= 4) return;
      const next = digits + d;
      setDigits(next);
      if (next.length === 4) {
        window.setTimeout(() => {
          void handleComplete(next);
        }, 120);
      }
    },
    [digits, handleComplete]
  );

  const backspace = useCallback(() => {
    setError(null);
    setDigits((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pressDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [backspace, pressDigit]);

  const title =
    mode === 'setup'
      ? firstPin
        ? 'Confirme ton code PIN'
        : 'Crée ton code PIN à 4 chiffres'
      : `Bon retour, ${username}`;

  const subtitle =
    mode === 'setup'
      ? 'Protège l’accès rapide à tes comptes sur cet appareil.'
      : 'Saisis ton code PIN pour déverrouiller KOVA.';

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-6 py-10 relative z-10">
      <div className="w-full max-w-[330px] flex flex-col items-center text-center">
        <div
          className="h-14 w-14 rounded-2xl flex items-center justify-center mb-5 border"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--accent-border)',
          }}
        >
          {mode === 'setup' ? (
            <ShieldCheck size={28} style={{ color: accent }} />
          ) : (
            <KovaLogo size={32} accent={accent} />
          )}
        </div>

        <h1 className="font-display text-xl font-bold tracking-tight">{title}</h1>
        <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
          {subtitle}
        </p>

        {/* PIN dots with shake animation */}
        <motion.div
          key={shakeCount}
          animate={shakeCount > 0 ? { x: [0, -10, 10, -8, 8, -4, 4, 0] } : {}}
          transition={{ duration: 0.42 }}
          className="flex items-center justify-center gap-4 my-7"
        >
          {[0, 1, 2, 3].map((i) => {
            const filled = i < digits.length;
            return (
              <motion.div
                key={i}
                animate={{ scale: filled ? 1.18 : 1 }}
                transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                className="h-3.5 w-3.5 rounded-full border-2"
                style={{
                  borderColor: filled ? accent : 'var(--border-strong)',
                  background: filled ? accent : 'transparent',
                }}
              />
            );
          })}
        </motion.div>

        <div className="h-5 mb-3">
          {error && (
            <span className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
              {error}
            </span>
          )}
        </div>

        {/* Custom touch keypad */}
        <div className="grid grid-cols-3 gap-3 w-full">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              data-testid={`pin-key-${d}`}
              onClick={() => pressDigit(d)}
              className="h-16 rounded-2xl font-display text-2xl font-semibold num border transition-transform active:scale-95"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={onLogout}
            aria-label="Se déconnecter"
            className="h-16 rounded-2xl flex items-center justify-center border transition-transform active:scale-95"
            style={{
              background: 'transparent',
              borderColor: 'transparent',
              color: 'var(--text-muted)',
            }}
          >
            <LogOut size={20} />
          </button>
          <button
            type="button"
            data-testid="pin-key-0"
            onClick={() => pressDigit('0')}
            className="h-16 rounded-2xl font-display text-2xl font-semibold num border transition-transform active:scale-95"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            0
          </button>
          <button
            type="button"
            data-testid="pin-back"
            onClick={backspace}
            aria-label="Effacer"
            className="h-16 rounded-2xl flex items-center justify-center border transition-transform active:scale-95"
            style={{
              background: 'var(--surface-subtle)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            <Delete size={21} />
          </button>
        </div>

        {mode === 'setup' && (
          <button
            type="button"
            onClick={() => onPinCreated('')}
            className="mt-5 text-xs font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            Configurer plus tard
          </button>
        )}
      </div>
    </div>
  );
}
