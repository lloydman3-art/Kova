import { useEffect, useState } from 'react';
import { Trash2, Hash, CalendarDays, Sparkles } from 'lucide-react';
import { SheetPortal } from '../SheetPortal';
import { KovaNumpad, formatRawAmount, numberToRaw, parseRawAmount } from '../KovaNumpad';
import { CategoryIcon } from '../CategoryIcon';
import { CATEGORIES, TAG_SUGGESTIONS } from '../../lib/constants';
import { dateKey, extractTags, fmtShort, roundUpAmount } from '../../lib/budgetEngine';
import type { BudgetEvent, CategoryId, KovaAccount, Transaction } from '../../types/kova';

interface TransactionSheetProps {
  open: boolean;
  initialType: 'expense' | 'income';
  editTx: Transaction | null;
  account: KovaAccount;
  onSave: (payload: {
    id?: string;
    type: 'expense' | 'income';
    amount: number;
    category: CategoryId | 'Entrée';
    label: string;
    date: string;
    tags: string[];
    eventId?: string | null;
  }) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function TransactionSheet({
  open,
  initialType,
  editTx,
  account,
  onSave,
  onDelete,
  onClose,
}: TransactionSheetProps) {
  const [type, setType] = useState<'expense' | 'income'>(initialType);
  const [raw, setRaw] = useState('');
  const [category, setCategory] = useState<CategoryId>('Courses / Jour');
  const [label, setLabel] = useState('');
  const [date, setDate] = useState(dateKey(0));
  const [tagsText, setTagsText] = useState('');
  const [eventId, setEventId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editTx) {
      setType(editTx.type);
      setRaw(numberToRaw(editTx.amount));
      setCategory(editTx.category === 'Entrée' ? 'Courses / Jour' : editTx.category);
      setLabel(editTx.label);
      setDate(editTx.date);
      setTagsText((editTx.tags || []).join(' '));
      setEventId(editTx.eventId ?? null);
    } else {
      setType(initialType);
      setRaw('');
      setCategory('Courses / Jour');
      setLabel('');
      setDate(dateKey(0));
      setTagsText('');
      setEventId(null);
    }
  }, [open, editTx, initialType]);

  const parsedAmount = parseRawAmount(raw);
  const roundupPreview =
    !editTx && type === 'expense' && !eventId && parsedAmount > 0
      ? roundUpAmount(parsedAmount, account.roundUp)
      : 0;

  const toggleSuggestedTag = (tag: string) => {
    const current = extractTags(tagsText);
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    setTagsText(next.join(' '));
  };

  const handleConfirm = () => {
    if (parsedAmount <= 0) return;
    onSave({
      id: editTx?.id,
      type,
      amount: parsedAmount,
      category: type === 'income' ? 'Entrée' : category,
      label: label.trim().slice(0, 48),
      date: date || dateKey(0),
      tags: extractTags(tagsText),
      eventId: type === 'income' ? null : eventId,
    });
    onClose();
  };

  return (
    <SheetPortal
      open={open}
      onClose={onClose}
      title={editTx ? 'Modifier le mouvement' : type === 'expense' ? 'Nouvelle dépense' : 'Nouvelle entrée'}
      subtitle={`Compte : ${account.name}`}
    >
      <div className="space-y-4">
        {/* Type toggle */}
        <div
          className="grid grid-cols-2 p-1 rounded-2xl border"
          style={{ background: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
        >
          {(['expense', 'income'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className="py-2 rounded-xl text-xs font-semibold transition-all"
              style={{
                background: type === t ? 'var(--surface)' : 'transparent',
                color: type === t ? 'var(--text)' : 'var(--text-muted)',
                border: type === t ? '1px solid var(--border)' : '1px solid transparent',
              }}
            >
              {t === 'expense' ? '− Dépense' : '+ Entrée'}
            </button>
          ))}
        </div>

        {/* Amount Display (NO native input) */}
        <div
          data-testid="tx-amount-display"
          className="rounded-2xl border px-4 py-3.5 flex items-baseline justify-between"
          style={{ background: 'var(--surface-subtle)', borderColor: 'var(--accent-border)' }}
        >
          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-muted)' }}>
              Montant (pavé KOVA)
            </div>
            <div className="font-display text-4xl font-bold num leading-none">
              {type === 'expense' ? '− ' : '+ '}
              {formatRawAmount(raw)}
              <span className="kova-caret" />
            </div>
          </div>
          <span className="font-display text-xl font-semibold" style={{ color: 'var(--text-muted)' }}>
            €
          </span>
        </div>

        {roundupPreview > 0 && (
          <div
            className="text-[11px] rounded-xl px-3 py-1.5 border flex items-center gap-1.5"
            style={{
              background: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
              color: 'var(--text)',
            }}
          >
            <Sparkles size={12} style={{ color: 'var(--accent)' }} />
            Arrondi auto : <strong>+{fmtShort(roundupPreview)}</strong> mis en réserve
          </div>
        )}

        {/* Categories */}
        {type === 'expense' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold border transition-all"
                  style={{
                    background: active ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                    borderColor: active ? 'var(--accent-border)' : 'var(--border)',
                    color: active ? 'var(--text)' : 'var(--text-muted)',
                  }}
                >
                  <CategoryIcon category={c.id} size={12} />
                  {c.short}
                </button>
              );
            })}
          </div>
        )}

        {/* Link to Budget Event */}
        {type === 'expense' && account.events.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[10px] font-semibold shrink-0 flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
              <CalendarDays size={11} />
              Événement :
            </span>
            <button
              type="button"
              onClick={() => setEventId(null)}
              className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium border"
              style={{
                background: !eventId ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                borderColor: !eventId ? 'var(--accent-border)' : 'var(--border)',
                color: !eventId ? 'var(--text)' : 'var(--text-muted)',
              }}
            >
              Cycle normal
            </button>
            {account.events.map((ev: BudgetEvent) => {
              const active = eventId === ev.id;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setEventId(ev.id)}
                  className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold border inline-flex items-center gap-1.5"
                  style={{
                    background: active ? `${ev.accent}22` : 'var(--surface-subtle)',
                    borderColor: active ? `${ev.accent}66` : 'var(--border)',
                    color: active ? 'var(--text)' : 'var(--text-muted)',
                  }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: ev.accent }} />
                  {ev.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Text fields (label, date, #tags) */}
        <div className="grid grid-cols-[1fr_126px] gap-2">
          <input
            type="text"
            data-testid="tx-label-input"
            placeholder="Libellé (ex : Courses Carrefour)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="kova-text-input text-xs py-2.5"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="kova-text-input text-xs py-2.5 px-2.5"
          />
        </div>

        <div className="space-y-1.5">
          <div className="relative">
            <Hash
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-subtle)' }}
            />
            <input
              type="text"
              data-testid="tx-tags-input"
              placeholder="#tags libres (ex : #soirée #uber)"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="kova-text-input text-xs py-2 pl-8"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {TAG_SUGGESTIONS.map((tag) => {
              const selected = extractTags(tagsText).includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleSuggestedTag(tag)}
                  className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-medium border"
                  style={{
                    background: selected ? 'var(--accent-soft)' : 'transparent',
                    borderColor: selected ? 'var(--accent-border)' : 'var(--border)',
                    color: selected ? 'var(--text)' : 'var(--text-muted)',
                  }}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Universal integrated KovaNumpad */}
        <KovaNumpad
          value={raw}
          onChange={setRaw}
          onConfirm={handleConfirm}
          confirmLabel={editTx ? 'Enregistrer' : type === 'expense' ? 'Ajouter la dépense' : 'Ajouter l’entrée'}
          accent={account.accent}
          active={open}
          allowZeroConfirm={false}
        />

        {editTx && (
          <button
            type="button"
            onClick={() => {
              onDelete(editTx.id);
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
            Supprimer ce mouvement
          </button>
        )}
      </div>
    </SheetPortal>
  );
}
