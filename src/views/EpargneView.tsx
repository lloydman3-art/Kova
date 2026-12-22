import { useState } from 'react';
import {
  PiggyBank,
  Plus,
  Trash2,
  Check,
  Clock,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import { AmountField, NumpadSheet } from '../components/KovaNumpad';
import { fmtShort, type AccountMetrics } from '../lib/budgetEngine';
import type { KovaAccount } from '../types/kova';

interface EpargneViewProps {
  account: KovaAccount;
  metrics: AccountMetrics;
  onUpdateAccount: (patch: Partial<KovaAccount>) => void;
  onMarkTransferred: () => void;
  onSecureToday: () => void;
  onAddGoal: (name: string, target: number) => void;
  onContributeGoal: (id: string, amount: number) => void;
  onDeleteGoal: (id: string) => void;
  onResistWaitlist: (id: string) => void;
  onDeleteWaitlist: (id: string) => void;
  onOpenSim: () => void;
}

export function EpargneView({
  account,
  metrics,
  onUpdateAccount,
  onMarkTransferred,
  onSecureToday,
  onAddGoal,
  onContributeGoal,
  onDeleteGoal,
  onResistWaitlist,
  onDeleteWaitlist,
  onOpenSim,
}: EpargneViewProps) {
  const [addingGoal, setAddingGoal] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState(200);

  const [numpad, setNumpad] = useState<
    | { kind: 'payFirst' }
    | { kind: 'goalTarget' }
    | { kind: 'goalAdd'; id: string; name: string }
    | null
  >(null);

  const handleCreateGoal = () => {
    if (!goalName.trim() || goalTarget <= 0) return;
    onAddGoal(goalName, goalTarget);
    setGoalName('');
    setGoalTarget(200);
    setAddingGoal(false);
  };

  return (
    <div className="space-y-4">
      {/* Livret reminder card */}
      <section className="kova-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Réserve sécurisée
            </div>
            <div className="font-display text-3xl font-bold num mt-0.5 sensitive">
              {fmtShort(account.reserveAmount)}
            </div>
          </div>
          <div
            className="h-11 w-11 rounded-2xl flex items-center justify-center border"
            style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' }}
          >
            <PiggyBank size={22} />
          </div>
        </div>

        {account.pendingLivretTransfer > 0.01 && (
          <div
            className="rounded-2xl border p-3 flex items-center justify-between gap-2"
            style={{
              background: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
            }}
          >
            <div className="text-xs">
              <div className="font-semibold">À virer vers ton livret</div>
              <div className="font-display font-bold num">{fmtShort(account.pendingLivretTransfer)}</div>
            </div>
            <button
              type="button"
              onClick={onMarkTransferred}
              className="kova-btn-accent rounded-xl px-3 py-2 text-[11px] font-display inline-flex items-center gap-1"
            >
              <Check size={13} />
              Viré
            </button>
          </div>
        )}

        {metrics.remainingToday >= 0.5 && (
          <button
            type="button"
            onClick={onSecureToday}
            className="w-full kova-capsule py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <ShieldCheck size={14} style={{ color: 'var(--accent)' }} />
            Sécuriser le reste du jour (+{fmtShort(metrics.remainingToday)})
          </button>
        )}
      </section>

      {/* Pay yourself first + Auto Round-Up */}
      <section className="kova-card p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold">Paye-toi en premier</h2>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Montant bloqué automatiquement dès le début du cycle.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateAccount({ payFirstActive: !account.payFirstActive })}
            className="rounded-full px-3 py-1 text-[11px] font-semibold border"
            style={{
              background: account.payFirstActive ? 'var(--accent-soft)' : 'var(--surface-subtle)',
              borderColor: account.payFirstActive ? 'var(--accent-border)' : 'var(--border)',
            }}
          >
            {account.payFirstActive ? 'Actif' : 'Inactif'}
          </button>
        </div>

        <AmountField
          label="Épargne mensuelle bloquée"
          value={account.payFirstAmount}
          onClick={() => setNumpad({ kind: 'payFirst' })}
          size="sm"
        />

        <div className="pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border)' }}>
          <div>
            <div className="text-xs font-semibold">Arrondi automatique</div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              Chaque dépense arrondie va en réserve
            </div>
          </div>
          <div className="flex gap-1.5">
            {([0, 1, 2] as const).map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => onUpdateAccount({ roundUp: step })}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold num border"
                style={{
                  background: account.roundUp === step ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                  borderColor: account.roundUp === step ? 'var(--accent-border)' : 'var(--border)',
                }}
              >
                {step === 0 ? 'Off' : `${step} €`}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Savings goals (Cagnottes) */}
      <section className="kova-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">Cagnottes & objectifs</h2>
          <button
            type="button"
            onClick={() => setAddingGoal((s) => !s)}
            className="text-xs font-semibold inline-flex items-center gap-1"
            style={{ color: 'var(--accent)' }}
          >
            <Plus size={13} />
            Créer
          </button>
        </div>

        {addingGoal && (
          <div className="kova-capsule p-3 space-y-2.5">
            <input
              type="text"
              placeholder="Nom de la cagnotte"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              className="kova-text-input text-xs py-2.5"
            />
            <AmountField
              label="Objectif"
              value={goalTarget}
              onClick={() => setNumpad({ kind: 'goalTarget' })}
              size="sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAddingGoal(false)}
                className="flex-1 py-2 rounded-xl text-xs font-semibold border"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleCreateGoal}
                className="flex-1 kova-btn-accent py-2 rounded-xl text-xs font-display"
              >
                Créer
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          {account.goals.length === 0 ? (
            <p className="text-xs text-center py-2" style={{ color: 'var(--text-muted)' }}>
              Aucune cagnotte pour le moment.
            </p>
          ) : (
            account.goals.map((g) => {
              const pct = Math.min(100, Math.round((g.current / Math.max(1, g.target)) * 100));
              return (
                <div key={g.id} className="kova-capsule p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{g.name}</div>
                      <div className="text-[11px] num" style={{ color: 'var(--text-muted)' }}>
                        {fmtShort(g.current)} / {fmtShort(g.target)} ({pct}%)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(g.id)}
                      aria-label="Supprimer cagnotte"
                      style={{ color: 'var(--danger)' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-subtle)' }}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, background: 'var(--accent)' }}
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onContributeGoal(g.id, 10)}
                      className="kova-btn-accent rounded-xl px-3 py-1.5 text-[11px] font-display"
                    >
                      +10 €
                    </button>
                    <button
                      type="button"
                      onClick={() => onContributeGoal(g.id, 20)}
                      className="kova-btn-accent rounded-xl px-3 py-1.5 text-[11px] font-display"
                    >
                      +20 €
                    </button>
                    <button
                      type="button"
                      onClick={() => setNumpad({ kind: 'goalAdd', id: g.id, name: g.name })}
                      className="flex-1 rounded-xl py-1.5 text-[11px] font-semibold border"
                      style={{ borderColor: 'var(--border)', background: 'var(--surface-subtle)' }}
                    >
                      Montant…
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Anti-impulse Waitlist */}
      <section className="kova-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold">Liste d’attente anti-impulsion</h2>
            <div className="text-[11px] mt-0.5" style={{ color: 'var(--success)' }}>
              Argent sauvé : <strong className="num">{fmtShort(account.savedFromImpulses)}</strong>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSim}
            className="rounded-full px-3 py-1.5 text-[11px] font-semibold border inline-flex items-center gap-1"
            style={{ background: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
          >
            <HelpCircle size={12} />
            Simuler
          </button>
        </div>

        <div className="space-y-2">
          {account.waitlist.length === 0 ? (
            <p className="text-xs text-center py-2" style={{ color: 'var(--text-muted)' }}>
              Aucun achat en attente. Utilise « Je peux acheter ? » pour tester une envie.
            </p>
          ) : (
            account.waitlist.map((w) => {
              const msLeft = Math.max(0, w.unlockAt - Date.now());
              const hoursLeft = Math.ceil(msLeft / 3600000);
              return (
                <div key={w.id} className="kova-capsule p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{w.name}</div>
                    <div className="text-[11px] flex items-center gap-1.5 num" style={{ color: 'var(--text-muted)' }}>
                      <Clock size={11} />
                      {hoursLeft > 0 ? `${hoursLeft}h restantes` : 'Déverrouillé'} · {fmtShort(w.price)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onResistWaitlist(w.id)}
                      className="rounded-xl px-2.5 py-1.5 text-[10px] font-semibold border"
                      style={{
                        background: 'rgba(48,209,88,0.12)',
                        borderColor: 'rgba(48,209,88,0.35)',
                        color: 'var(--success)',
                      }}
                    >
                      J’ai résisté
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteWaitlist(w.id)}
                      aria-label="Retirer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <NumpadSheet
        open={numpad !== null}
        title={
          numpad?.kind === 'payFirst'
            ? 'Paye-toi en premier'
            : numpad?.kind === 'goalTarget'
              ? 'Objectif de la cagnotte'
              : numpad?.kind === 'goalAdd'
                ? `Verser dans « ${numpad.name} »`
                : ''
        }
        initialValue={
          numpad?.kind === 'payFirst'
            ? account.payFirstAmount
            : numpad?.kind === 'goalTarget'
              ? goalTarget
              : 15
        }
        accent={account.accent}
        onConfirm={(val) => {
          if (!numpad) return;
          if (numpad.kind === 'payFirst') onUpdateAccount({ payFirstAmount: val });
          else if (numpad.kind === 'goalTarget') setGoalTarget(val);
          else if (numpad.kind === 'goalAdd' && val > 0) onContributeGoal(numpad.id, val);
        }}
        onClose={() => setNumpad(null)}
      />
    </div>
  );
}
