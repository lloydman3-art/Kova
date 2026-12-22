import { useEffect, useState } from 'react';
import { SheetPortal } from '../SheetPortal';
import { KovaNumpad, formatRawAmount, numberToRaw, parseRawAmount } from '../KovaNumpad';
import { fmtEuro } from '../../lib/budgetEngine';
import type { AccountMetrics } from '../../lib/budgetEngine';
import type { KovaAccount } from '../../types/kova';

interface RecalibrateSheetProps {
  open: boolean;
  account: KovaAccount;
  metrics: AccountMetrics;
  onConfirm: (realBankBalance: number) => void;
  onClose: () => void;
}

export function RecalibrateSheet({
  open,
  account,
  metrics,
  onConfirm,
  onClose,
}: RecalibrateSheetProps) {
  const [raw, setRaw] = useState('');

  useEffect(() => {
    if (open) {
      setRaw(numberToRaw(Math.max(0, metrics.realBankBalance)));
    }
  }, [open, metrics.realBankBalance]);

  const target = parseRawAmount(raw);
  const delta = target - metrics.realBankBalance;

  const handleConfirm = () => {
    onConfirm(target);
    onClose();
  };

  return (
    <SheetPortal
      open={open}
      onClose={onClose}
      title="Recalibrer le solde banque"
      subtitle={`Saisis ton vrai solde affiché sur ta banque (${account.name}).`}
    >
      <div className="space-y-4">
        <div
          className="rounded-2xl border px-4 py-3.5"
          style={{ background: 'var(--surface-subtle)', borderColor: 'var(--accent-border)' }}
        >
          <div className="text-[11px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
            Vrai solde bancaire (avant plancher de {fmtEuro(account.safetyFloor)})
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-display text-4xl font-bold num">
              {formatRawAmount(raw)}
              <span className="kova-caret" />
            </span>
            <span className="font-display text-xl font-semibold" style={{ color: 'var(--text-muted)' }}>
              €
            </span>
          </div>
          <div className="text-[11px] mt-2 num" style={{ color: 'var(--text-muted)' }}>
            Solde estimé actuel : {fmtEuro(metrics.realBankBalance)} · Ajustement :{' '}
            <strong style={{ color: delta >= 0 ? 'var(--success)' : 'var(--danger)' }}>
              {fmtEuro(delta, true)}
            </strong>
          </div>
        </div>

        <KovaNumpad
          value={raw}
          onChange={setRaw}
          onConfirm={handleConfirm}
          confirmLabel="Recalibrer maintenant"
          accent={account.accent}
          active={open}
          allowZeroConfirm={true}
        />
      </div>
    </SheetPortal>
  );
}
