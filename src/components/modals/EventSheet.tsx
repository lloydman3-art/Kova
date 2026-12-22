import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { SheetPortal } from '../SheetPortal';
import { AmountField, NumpadSheet } from '../KovaNumpad';
import { NEON_THEMES } from '../../lib/constants';
import { dateKey } from '../../lib/budgetEngine';
import type { BudgetEvent } from '../../types/kova';

interface EventSheetProps {
  open: boolean;
  editEvent: BudgetEvent | null;
  onSave: (ev: Omit<BudgetEvent, 'id'> & { id?: string }) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function EventSheet({ open, editEvent, onSave, onDelete, onClose }: EventSheetProps) {
  const [name, setName] = useState('');
  const [cap, setCap] = useState(80);
  const [startDate, setStartDate] = useState(dateKey(0));
  const [endDate, setEndDate] = useState(dateKey(2));
  const [accent, setAccent] = useState('#00F0FF');
  const [numpadOpen, setNumpadOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editEvent) {
      setName(editEvent.name);
      setCap(editEvent.cap);
      setStartDate(editEvent.startDate);
      setEndDate(editEvent.endDate);
      setAccent(editEvent.accent);
    } else {
      setName('');
      setCap(80);
      setStartDate(dateKey(0));
      setEndDate(dateKey(2));
      setAccent('#00F0FF');
    }
  }, [open, editEvent]);

  const handleSave = () => {
    if (!name.trim() || cap <= 0) return;
    onSave({
      id: editEvent?.id,
      name: name.trim().slice(0, 36),
      cap,
      startDate,
      endDate,
      accent,
    });
    onClose();
  };

  return (
    <>
      <SheetPortal
        open={open}
        onClose={onClose}
        title={editEvent ? 'Modifier l’événement' : 'Budget Événement / Parenthèse'}
        subtitle="Les dépenses liées sont déduites de ton solde réel sans fausser ta moyenne /jour."
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Nom de la parenthèse
            </label>
            <input
              type="text"
              data-testid="event-name-input"
              placeholder="ex : Week-end Lyon, Festival, Noël"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="kova-text-input"
            />
          </div>

          <AmountField
            label="Plafond de l’enveloppe"
            value={cap}
            testId="event-cap-field"
            onClick={() => setNumpadOpen(true)}
            size="lg"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Début
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="kova-text-input text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Fin
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="kova-text-input text-xs"
              />
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
              Couleur de l’enveloppe
            </div>
            <div className="flex flex-wrap gap-2">
              {NEON_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAccent(t.hex)}
                  aria-label={t.label}
                  className="h-8 w-8 rounded-full border-2 transition-transform active:scale-90"
                  style={{
                    background: t.hex,
                    borderColor: accent === t.hex ? 'var(--text)' : 'transparent',
                  }}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            data-testid="event-save-btn"
            disabled={!name.trim() || cap <= 0}
            onClick={handleSave}
            className="w-full kova-btn-accent rounded-2xl py-3.5 text-sm font-display disabled:opacity-40"
          >
            {editEvent ? 'Mettre à jour' : 'Créer le budget événement'}
          </button>

          {editEvent && (
            <button
              type="button"
              onClick={() => {
                onDelete(editEvent.id);
                onClose();
              }}
              className="w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border"
              style={{
                borderColor: 'rgba(255,69,58,0.3)',
                color: 'var(--danger)',
                background: 'rgba(255,69,58,0.08)',
              }}
            >
              <Trash2 size={14} />
              Supprimer l’événement
            </button>
          )}
        </div>
      </SheetPortal>

      <NumpadSheet
        open={numpadOpen}
        title="Plafond de l’événement"
        initialValue={cap}
        allowZero={false}
        accent={accent}
        onConfirm={(val) => setCap(val)}
        onClose={() => setNumpadOpen(false)}
      />
    </>
  );
}
