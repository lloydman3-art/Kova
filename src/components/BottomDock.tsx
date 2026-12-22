import { motion } from 'framer-motion';
import { Wallet, SlidersHorizontal, PiggyBank, BarChart3 } from 'lucide-react';
import type { TabId, ThemeMode } from '../types/kova';

interface BottomDockProps {
  activeTab: TabId;
  theme: ThemeMode;
  onSelect: (tab: TabId) => void;
}

const TABS: { id: TabId; label: string; Icon: typeof Wallet }[] = [
  { id: 'dispo', label: 'Dispo', Icon: Wallet },
  { id: 'budget', label: 'Budget', Icon: SlidersHorizontal },
  { id: 'epargne', label: 'Épargne', Icon: PiggyBank },
  { id: 'stats', label: 'Stats', Icon: BarChart3 },
];

export function BottomDock({ activeTab, theme, onSelect }: BottomDockProps) {
  return (
    <nav className="kova-dock" aria-label="Navigation principale">
      <div className="relative grid grid-cols-4 gap-1">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              data-testid={`tab-${id}`}
              onClick={() => onSelect(id)}
              className="relative flex flex-col items-center justify-center gap-1 py-2.5 rounded-full text-[10px] font-semibold transition-colors z-10"
              style={{
                color: isActive
                  ? theme === 'light'
                    ? '#ffffff'
                    : 'var(--accent-ink)'
                  : 'var(--text-muted)',
              }}
            >
              {isActive && (
                <motion.div
                  layoutId="kovaDockPill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-full -z-10"
                  style={{
                    background: theme === 'light' ? '#0b0c0e' : 'var(--accent)',
                  }}
                />
              )}
              <Icon size={17} strokeWidth={isActive ? 2.4 : 1.9} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
