import { Sun, Moon, Lock, Plus, Cloud, HardDrive, RefreshCw, WifiOff, Settings2 } from 'lucide-react';
import { KovaLogo } from './KovaLogo';
import type { KovaAccount, SyncStatus, ThemeMode } from '../types/kova';

interface HeaderProps {
  accounts: KovaAccount[];
  activeAccount: KovaAccount;
  theme: ThemeMode;
  syncStatus: SyncStatus;
  syncError?: string | null;
  onRetrySync?: () => void;
  canLock: boolean;
  onSelectAccount: (id: string) => void;
  onOpenAccounts: () => void;
  onToggleTheme: () => void;
  onLock: () => void;
}

export function Header({
  accounts,
  activeAccount,
  theme,
  syncStatus,
  syncError,
  onRetrySync,
  canLock,
  onSelectAccount,
  onOpenAccounts,
  onToggleTheme,
  onLock,
}: HeaderProps) {
  const syncMeta = {
    local: { label: 'Mode local', Icon: HardDrive },
    synced: { label: 'Synchro', Icon: Cloud },
    syncing: { label: 'Synchro...', Icon: RefreshCw },
    offline: { label: 'Hors-ligne', Icon: WifiOff },
  }[syncStatus];

  const SyncIcon = syncMeta.Icon;

  return (
    <header className="sticky top-0 z-30 pb-3 pt-1">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        {/* Brand */}
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="h-9 w-9 rounded-xl flex items-center justify-center border shrink-0"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
            }}
          >
            <KovaLogo size={22} accent={activeAccount.accent} />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-bold tracking-[0.14em] leading-none">
              KOVA
            </div>
            {syncStatus === 'offline' && onRetrySync ? (
              <button
                type="button"
                onClick={onRetrySync}
                title={syncError ?? 'Réessayer la synchro'}
                className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium leading-none transition-opacity hover:opacity-80 active:scale-95"
                style={{ color: 'var(--danger)' }}
              >
                <SyncIcon size={10} />
                {syncMeta.label}
              </button>
            ) : (
              <div
                className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium leading-none"
                style={{ color: 'var(--text-muted)' }}
                title={syncError ?? undefined}
              >
                <SyncIcon size={10} className={syncStatus === 'syncing' ? 'animate-spin' : ''} />
                {syncMeta.label}
              </div>
            )}
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="toggle-theme"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            className="h-9 w-9 rounded-xl border flex items-center justify-center transition-transform active:scale-95"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {canLock && (
            <button
              type="button"
              data-testid="lock-app"
              onClick={onLock}
              aria-label="Verrouiller"
              className="h-9 w-9 rounded-xl border flex items-center justify-center transition-transform active:scale-95"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              <Lock size={15} />
            </button>
          )}

          <button
            type="button"
            data-testid="manage-accounts"
            onClick={onOpenAccounts}
            aria-label="Gérer les comptes"
            className="h-9 w-9 rounded-xl border flex items-center justify-center transition-transform active:scale-95"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            <Settings2 size={15} />
          </button>
        </div>
      </div>

      {/* Multi-account pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {accounts.map((acc) => {
          const isActive = acc.id === activeAccount.id;
          return (
            <button
              key={acc.id}
              type="button"
              data-testid={`account-pill-${acc.id}`}
              onClick={() => onSelectAccount(acc.id)}
              className="shrink-0 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all active:scale-95"
              style={{
                background: isActive
                  ? theme === 'light'
                    ? '#0b0c0e'
                    : 'rgba(var(--accent-rgb), 0.16)'
                  : 'var(--surface)',
                borderColor: isActive
                  ? theme === 'light'
                    ? '#0b0c0e'
                    : 'var(--accent-border)'
                  : 'var(--border)',
                color: isActive
                  ? theme === 'light'
                    ? '#ffffff'
                    : 'var(--text)'
                  : 'var(--text-muted)',
              }}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ background: acc.accent }}
              />
              {acc.name}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenAccounts}
          aria-label="Ajouter un compte"
          className="shrink-0 h-7 w-7 rounded-full border flex items-center justify-center transition-transform active:scale-95"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--border)',
            color: 'var(--text-muted)',
          }}
        >
          <Plus size={14} />
        </button>
      </div>
    </header>
  );
}
