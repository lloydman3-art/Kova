export type ThemeMode = 'dark' | 'light';
export type NeonIntensity = 'high' | 'medium' | 'low';
export type TabId = 'dispo' | 'budget' | 'epargne' | 'stats';
export type SyncStatus = 'local' | 'synced' | 'syncing' | 'offline';

export type CategoryId =
  | 'Courses / Jour'
  | 'Resto / Bouffe'
  | 'Sorties'
  | 'Essence / Transport'
  | 'Achats'
  | 'Autre';

export interface Transaction {
  id: string;
  type: 'expense' | 'income';
  amount: number;
  roundup: number;
  category: CategoryId | 'Entrée';
  label: string;
  date: string; // YYYY-MM-DD
  tags: string[];
  eventId?: string | null;
}

export interface FixedCharge {
  id: string;
  name: string;
  amount: number;
  paid: boolean;
}

export interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  current: number;
}

export interface WaitlistItem {
  id: string;
  name: string;
  price: number;
  unlockAt: number; // timestamp ms
  durationHours?: number;
}

export interface BudgetEvent {
  id: string;
  name: string;
  cap: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  accent: string;
}

export interface CycleArchive {
  id: string;
  cycleKey: string; // YYYY-MM
  label: string; // ex: "Novembre 2026"
  startDate: string;
  endDate: string;
  monthlyIncome: number;
  totalExpenses: number;
  totalIncome: number;
  fixedTotal: number;
  totalSaved: number;
  topCategory: CategoryId | null;
  topCategoryAmount: number;
  leakTotal: number;
  bestStreak: number;
  disciplineScore: number; // 0..100
  categoryTotals: Record<CategoryId, number>;
  transactions: Transaction[];
  closedAt: string;
}

export interface KovaAccount {
  id: string;
  name: string;
  accent: string;
  resetDay: number; // 1..28
  monthlyIncome: number;
  calibrationOffset: number;
  safetyFloor: number;
  manualDailyCap: number;
  survivalThreshold: number;
  isDemo?: boolean;
  fixedCharges: FixedCharge[];
  transactions: Transaction[];
  categoryLimits: Record<CategoryId, number>;
  reserveAmount: number;
  pendingLivretTransfer: number;
  payFirstAmount: number;
  payFirstActive: boolean;
  roundUp: 0 | 1 | 2;
  lastSecuredDate: string | null;
  goals: SavingsGoal[];
  waitlist: WaitlistItem[];
  savedFromImpulses: number;
  events: BudgetEvent[];
  archives: CycleArchive[];
  lastCycleKey: string;
}

export interface KovaState {
  version: 2;
  activeTab: TabId;
  activeAccountId: string;
  theme: ThemeMode;
  neonIntensity: NeonIntensity;
  privacy: boolean;
  taptic: boolean;
  accounts: KovaAccount[];
  updatedAt: string;
}

export interface AuthProfile {
  mode: 'local' | 'supabase';
  username: string;
  passwordHash?: string;
  pinHash: string | null;
  pinEnabled: boolean;
  lastUnlockedAt: number;
}
