import { useMemo, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Circle, TrendingUp, CalendarDays } from 'lucide-react';
import { AmountField, NumpadSheet } from '../components/KovaNumpad';
import { CATEGORIES } from '../lib/constants';
import {
  computeEventUsage,
  computeFixedAudit,
  fmtEuro,
  fmtShort,
  type AccountMetrics,
} from '../lib/budgetEngine';
import type { BudgetEvent, CategoryId, KovaAccount } from '../types/kova';

interface BudgetViewProps {
  account: KovaAccount;
  metrics: AccountMetrics;
  onUpdateAccount: (patch: Partial<KovaAccount>) => void;
  onAddFixed: (name: string, amount: number) => void;
  onUpdateFixed: (id: string, patch: { paid?: boolean; amount?: number }) => void;
  onDeleteFixed: (id: string) => void;
  onOpenEvent: (ev: BudgetEvent | null) => void;
}

const FLOOR_PRESETS = [0, 100, 250, 500, 1000];

export function BudgetView({
  account,
  metrics,
  onUpdateAccount,
  onAddFixed,
  onUpdateFixed,
  onDeleteFixed,
  onOpenEvent,
}: BudgetViewProps) {
  const [excludedFixedIds, setExcludedFixedIds] = useState<string[]>([]);
  const [newFixedName, setNewFixedName] = useState('');
  const [newFixedAmount, setNewFixedAmount] = useState(15);
  const [addingFixed, setAddingFixed] = useState(false);

  const [numpad, setNumpad] = useState<
    | { kind: 'floor' }
    | { kind: 'dailyCap' }
    | { kind: 'newFixed' }
    | { kind: 'editFixed'; id: string; name: string; amount: number }
    | { kind: 'catLimit'; cat: CategoryId; amount: number }
    | null
  >(null);

  const audit = useMemo(
    () => computeFixedAudit(account, metrics, excludedFixedIds),
    [account, metrics, excludedFixedIds]
  );

  const toggleExcluded = (id: string) => {
    setExcludedFixedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveNewFixed = () => {
    if (!newFixedName.trim() || newFixedAmount <= 0) return;
    onAddFixed(newFixedName, newFixedAmount);
    setNewFixedName('');
    setNewFixedAmount(15);
    setAddingFixed(false);
  };

  return (
    <div className="space-y-5">
      {/* Safety Floor & Manual Daily Cap */}
      <section className="kova-card p-4 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold">Plancher & Plafond /jour</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Solde banque − plancher − fixes = {fmtEuro(metrics.availableAboveFloor)} dispo ({metrics.daysLeft} j).
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {FLOOR_PRESETS.map((p) => {
              const active = Math.abs(account.safetyFloor - p) < 0.01;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => onUpdateAccount({ safetyFloor: p })}
                  className="rounded-full px-3 py-1 text-[11px] font-semibold num border"
                  style={{
                    background: active ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                    borderColor: active ? 'var(--accent-border)' : 'var(--border)',
                    color: active ? 'var(--text)' : 'var(--text-muted)',
                  }}
                >
                  {p === 0 ? '0 €' : `${p.toLocaleString('fr-FR')} €`}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <AmountField
              label="Plancher de sécurité"
              value={account.safetyFloor}
              testId="budget-floor-field"
              onClick={() => setNumpad({ kind: 'floor' })}
              size="sm"
            />
            <AmountField
              label="Plafond manuel /j"
              value={account.manualDailyCap}
              placeholder="Auto"
              testId="budget-cap-field"
              onClick={() => setNumpad({ kind: 'dailyCap' })}
              size="sm"
            />
          </div>
        </div>
      </section>

      {/* Fixed Charges + Annual Hidden Cost Audit ("Tester sans") */}
      <section className="kova-card p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold">Audit des charges fixes</h2>
            <p className="text-xs mt-0.5 num" style={{ color: 'var(--text-muted)' }}>
              {fmtShort(audit.totalMonthly)}/mois · Coût annuel :{' '}
              <strong>{fmtShort(audit.totalAnnual)}/an</strong> ({audit.incomePercent}% du revenu)
            </p>
          </div>
          <button
            type="button"
            data-testid="btn-add-fixed"
            onClick={() => setAddingFixed((s) => !s)}
            className="h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1 border shrink-0"
            style={{
              background: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
            }}
          >
            <Plus size={13} />
            Fixe
          </button>
        </div>

        {/* Live simulation banner when "Tester sans" toggled */}
        {audit.excludedMonthly > 0 && (
          <div
            data-testid="fixed-audit-gain"
            className="rounded-2xl border p-3 flex items-center gap-3"
            style={{
              background: 'rgba(48,209,88,0.12)',
              borderColor: 'rgba(48,209,88,0.34)',
            }}
          >
            <TrendingUp size={18} style={{ color: 'var(--success)' }} />
            <div className="text-xs">
              <div className="font-semibold" style={{ color: 'var(--success)' }}>
                Simulation « Tester sans » active
              </div>
              <div className="num mt-0.5">
                Gain : <strong>+{fmtEuro(audit.deltaDaily)}/jour</strong> ·{' '}
                <strong>+{fmtShort(audit.deltaAnnual)}/an</strong>
              </div>
            </div>
          </div>
        )}

        {/* Inline add fixed form (uses KovaNumpad via AmountField) */}
        {addingFixed && (
          <div className="kova-capsule p-3 space-y-2.5">
            <input
              type="text"
              data-testid="fixed-name-input"
              placeholder="Nom (ex : Netflix, Salle sport)"
              value={newFixedName}
              onChange={(e) => setNewFixedName(e.target.value)}
              className="kova-text-input text-xs py-2.5"
            />
            <AmountField
              label="Montant mensuel"
              value={newFixedAmount}
              testId="fixed-amount-field"
              onClick={() => setNumpad({ kind: 'newFixed' })}
              size="sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAddingFixed(false)}
                className="flex-1 py-2 rounded-xl text-xs font-semibold border"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              >
                Annuler
              </button>
              <button
                type="button"
                data-testid="fixed-save-btn"
                onClick={handleSaveNewFixed}
                className="flex-1 kova-btn-accent py-2 rounded-xl text-xs font-display"
              >
                Ajouter
              </button>
            </div>
          </div>
        )}

        {/* Fixed charges list */}
        <div className="space-y-2">
          {audit.items.length === 0 ? (
            <div className="text-xs py-3 text-center" style={{ color: 'var(--text-muted)' }}>
              Aucune charge fixe sur ce compte.
            </div>
          ) : (
            audit.items.map((item) => (
              <div
                key={item.id}
                className="kova-capsule p-3 space-y-2 transition-opacity"
                style={{ opacity: item.excluded ? 0.62 : 1 }}
              >
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onUpdateFixed(item.id, { paid: !item.paid })}
                    aria-label={item.paid ? 'Marquer à venir' : 'Marquer passée'}
                    className="shrink-0"
                    style={{ color: item.paid ? 'var(--success)' : 'var(--text-muted)' }}
                  >
                    {item.paid ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{item.name}</div>
                    <div className="text-[11px] num" style={{ color: 'var(--text-muted)' }}>
                      {item.paid ? 'Passée' : 'À venir'} ·{' '}
                      <strong>{fmtShort(item.annualCost)}/an</strong> · {item.incomePercent}%
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setNumpad({
                        kind: 'editFixed',
                        id: item.id,
                        name: item.name,
                        amount: item.amount,
                      })
                    }
                    className="font-display text-sm font-bold num px-2 py-1 rounded-lg border shrink-0"
                    style={{
                      background: 'var(--surface-subtle)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    {fmtShort(item.amount)}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteFixed(item.id)}
                    aria-label="Supprimer la charge"
                    className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                {/* "Tester sans" switch */}
                <div className="flex items-center justify-between pt-1.5 border-t" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {item.excluded ? 'Simulée supprimée' : 'Coût annuel caché : ' + fmtShort(item.annualCost)}
                  </span>
                  <button
                    type="button"
                    data-testid={`test-without-${item.id}`}
                    onClick={() => toggleExcluded(item.id)}
                    className="rounded-full px-2.5 py-1 text-[10px] font-semibold border transition-colors"
                    style={{
                      background: item.excluded ? 'rgba(48,209,88,0.16)' : 'var(--surface-subtle)',
                      borderColor: item.excluded ? 'rgba(48,209,88,0.4)' : 'var(--border)',
                      color: item.excluded ? 'var(--success)' : 'var(--text)',
                    }}
                  >
                    {item.excluded ? '✓ Sans elle' : 'Tester sans'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Category caps */}
      <section className="kova-card p-4 space-y-3">
        <h2 className="font-display text-base font-bold">Plafonds par catégorie</h2>
        <div className="space-y-3">
          {CATEGORIES.map((c) => {
            const limit = account.categoryLimits[c.id] || 0;
            const spent = metrics.catTotals[c.id] || 0;
            const ratio = limit > 0 ? spent / limit : 0;
            const barColor =
              ratio > 1 ? 'var(--danger)' : ratio >= 0.8 ? 'var(--warning)' : 'var(--accent)';
            return (
              <div key={c.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{c.id}</span>
                  <button
                    type="button"
                    onClick={() => setNumpad({ kind: 'catLimit', cat: c.id, amount: limit })}
                    className="num font-semibold px-2 py-0.5 rounded-lg border"
                    style={{
                      background: 'var(--surface-subtle)',
                      borderColor: 'var(--border)',
                      color: ratio > 1 ? 'var(--danger)' : 'var(--text)',
                    }}
                  >
                    {fmtShort(spent)} / {limit > 0 ? fmtShort(limit) : 'Définir'}
                  </button>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-subtle)' }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${limit > 0 ? Math.min(100, Math.round(ratio * 100)) : 0}%`,
                      background: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Events management */}
      <section className="kova-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold flex items-center gap-1.5">
            <CalendarDays size={16} />
            Budgets Événements
          </h2>
          <button
            type="button"
            onClick={() => onOpenEvent(null)}
            className="text-xs font-semibold inline-flex items-center gap-1"
            style={{ color: 'var(--accent)' }}
          >
            <Plus size={13} /> Ajouter
          </button>
        </div>
        {account.events.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Aucun événement actif. Crée une enveloppe pour isoler un week-end ou un gros achat prévu.
          </p>
        ) : (
          <div className="space-y-2">
            {account.events.map((ev) => {
              const u = computeEventUsage(ev, metrics);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onOpenEvent(ev)}
                  className="w-full kova-capsule p-3 flex items-center justify-between text-left"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: ev.accent }} />
                      {ev.name}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {ev.startDate} → {ev.endDate}
                    </div>
                  </div>
                  <div className="font-display text-xs font-bold num">
                    {fmtShort(u.spent)} / {fmtShort(ev.cap)}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <NumpadSheet
        open={numpad !== null}
        title={
          numpad?.kind === 'floor'
            ? 'Plancher de sécurité'
            : numpad?.kind === 'dailyCap'
              ? 'Plafond manuel par jour (0 = auto)'
              : numpad?.kind === 'newFixed'
                ? 'Montant de la charge fixe'
                : numpad?.kind === 'editFixed'
                  ? `Modifier : ${numpad.name}`
                  : numpad?.kind === 'catLimit'
                    ? `Plafond : ${numpad.cat}`
                    : ''
        }
        initialValue={
          numpad?.kind === 'floor'
            ? account.safetyFloor
            : numpad?.kind === 'dailyCap'
              ? account.manualDailyCap
              : numpad?.kind === 'newFixed'
                ? newFixedAmount
                : numpad?.kind === 'editFixed'
                  ? numpad.amount
                  : numpad?.kind === 'catLimit'
                    ? numpad.amount
                    : 0
        }
        accent={account.accent}
        onConfirm={(val) => {
          if (!numpad) return;
          if (numpad.kind === 'floor') onUpdateAccount({ safetyFloor: val });
          else if (numpad.kind === 'dailyCap') onUpdateAccount({ manualDailyCap: val });
          else if (numpad.kind === 'newFixed') setNewFixedAmount(val);
          else if (numpad.kind === 'editFixed') onUpdateFixed(numpad.id, { amount: val });
          else if (numpad.kind === 'catLimit') {
            onUpdateAccount({
              categoryLimits: { ...account.categoryLimits, [numpad.cat]: val },
            });
          }
        }}
        onClose={() => setNumpad(null)}
      />
    </div>
  );
}
