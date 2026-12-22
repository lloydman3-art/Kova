import { useState } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import { SheetPortal } from '../SheetPortal';
import { AmountField, NumpadSheet } from '../KovaNumpad';
import { NEON_THEMES } from '../../lib/constants';
import type { KovaAccount } from '../../types/kova';

interface AccountSheetProps {
  open: boolean;
  accounts: KovaAccount[];
  activeAccount: KovaAccount;
  onSelect: (id: string) => void;
  onCreate: (data: {
    name: string;
    accent: string;
    resetDay: number;
    monthlyIncome: number;
    safetyFloor: number;
  }) => void;
  onUpdate: (id: string, patch: Partial<KovaAccount>) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function AccountSheet({
  open,
  accounts,
  activeAccount,
  onSelect,
  onCreate,
  onUpdate,
  onDelete,
  onClose,
}: AccountSheetProps) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAccent, setNewAccent] = useState('#FF2A85');
  const [newReset, setNewReset] = useState(1);
  const [newIncome, setNewIncome] = useState(500);
  const [newFloor, setNewFloor] = useState(0);
  const [numpadTarget, setNumpadTarget] = useState<'newIncome' | 'newFloor' | 'editIncome' | null>(
    null
  );

  const handleCreate = () => {
    if (!newName.trim()) return;
    onCreate({
      name: newName.trim().slice(0, 24),
      accent: newAccent,
      resetDay: Math.min(28, Math.max(1, newReset)),
      monthlyIncome: newIncome,
      safetyFloor: newFloor,
    });
    setNewName('');
    setCreating(false);
  };

  return (
    <>
      <SheetPortal
        open={open}
        onClose={onClose}
        title="Comptes multi-cloisonnés"
        subtitle="Chaque compte a son propre cycle, thème, solde et historique."
      >
        <div className="space-y-4">
          {/* Active account quick editor */}
          <div className="kova-capsule p-4 space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Compte actif : {activeAccount.name}
            </div>
            <input
              type="text"
              value={activeAccount.name}
              onChange={(e) => onUpdate(activeAccount.id, { name: e.target.value.slice(0, 24) })}
              className="kova-text-input text-sm font-medium"
              placeholder="Nom du compte"
            />
            <AmountField
              label="Revenu / base mensuelle du cycle"
              value={activeAccount.monthlyIncome}
              onClick={() => setNumpadTarget('editIncome')}
              size="sm"
            />
            <div>
              <div className="text-[11px] font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Jour de reset mensuel : <strong>le {activeAccount.resetDay}</strong>
              </div>
              <input
                type="range"
                min={1}
                max={28}
                value={activeAccount.resetDay}
                onChange={(e) => onUpdate(activeAccount.id, { resetDay: Number(e.target.value) })}
                className="w-full accent-[var(--accent)]"
              />
            </div>
            <div>
              <div className="text-[11px] font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
                Thème néon du compte (8 couleurs)
              </div>
              <div className="flex flex-wrap gap-2">
                {NEON_THEMES.map((t) => {
                  const selected = activeAccount.accent.toLowerCase() === t.hex.toLowerCase();
                  return (
                    <button
                      key={t.id}
                      type="button"
                      title={t.label}
                      onClick={() => onUpdate(activeAccount.id, { accent: t.hex })}
                      className="h-8 w-8 rounded-full flex items-center justify-center border-2 transition-transform active:scale-90"
                      style={{
                        background: t.hex,
                        borderColor: selected ? 'var(--text)' : 'transparent',
                      }}
                    >
                      {selected && <Check size={14} color="#050607" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* All accounts list */}
          <div className="space-y-2">
            {accounts.map((acc) => {
              const isAct = acc.id === activeAccount.id;
              return (
                <div
                  key={acc.id}
                  className="kova-capsule px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onSelect(acc.id)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                  >
                    <span className="h-3 w-3 rounded-full shrink-0" style={{ background: acc.accent }} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{acc.name}</div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Reset le {acc.resetDay} · {acc.transactions.length} mvts
                      </div>
                    </div>
                  </button>
                  {isAct && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-soft)', color: 'var(--text)' }}>
                      Actif
                    </span>
                  )}
                  {accounts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDelete(acc.id)}
                      aria-label={`Supprimer ${acc.name}`}
                      className="h-8 w-8 rounded-xl flex items-center justify-center"
                      style={{ color: 'var(--danger)', background: 'rgba(255,69,58,0.08)' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Create new account */}
          {!creating ? (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="w-full py-3 rounded-2xl border border-dashed text-xs font-semibold flex items-center justify-center gap-1.5"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text)' }}
            >
              <Plus size={15} />
              Ajouter un nouveau compte
            </button>
          ) : (
            <div className="kova-capsule p-4 space-y-3">
              <div className="text-xs font-bold font-display">Nouveau compte</div>
              <input
                type="text"
                placeholder="Nom (ex : Job d’été, Projet)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="kova-text-input text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <AmountField
                  label="Solde initial"
                  value={newIncome}
                  onClick={() => setNumpadTarget('newIncome')}
                  size="sm"
                />
                <AmountField
                  label="Plancher"
                  value={newFloor}
                  onClick={() => setNumpadTarget('newFloor')}
                  size="sm"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {NEON_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setNewAccent(t.hex)}
                    className="h-7 w-7 rounded-full border-2"
                    style={{
                      background: t.hex,
                      borderColor: newAccent === t.hex ? 'var(--text)' : 'transparent',
                    }}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-semibold border"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleCreate}
                  className="flex-1 kova-btn-accent py-2.5 rounded-xl text-xs font-display"
                >
                  Créer
                </button>
              </div>
            </div>
          )}
        </div>
      </SheetPortal>

      <NumpadSheet
        open={numpadTarget !== null}
        title={
          numpadTarget === 'editIncome'
            ? 'Revenu mensuel du compte'
            : numpadTarget === 'newIncome'
              ? 'Solde initial du nouveau compte'
              : 'Plancher de sécurité'
        }
        initialValue={
          numpadTarget === 'editIncome'
            ? activeAccount.monthlyIncome
            : numpadTarget === 'newIncome'
              ? newIncome
              : newFloor
        }
        accent={numpadTarget === 'editIncome' ? activeAccount.accent : newAccent}
        onConfirm={(val) => {
          if (numpadTarget === 'editIncome') onUpdate(activeAccount.id, { monthlyIncome: val });
          else if (numpadTarget === 'newIncome') setNewIncome(val);
          else if (numpadTarget === 'newFloor') setNewFloor(val);
        }}
        onClose={() => setNumpadTarget(null)}
      />
    </>
  );
}
