import { useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Eye, EyeOff, ChevronRight, AlertTriangle } from 'lucide-react';
import { fmtShort } from '../lib/budgetEngine';
import type { AccountMetrics } from '../lib/budgetEngine';
import type { KovaAccount, ThemeMode } from '../types/kova';

interface HeroCardProps {
  account: KovaAccount;
  metrics: AccountMetrics;
  theme: ThemeMode;
  privacy: boolean;
  onTogglePrivacy: () => void;
  onOpenBudget: () => void;
}

function RollingAmount({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (Math.abs(diff) < 0.01) {
      setDisplay(value);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 480);
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setDisplay(start + diff * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const sign = display < -0.005 ? '− ' : '';
  const abs = Math.abs(display);
  const intPart = Math.floor(abs).toLocaleString('fr-FR');
  const decPart = String(Math.round((abs - Math.floor(abs)) * 100)).padStart(2, '0');

  return (
    <span className="num sensitive inline-flex items-baseline">
      <span>
        {sign}
        {intPart}
      </span>
      <span className="text-[0.58em] opacity-75 font-semibold">,{decPart}</span>
      <span className="text-[0.48em] opacity-65 ml-1.5 font-semibold">€</span>
    </span>
  );
}

export function HeroCard({
  account,
  metrics,
  theme,
  privacy,
  onTogglePrivacy,
  onOpenBudget,
}: HeroCardProps) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [4, -4]), { stiffness: 260, damping: 24 });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-4, 4]), { stiffness: 260, damping: 24 });

  const handleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const innerContent = (
    <>
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="inline-flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{
              background: account.accent,
              boxShadow: theme === 'dark' ? `0 0 12px ${account.accent}` : 'none',
            }}
          />
          <span className="text-xs font-semibold tracking-wide text-white/90">{account.name}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="rounded-full bg-white/10 border border-white/10 px-2.5 py-1 text-[11px] font-medium text-white/85 num">
            J-{metrics.daysLeft} · le {account.resetDay}
          </span>
          <button
            type="button"
            data-testid="toggle-privacy"
            onClick={onTogglePrivacy}
            aria-label={privacy ? 'Afficher les montants' : 'Mode discret'}
            className="h-7 w-7 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white/85 hover:bg-white/20 transition-colors"
          >
            {privacy ? <EyeOff size={13} /> : <Eye size={13} />}
          </button>
        </div>
      </div>

      <div className="text-[11px] uppercase tracking-[0.14em] text-white/55 font-medium mb-1">
        Reste à vivre
      </div>

      <div
        data-testid="hero-available"
        className="font-display text-[44px] sm:text-[52px] font-bold leading-none tracking-tight text-white mb-4"
      >
        <RollingAmount value={metrics.availableAboveFloor} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenBudget}
          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold num transition-colors sensitive"
          style={{
            background: theme === 'dark' ? 'rgba(var(--accent-rgb), 0.16)' : 'rgba(255,255,255,0.14)',
            border:
              theme === 'dark'
                ? '1px solid rgba(var(--accent-rgb), 0.32)'
                : '1px solid rgba(255,255,255,0.18)',
            color: theme === 'dark' ? 'var(--accent)' : '#ffffff',
          }}
        >
          {fmtShort(metrics.dailyBudget)} / jour
          <ChevronRight size={13} />
        </button>

        {metrics.isSurvival && (
          <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold bg-[#ff453a]/20 text-[#ff867f] border border-[#ff453a]/35">
            <AlertTriangle size={11} />
            Mode Survie
          </span>
        )}

        {metrics.spentToday > 0 && (
          <span className="text-[11px] text-white/60 num sensitive">
            Aujourd’hui : −{fmtShort(metrics.spentToday)}
          </span>
        )}
      </div>
    </>
  );

  const strip = (
    <div
      className={
        theme === 'light'
          ? 'kova-hero-light-strip grid grid-cols-3 divide-x divide-[#eceef1] px-4 py-3.5'
          : 'grid grid-cols-3 divide-x divide-white/10 px-4 py-3.5 border-t border-white/10 bg-black/25'
      }
    >
      <div className="pr-2">
        <div
          className="text-[10px] font-medium mb-0.5"
          style={{ color: theme === 'light' ? '#70757e' : 'rgba(255,255,255,0.52)' }}
        >
          Solde banque
        </div>
        <div
          className="font-display text-sm font-bold num sensitive truncate"
          style={{ color: theme === 'light' ? '#0b0c0e' : '#ffffff' }}
        >
          {fmtShort(metrics.realBankBalance)}
        </div>
      </div>
      <div className="px-3">
        <div
          className="text-[10px] font-medium mb-0.5"
          style={{ color: theme === 'light' ? '#70757e' : 'rgba(255,255,255,0.52)' }}
        >
          Plancher
        </div>
        <div
          className="font-display text-sm font-bold num sensitive truncate"
          style={{ color: theme === 'light' ? '#0b0c0e' : '#ffffff' }}
        >
          {fmtShort(account.safetyFloor)}
        </div>
      </div>
      <div className="pl-3">
        <div
          className="text-[10px] font-medium mb-0.5"
          style={{ color: theme === 'light' ? '#70757e' : 'rgba(255,255,255,0.52)' }}
        >
          Fixes à venir
        </div>
        <div
          className="font-display text-sm font-bold num sensitive truncate"
          style={{ color: theme === 'light' ? '#0b0c0e' : '#ffffff' }}
        >
          {fmtShort(metrics.upcomingFixed)}
        </div>
      </div>
    </div>
  );

  return (
    <motion.div
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{ perspective: 900, rotateX, rotateY }}
      className="will-change-transform"
    >
      {theme === 'light' ? (
        <div className="kova-hero-light">
          <div className="kova-hero-light-top px-5 pt-5 pb-5">
            {/* Monochrome 3D silk waves + matte sphere (zero neon glow) */}
            <svg
              viewBox="0 0 420 220"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="pearlMatte" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                  <stop offset="55%" stopColor="#9CA3AF" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#0B0C0E" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="silkGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
                  <stop offset="55%" stopColor="#9CA3AF" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="silkGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#0B0C0E" stopOpacity="0" />
                </linearGradient>
              </defs>
              <circle cx="318" cy="70" r="88" fill="url(#pearlMatte)" />
              <path
                d="M-40,175 C60,105 155,210 260,125 C330,68 390,90 460,36 L460,260 L-40,260 Z"
                fill="url(#silkGrad1)"
              />
              <path
                d="M-30,202 C85,138 170,238 295,148 C365,98 410,115 460,82"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1.2"
              />
              <path
                d="M-30,218 C90,152 178,248 302,162 C372,112 415,126 460,96"
                fill="none"
                stroke="rgba(255,255,255,0.09)"
                strokeWidth="1"
              />
              <path d="M-20,88 C100,145 220,24 440,118 L440,0 L-20,0 Z" fill="url(#silkGrad2)" />
            </svg>
            <div className="relative z-10">{innerContent}</div>
          </div>
          {strip}
        </div>
      ) : (
        <div className="kova-hero-dark">
          <div className="kova-hero-caustic" />
          <div className="relative z-10 px-5 pt-5 pb-5">{innerContent}</div>
          <div className="relative z-10">{strip}</div>
        </div>
      )}
    </motion.div>
  );
}
