import { useState } from 'react';
import {
  Flame,
  Archive,
  Sparkles,
  Download,
  Shield,
  Sliders,
  Utensils,
} from 'lucide-react';
import { CATEGORIES } from '../lib/constants';
import { fmtShort, type AccountMetrics } from '../lib/budgetEngine';
import type { CycleArchive, KovaAccount, NeonIntensity, ThemeMode } from '../types/kova';

interface StatsViewProps {
  account: KovaAccount;
  metrics: AccountMetrics;
  theme: ThemeMode;
  neonIntensity: NeonIntensity;
  onSetNeonIntensity: (intensity: NeonIntensity) => void;
  onArchiveCurrent: () => void;
  onOpenWrapped: (archive?: CycleArchive) => void;
  onOpenJsonSync: () => void;
  onOpenSecurity: () => void;
}

export function StatsView({
  account,
  metrics,
  theme,
  neonIntensity,
  onSetNeonIntensity,
  onArchiveCurrent,
  onOpenWrapped,
  onOpenJsonSync,
  onOpenSecurity,
}: StatsViewProps) {
  const archives = account.archives.slice().sort((a, b) => b.cycleKey.localeCompare(a.cycleKey));
  const [compareA, setCompareA] = useState<string>(archives[0]?.id ?? '');
  const [compareB, setCompareB] = useState<string>(archives[1]?.id ?? '');

  const archA = archives.find((a) => a.id === compareA) ?? archives[0];
  const archB = archives.find((a) => a.id === compareB) ?? archives[1];

  // Burn-rate SVG geometry
  const maxY = Math.max(
    1,
    ...metrics.burnRate.map((p) => Math.max(p.actual, p.ideal))
  );
  const w = 320;
  const h = 110;
  const pad = 10;
  const toX = (i: number) =>
    metrics.burnRate.length <= 1
      ? w / 2
      : pad + (i / (metrics.burnRate.length - 1)) * (w - pad * 2);
  const toY = (v: number) => h - pad - (v / maxY) * (h - pad * 2);
  const actualPath = metrics.burnRate
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.actual).toFixed(1)}`)
    .join(' ');
  const idealPath = metrics.burnRate
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.ideal).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      {/* No-Spend Streak (14 days) */}
      <section className="kova-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              No-Spend Streak
            </div>
            <div className="font-display text-2xl font-bold flex items-center gap-2 mt-0.5">
              <Flame size={20} style={{ color: 'var(--accent)' }} />
              {metrics.noSpendStreak} jour{metrics.noSpendStreak > 1 ? 's' : ''} à 0 €
            </div>
          </div>
          <span className="text-[11px] font-medium num" style={{ color: 'var(--text-muted)' }}>
            Record : {metrics.bestStreak}j
          </span>
        </div>

        <div className="grid grid-cols-14 gap-1" style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}>
          {metrics.streakDays.map((d) => (
            <div key={d.date} className="flex flex-col items-center gap-1">
              <div
                title={`${d.date} : ${fmtShort(d.spent)}`}
                className="w-full h-9 rounded-md transition-all border"
                style={{
                  background: d.isZero ? 'var(--accent)' : 'var(--surface-subtle)',
                  borderColor: d.isZero ? 'transparent' : 'var(--border)',
                  opacity: d.isZero ? 0.92 : 0.75,
                }}
              />
              <span className="text-[9px] font-medium" style={{ color: 'var(--text-subtle)' }}>
                {d.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Food & Going Out Leaks */}
      <section className="kova-card p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center border"
            style={{
              background: 'rgba(255,184,0,0.12)',
              borderColor: 'rgba(255,184,0,0.32)',
              color: 'var(--warning)',
            }}
          >
            <Utensils size={18} />
          </div>
          <div>
            <div className="text-xs font-semibold">Fuites Bouffe & Sorties</div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Resto ({fmtShort(metrics.catTotals['Resto / Bouffe'])}) + Sorties ({fmtShort(metrics.catTotals.Sorties)})
            </div>
          </div>
        </div>
        <div className="font-display text-lg font-bold num sensitive" style={{ color: 'var(--warning)' }}>
          {fmtShort(metrics.leakTotal)}
        </div>
      </section>

      {/* Burn-Rate SVG */}
      <section className="kova-card p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold">Courbe Burn-Rate</h2>
          <div className="flex items-center gap-3 text-[10px]" style={{ color: 'var(--text-muted)' }}>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-3 rounded-full" style={{ background: theme === 'dark' ? 'var(--accent)' : '#0b0c0e' }} />
              Réel
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-0.5 w-3 rounded-full bg-current opacity-45" />
              Idéal
            </span>
          </div>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-28 overflow-visible">
          <path
            d={idealPath}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <path
            d={actualPath}
            fill="none"
            stroke={theme === 'dark' ? 'var(--accent)' : '#0b0c0e'}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </section>

      {/* Category breakdown */}
      <section className="kova-card p-4 space-y-2.5">
        <h2 className="font-display text-sm font-bold">Répartition du cycle</h2>
        {CATEGORIES.map((c) => {
          const val = metrics.catTotals[c.id] || 0;
          const pct = metrics.sumOutRegular > 0 ? Math.round((val / metrics.sumOutRegular) * 100) : 0;
          return (
            <div key={c.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">{c.id}</span>
                <span className="num font-semibold sensitive">
                  {fmtShort(val)} <span style={{ color: 'var(--text-muted)' }}>({pct}%)</span>
                </span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-subtle)' }}>
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pct}%`,
                    background: theme === 'dark' ? c.color : '#0b0c0e',
                  }}
                />
              </div>
            </div>
          );
        })}
      </section>

      {/* Archives Multi-Months & Cycle Comparator */}
      <section className="kova-card p-4 space-y-3" data-testid="archives-section">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold flex items-center gap-1.5">
              <Archive size={16} />
              Archives & Comparateur
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {archives.length} cycle{archives.length > 1 ? 's' : ''} archivé{archives.length > 1 ? 's' : ''} (max 12 mois)
            </p>
          </div>
          <button
            type="button"
            data-testid="btn-archive-cycle"
            onClick={onArchiveCurrent}
            className="rounded-full px-3 py-1.5 text-[11px] font-semibold border shrink-0"
            style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent-border)' }}
          >
            Clôturer cycle
          </button>
        </div>

        {archives.length >= 2 && archA && archB && (
          <div className="kova-capsule p-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={archA.id}
                onChange={(e) => setCompareA(e.target.value)}
                className="kova-text-input text-xs py-1.5"
              >
                {archives.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
              <select
                value={archB.id}
                onChange={(e) => setCompareB(e.target.value)}
                className="kova-text-input text-xs py-1.5"
              >
                {archives.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="rounded-xl p-2" style={{ background: 'var(--surface-subtle)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Épargne</div>
                <div className="font-display font-bold num mt-0.5">
                  {fmtShort(archA.totalSaved - archB.totalSaved, true)}
                </div>
              </div>
              <div className="rounded-xl p-2" style={{ background: 'var(--surface-subtle)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Fuites</div>
                <div className="font-display font-bold num mt-0.5">
                  {fmtShort(archA.leakTotal - archB.leakTotal, true)}
                </div>
              </div>
              <div className="rounded-xl p-2" style={{ background: 'var(--surface-subtle)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Discipline</div>
                <div className="font-display font-bold num mt-0.5">
                  {archA.disciplineScore - archB.disciplineScore >= 0 ? '+' : ''}
                  {archA.disciplineScore - archB.disciplineScore} pts
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {archives.map((a) => (
            <div key={a.id} className="kova-capsule px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold">{a.label}</div>
                <div className="text-[11px] num" style={{ color: 'var(--text-muted)' }}>
                  Épargné : {fmtShort(a.totalSaved)} · Note : {a.disciplineScore}/100
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenWrapped(a)}
                className="rounded-full px-3 py-1 text-[11px] font-semibold border inline-flex items-center gap-1 shrink-0"
                style={{ background: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
              >
                <Sparkles size={11} />
                Wrapped
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Settings: Neon intensity + JSON Sync + Security */}
      <section className="kova-card p-4 space-y-3.5">
        <div className="flex items-center gap-2">
          <Sliders size={15} style={{ color: 'var(--text-muted)' }} />
          <h2 className="font-display text-sm font-bold">Réglages & Données</h2>
        </div>

        <div>
          <div className="text-[11px] font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
            Intensité des effets néon (mode sombre)
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'high', label: 'Néon Élevé' },
                { id: 'medium', label: 'Modéré' },
                { id: 'low', label: 'Réduit' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`neon-${opt.id}`}
                onClick={() => onSetNeonIntensity(opt.id)}
                className="py-2 rounded-xl text-[11px] font-semibold border transition-colors"
                style={{
                  background: neonIntensity === opt.id ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                  borderColor: neonIntensity === opt.id ? 'var(--accent-border)' : 'var(--border)',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="btn-open-json"
            onClick={onOpenJsonSync}
            className="kova-capsule py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Download size={14} />
            Import / Export JSON
          </button>
          <button
            type="button"
            data-testid="btn-open-security"
            onClick={onOpenSecurity}
            className="kova-capsule py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Shield size={14} />
            PIN & Sécurité
          </button>
        </div>
      </section>
    </div>
  );
}
