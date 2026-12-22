import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Sparkles, Flame, Award, TrendingDown } from 'lucide-react';
import { fmtShort, type WrappedData } from '../lib/budgetEngine';
import { KovaLogo } from './KovaLogo';

interface WrappedModalProps {
  open: boolean;
  accountName: string;
  accent: string;
  data: WrappedData;
  onClose: () => void;
}

export function WrappedModal({ open, accountName, accent, data, onClose }: WrappedModalProps) {
  const [step, setStep] = useState(0);

  if (typeof document === 'undefined') return null;

  const slides = [
    {
      kicker: `Wrapped · ${accountName}`,
      title: 'Ce que tu as protégé',
      Icon: Sparkles,
      metric: fmtShort(data.totalSaved),
      sub:
        data.savedDelta >= 0
          ? `+${fmtShort(data.savedDelta)} par rapport au cycle précédent`
          : `−${fmtShort(Math.abs(data.savedDelta))} vs cycle précédent`,
      detail: `Cycle analysé : ${data.label}`,
    },
    {
      kicker: 'Catégorie n° 1',
      title: data.topCategory || 'Aucune dépense',
      Icon: TrendingDown,
      metric: fmtShort(data.topCategoryAmount),
      sub: `Fuites Resto & Sorties : ${fmtShort(data.leakTotal)}`,
      detail: data.biggestExpense
        ? `Plus grosse dépense : ${data.biggestExpense.label || data.biggestExpense.category} (${fmtShort(data.biggestExpense.amount)})`
        : 'Aucune grosse dépense enregistrée',
    },
    {
      kicker: 'No-Spend Streak',
      title: 'Ta meilleure série',
      Icon: Flame,
      metric: `${data.bestStreak} j`,
      sub: data.bestStreak > 1 ? 'jours consécutifs sans dépense' : 'jour sans dépense sur 14 jours',
      detail: 'Chaque jour à 0 € fait bondir ton reste par jour.',
    },
    {
      kicker: 'Verdict KOVA',
      title: 'Note de discipline',
      Icon: Award,
      metric: `${data.disciplineScore}/100`,
      sub: data.disciplineVerdict,
      detail: `Prêt pour le prochain cycle de ${accountName}.`,
    },
  ];

  const current = slides[step];
  const Icon = current.Icon;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[105] bg-[#050607] text-white flex flex-col justify-between p-6"
          style={{
            paddingTop: 'calc(20px + var(--safe-top))',
            paddingBottom: 'calc(28px + var(--safe-bottom))',
          }}
        >
          {/* Neon aura */}
          <div
            className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full blur-[110px] opacity-40"
            style={{ background: accent }}
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full blur-[110px] opacity-25"
            style={{ background: accent }}
          />

          {/* Top progress bars */}
          <div className="relative z-10">
            <div className="grid grid-cols-4 gap-1.5 mb-5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setStep(i)}
                  className="h-1 rounded-full overflow-hidden bg-white/20"
                  aria-label={`Carte ${i + 1}`}
                >
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: i <= step ? '100%' : '0%',
                      background: accent,
                    }}
                  />
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2">
                <KovaLogo size={20} accent={accent} bracketColor="#FFFFFF" />
                <span className="font-display text-xs font-bold tracking-[0.16em] uppercase text-white/80">
                  {data.label}
                </span>
              </div>
              <button
                type="button"
                data-testid="wrapped-close"
                onClick={onClose}
                aria-label="Fermer le Wrapped"
                className="h-9 w-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {/* Animated card body with swipe drag */}
          <div className="relative z-10 flex-1 flex items-center justify-center my-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.22}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -50 && step < slides.length - 1) setStep((s) => s + 1);
                  else if (info.offset.x > 50 && step > 0) setStep((s) => s - 1);
                }}
                initial={{ opacity: 0, x: 36, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -36, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                className="w-full max-w-[360px] rounded-[32px] border border-white/15 bg-white/[0.06] backdrop-blur-xl p-8 text-center shadow-2xl cursor-grab active:cursor-grabbing"
              >
                <div
                  className="mx-auto mb-5 h-14 w-14 rounded-2xl flex items-center justify-center border"
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    borderColor: `${accent}55`,
                    color: accent,
                  }}
                >
                  <Icon size={26} />
                </div>

                <div
                  className="text-[11px] font-semibold uppercase tracking-[0.18em] mb-2"
                  style={{ color: accent }}
                >
                  {current.kicker}
                </div>
                <h2 className="font-display text-xl font-semibold text-white/85 mb-4">
                  {current.title}
                </h2>
                <div className="font-display text-5xl font-bold num tracking-tight text-white mb-4">
                  {current.metric}
                </div>
                <p className="text-sm font-medium text-white/90 mb-2">{current.sub}</p>
                <p className="text-xs text-white/55">{current.detail}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation buttons */}
          <div className="relative z-10 flex items-center justify-between gap-3 max-w-[360px] w-full mx-auto">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="h-12 px-4 rounded-2xl border border-white/15 bg-white/5 inline-flex items-center gap-1 text-xs font-semibold disabled:opacity-30"
            >
              <ChevronLeft size={16} />
              Préc.
            </button>

            <span className="text-xs text-white/50 font-medium num">
              {step + 1} / {slides.length}
            </span>

            {step < slides.length - 1 ? (
              <button
                type="button"
                data-testid="wrapped-next"
                onClick={() => setStep((s) => s + 1)}
                className="h-12 px-5 rounded-2xl font-display text-xs font-bold inline-flex items-center gap-1 text-[#050607]"
                style={{ background: accent }}
              >
                Suivant
                <ChevronRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                data-testid="wrapped-done"
                onClick={onClose}
                className="h-12 px-5 rounded-2xl font-display text-xs font-bold text-[#050607]"
                style={{ background: accent }}
              >
                Terminer
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
