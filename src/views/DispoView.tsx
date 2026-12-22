import { useMemo, useState } from 'react';
import {
  Minus,
  Plus,
  HelpCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Search,
  CalendarDays,
  X,
} from 'lucide-react';
import { HeroCard } from '../components/HeroCard';
import { WeatherCard } from '../components/WeatherCard';
import { CategoryIcon } from '../components/CategoryIcon';
import {
  computeEventUsage,
  computeWeather,
  dateKey,
  fmtShort,
  type AccountMetrics,
} from '../lib/budgetEngine';
import type { BudgetEvent, KovaAccount, ThemeMode, Transaction } from '../types/kova';

interface DispoViewProps {
  account: KovaAccount;
  metrics: AccountMetrics;
  theme: ThemeMode;
  privacy: boolean;
  onTogglePrivacy: () => void;
  onOpenBudget: () => void;
  onNewTx: (type: 'expense' | 'income') => void;
  onEditTx: (tx: Transaction) => void;
  onOpenSim: () => void;
  onOpenRecal: () => void;
  onSecureToday: () => void;
  onOpenWrapped: () => void;
  onOpenEvent: (ev: BudgetEvent | null) => void;
}

export function DispoView({
  account,
  metrics,
  theme,
  privacy,
  onTogglePrivacy,
  onOpenBudget,
  onNewTx,
  onEditTx,
  onOpenSim,
  onOpenRecal,
  onSecureToday,
  onOpenWrapped,
  onOpenEvent,
}: DispoViewProps) {
  const [query, setQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const weather = useMemo(() => computeWeather(account, metrics), [account, metrics]);
  const canSecure =
    metrics.remainingToday >= 0.5 &&
    account.lastSecuredDate !== dateKey(0) &&
    !metrics.isSurvival;

  // All available #tags across current cycle & archives
  const allTags = useMemo(() => {
    const set = new Set<string>();
    account.transactions.forEach((t) => (t.tags || []).forEach((tag) => set.add(tag)));
    account.archives.forEach((a) =>
      a.transactions.forEach((t) => (t.tags || []).forEach((tag) => set.add(tag)))
    );
    return Array.from(set).slice(0, 12);
  }, [account.transactions, account.archives]);

  const isSearching = Boolean(query.trim() || activeTag);

  // Instant search across current cycle + archives
  const filteredTransactions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const currentRows = account.transactions.map((tx) => ({ tx, source: 'Cycle actif' }));
    const archiveRows = isSearching
      ? account.archives.flatMap((a) => a.transactions.map((tx) => ({ tx, source: a.label })))
      : [];
    const combined = [...currentRows.reverse(), ...archiveRows];

    return combined.filter(({ tx }) => {
      if (activeTag && !(tx.tags || []).includes(activeTag)) return false;
      if (!q) return true;
      const hay = `${tx.label} ${tx.category} ${(tx.tags || []).join(' ')} ${tx.date}`.toLowerCase();
      return hay.includes(q);
    });
  }, [account.transactions, account.archives, activeTag, isSearching, query]);

  const searchTotal = useMemo(() => {
    return filteredTransactions.reduce(
      (sum, { tx }) => sum + (tx.type === 'expense' ? tx.amount : 0),
      0
    );
  }, [filteredTransactions]);

  const visibleRows = showAll || isSearching ? filteredTransactions : filteredTransactions.slice(0, 6);

  return (
    <div className="space-y-4">
      <HeroCard
        account={account}
        metrics={metrics}
        theme={theme}
        privacy={privacy}
        onTogglePrivacy={onTogglePrivacy}
        onOpenBudget={onOpenBudget}
      />

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          data-testid="btn-new-expense"
          onClick={() => onNewTx('expense')}
          className="kova-btn-accent rounded-2xl py-3.5 px-4 font-display text-sm inline-flex items-center justify-center gap-2"
        >
          <Minus size={16} strokeWidth={2.6} />
          Dépense
        </button>
        <button
          type="button"
          data-testid="btn-new-income"
          onClick={() => onNewTx('income')}
          className="kova-capsule rounded-2xl py-3.5 px-4 font-display text-sm font-semibold inline-flex items-center justify-center gap-2"
          style={{ color: 'var(--text)' }}
        >
          <Plus size={16} strokeWidth={2.4} />
          Entrée
        </button>
      </div>

      {/* Tools rail */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          data-testid="btn-open-sim"
          onClick={onOpenSim}
          className="kova-capsule shrink-0 rounded-full px-3.5 py-2 text-xs font-medium inline-flex items-center gap-1.5"
        >
          <HelpCircle size={13} />
          Je peux acheter ?
        </button>
        <button
          type="button"
          data-testid="btn-open-recal"
          onClick={onOpenRecal}
          className="kova-capsule shrink-0 rounded-full px-3.5 py-2 text-xs font-medium inline-flex items-center gap-1.5"
        >
          <RefreshCw size={13} />
          Recalibrer
        </button>
        {canSecure && (
          <button
            type="button"
            onClick={onSecureToday}
            className="shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 border"
            style={{
              background: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
              color: 'var(--text)',
            }}
          >
            <ShieldCheck size={13} style={{ color: 'var(--accent)' }} />
            Sécuriser +{fmtShort(metrics.remainingToday)}
          </button>
        )}
        <button
          type="button"
          data-testid="btn-open-wrapped"
          onClick={onOpenWrapped}
          className="kova-capsule shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Sparkles size={13} style={{ color: theme === 'dark' ? 'var(--accent)' : 'var(--text)' }} />
          Wrapped
        </button>
      </div>

      {/* End-of-cycle weather forecast */}
      <WeatherCard weather={weather} />

      {/* Active Budget Events / Parenthèses */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="font-display text-sm font-bold flex items-center gap-1.5">
            <CalendarDays size={14} style={{ color: 'var(--text-muted)' }} />
            Événements & Parenthèses
          </h3>
          <button
            type="button"
            data-testid="btn-add-event"
            onClick={() => onOpenEvent(null)}
            className="text-xs font-semibold inline-flex items-center gap-1"
            style={{ color: theme === 'dark' ? 'var(--accent)' : 'var(--text)' }}
          >
            <Plus size={13} />
            Nouveau
          </button>
        </div>

        {account.events.length === 0 ? (
          <button
            type="button"
            onClick={() => onOpenEvent(null)}
            className="w-full kova-capsule py-3 px-4 text-xs text-left border-dashed"
            style={{ color: 'var(--text-muted)' }}
          >
            Ajoute une enveloppe ponctuelle (week-end, festival…) sans fausser ta moyenne /jour.
          </button>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {account.events.map((ev) => {
              const u = computeEventUsage(ev, metrics);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onOpenEvent(ev)}
                  className="kova-capsule p-3.5 text-left space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold truncate">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: ev.accent }} />
                      {ev.name}
                    </span>
                    <span
                      className="text-[11px] font-bold num shrink-0 sensitive"
                      style={{ color: u.isOver ? 'var(--danger)' : 'var(--text)' }}
                    >
                      {fmtShort(u.spent)} / {fmtShort(ev.cap)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-subtle)' }}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, Math.round(u.ratio * 100))}%`,
                        background: u.isOver ? 'var(--danger)' : ev.accent,
                      }}
                    />
                  </div>
                  <div className="text-[10px] flex justify-between" style={{ color: 'var(--text-muted)' }}>
                    <span>
                      {ev.startDate.slice(5)} → {ev.endDate.slice(5)}
                    </span>
                    <span>{u.isOver ? 'Dépassé' : `Reste ${fmtShort(u.remaining)}`}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Instant search + #tags */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="font-display text-sm font-bold">Mouvements récents</h3>
          {filteredTransactions.length > 6 && !isSearching && (
            <button
              type="button"
              onClick={() => setShowAll((s) => !s)}
              className="text-xs font-semibold"
              style={{ color: 'var(--text-muted)' }}
            >
              {showAll ? 'Réduire' : `Tout voir (${filteredTransactions.length})`}
            </button>
          )}
        </div>

        <div className="relative">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-subtle)' }}
          />
          <input
            type="text"
            data-testid="search-input"
            placeholder="Rechercher par texte, catégorie ou #tag (cycle + archives)…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="kova-text-input text-xs py-2.5 pl-9 pr-8"
          />
          {(query || activeTag) && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveTag(null);
              }}
              aria-label="Effacer la recherche"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 h-5 w-5 rounded-full flex items-center justify-center"
              style={{ background: 'var(--surface-hover)', color: 'var(--text-muted)' }}
            >
              <X size={12} />
            </button>
          )}
        </div>

        {allTags.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {allTags.map((tag) => {
              const selected = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  data-testid={`filter-tag-${tag.replace('#', '')}`}
                  onClick={() => setActiveTag(selected ? null : tag)}
                  className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium border transition-colors"
                  style={{
                    background: selected ? 'var(--accent-soft)' : 'var(--surface)',
                    borderColor: selected ? 'var(--accent-border)' : 'var(--border)',
                    color: selected ? 'var(--text)' : 'var(--text-muted)',
                  }}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}

        {isSearching && (
          <div
            data-testid="search-summary"
            className="rounded-xl px-3 py-2 text-[11px] font-medium flex items-center justify-between border"
            style={{
              background: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
            }}
          >
            <span>
              <strong>{filteredTransactions.length}</strong> résultat
              {filteredTransactions.length > 1 ? 's' : ''} trouvé
              {filteredTransactions.length > 1 ? 's' : ''}
            </span>
            <span className="num font-bold sensitive">Total : −{fmtShort(searchTotal)}</span>
          </div>
        )}

        {/* Transactions list */}
        <div className="space-y-2">
          {visibleRows.length === 0 ? (
            <div className="kova-capsule p-5 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Aucun mouvement correspondant.
            </div>
          ) : (
            visibleRows.map(({ tx, source }) => {
              const isIncome = tx.type === 'income';
              const ev = tx.eventId ? account.events.find((e) => e.id === tx.eventId) : null;
              return (
                <button
                  key={`${source}_${tx.id}`}
                  type="button"
                  onClick={() => {
                    if (source === 'Cycle actif') onEditTx(tx);
                  }}
                  className="w-full kova-capsule px-3.5 py-3 flex items-center gap-3 text-left"
                >
                  <div
                    className="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center border"
                    style={{
                      background: isIncome ? 'rgba(48,209,88,0.12)' : 'var(--surface-subtle)',
                      borderColor: isIncome ? 'rgba(48,209,88,0.3)' : 'var(--border)',
                      color: isIncome ? 'var(--success)' : 'var(--text)',
                    }}
                  >
                    <CategoryIcon category={tx.category} size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-semibold truncate">
                        {tx.label || tx.category}
                      </span>
                      {ev && (
                        <span
                          className="shrink-0 text-[9px] font-semibold px-1.5 py-0.5 rounded-full"
                          style={{ background: `${ev.accent}24`, color: 'var(--text)' }}
                        >
                          {ev.name}
                        </span>
                      )}
                      {source !== 'Cycle actif' && (
                        <span
                          className="shrink-0 text-[9px] font-medium px-1.5 py-0.5 rounded-full"
                          style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}
                        >
                          {source}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] flex items-center gap-1.5 flex-wrap mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      <span>{tx.category}</span>
                      <span>·</span>
                      <span className="num">{tx.date}</span>
                      {(tx.tags || []).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-medium"
                          style={{ color: theme === 'dark' ? 'var(--accent)' : 'var(--text)' }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div
                    className="font-display text-sm font-bold num shrink-0 sensitive"
                    style={{ color: isIncome ? 'var(--success)' : 'var(--text)' }}
                  >
                    {isIncome ? '+' : '−'}
                    {fmtShort(tx.amount)}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
