import { useEffect, useState } from 'react';
import { Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { SheetPortal } from '../SheetPortal';
import { KovaNumpad, formatRawAmount, parseRawAmount } from '../KovaNumpad';
import { fmtShort, type AccountMetrics } from '../../lib/budgetEngine';
import type { KovaAccount } from '../../types/kova';

interface SimulatorSheetProps {
  open: boolean;
  account: KovaAccount;
  metrics: AccountMetrics;
  onAddToWaitlist: (name: string, price: number, hours: 24 | 48 | 72) => void;
  onClose: () => void;
}

export function SimulatorSheet({
  open,
  account,
  metrics,
  onAddToWaitlist,
  onClose,
}: SimulatorSheetProps) {
  const [raw, setRaw] = useState('');
  const [name, setName] = useState('');
  const [hours, setHours] = useState<24 | 48 | 72>(48);

  useEffect(() => {
    if (open) {
      setRaw('');
      setName('');
      setHours(48);
    }
  }, [open]);

  const price = parseRawAmount(raw);
  const afterDispo = metrics.availableAboveFloor - price;
  const afterDaily = afterDispo / Math.max(1, metrics.daysLeft);
  const daysEquiv = metrics.dailyBudget > 0.1 ? price / metrics.dailyBudget : 0;
  const breaksFloor = afterDispo < 0;

  const handleWaitlist = () => {
    if (price <= 0) return;
    onAddToWaitlist(name.trim() || 'Achat réfléchi', price, hours);
    onClose();
  };

  return (
    <SheetPortal
      open={open}
      onClose={onClose}
      title="Je peux me l’acheter ?"
      subtitle="Simule l’impact sur ton reste à vivre avant de craquer."
    >
      <div className="space-y-4">
        <div
          className="rounded-2xl border px-4 py-3 flex items-baseline justify-between"
          style={{ background: 'var(--surface-subtle)', borderColor: 'var(--accent-border)' }}
        >
          <span className="font-display text-3xl font-bold num">
            {formatRawAmount(raw)}
            <span className="kova-caret" />
          </span>
          <span className="font-display text-lg font-semibold" style={{ color: 'var(--text-muted)' }}>
            €
          </span>
        </div>

        {/* Live impact preview */}
        {price > 0 && (
          <div
            className="rounded-2xl border p-3.5 space-y-2"
            style={{
              background: breaksFloor ? 'rgba(255,69,58,0.1)' : 'rgba(48,209,88,0.08)',
              borderColor: breaksFloor ? 'rgba(255,69,58,0.35)' : 'rgba(48,209,88,0.3)',
            }}
          >
            <div className="flex items-center gap-2 text-xs font-semibold">
              {breaksFloor ? (
                <>
                  <AlertTriangle size={15} style={{ color: 'var(--danger)' }} />
                  <span style={{ color: 'var(--danger)' }}>Tu franchis ton plancher de sécurité !</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} style={{ color: 'var(--success)' }} />
                  <span style={{ color: 'var(--success)' }}>Finançable sans toucher au plancher</span>
                </>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="rounded-xl p-2" style={{ background: 'var(--surface)' }}>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Reste</div>
                <div className="font-display text-xs font-bold num mt-0.5">{fmtShort(afterDispo)}</div>
              </div>
              <div className="rounded-xl p-2" style={{ background: 'var(--surface)' }}>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Nouveau /j</div>
                <div className="font-display text-xs font-bold num mt-0.5">{fmtShort(afterDaily)}</div>
              </div>
              <div className="rounded-xl p-2" style={{ background: 'var(--surface)' }}>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Équiv.</div>
                <div className="font-display text-xs font-bold num mt-0.5">
                  {daysEquiv > 0 ? `${daysEquiv.toFixed(1)} j` : '--'}
                </div>
              </div>
            </div>
          </div>
        )}

        <input
          type="text"
          placeholder="Qu’est-ce que tu veux acheter ? (optionnel)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="kova-text-input text-xs py-2.5"
        />

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
            <Clock size={12} /> Pause anti-impulsion :
          </span>
          {([24, 48, 72] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHours(h)}
              className="rounded-full px-3 py-1 text-[11px] font-semibold border"
              style={{
                background: hours === h ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                borderColor: hours === h ? 'var(--accent-border)' : 'var(--border)',
                color: hours === h ? 'var(--text)' : 'var(--text-muted)',
              }}
            >
              {h}h
            </button>
          ))}
        </div>

        <KovaNumpad
          value={raw}
          onChange={setRaw}
          onConfirm={handleWaitlist}
          confirmLabel={`Mettre en attente (${hours}h)`}
          accent={account.accent}
          active={open}
          allowZeroConfirm={false}
        />
      </div>
    </SheetPortal>
  );
}
