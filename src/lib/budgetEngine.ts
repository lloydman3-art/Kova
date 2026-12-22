import { CATEGORIES, FRENCH_MONTHS, LEAK_CATEGORIES } from './constants';
import type {
  BudgetEvent,
  CategoryId,
  CycleArchive,
  KovaAccount,
  Transaction,
} from '../types/kova';

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function dateKey(offsetDays = 0): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  if (offsetDays) d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function cycleKeyFromDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatCycleLabel(cycleKey: string): string {
  const [y, m] = cycleKey.split('-').map(Number);
  if (!y || !m) return cycleKey;
  return `${FRENCH_MONTHS[m - 1] ?? 'Mois'} ${y}`;
}

export function formatDateShort(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [, m, day] = parts;
  const monthShort = (FRENCH_MONTHS[m - 1] ?? '').slice(0, 4).toLowerCase();
  return `${day} ${monthShort}.`;
}

export function fmtEuro(value: number, signed = false): string {
  const n = Number(value) || 0;
  const abs = Math.abs(n).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (n < -0.004) return `− ${abs} €`;
  if (signed && n > 0.004) return `+ ${abs} €`;
  return `${abs} €`;
}

export function fmtShort(value: number, signed = false): string {
  const n = Number(value) || 0;
  const isInt = Math.abs(n - Math.round(n)) < 0.005;
  const abs = Math.abs(n).toLocaleString('fr-FR', {
    minimumFractionDigits: isInt ? 0 : 2,
    maximumFractionDigits: 2,
  });
  if (n < -0.004) return `− ${abs} €`;
  if (signed && n > 0.004) return `+ ${abs} €`;
  return `${abs} €`;
}

export function getCycleBounds(resetDay: number): {
  start: Date;
  end: Date;
  startKey: string;
  endKey: string;
  totalDays: number;
  elapsedDays: number;
  daysLeft: number;
  cycleKey: string;
} {
  const day = Math.min(28, Math.max(1, Math.floor(resetDay) || 1));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let start: Date;
  let end: Date;
  if (today.getDate() >= day) {
    start = new Date(today.getFullYear(), today.getMonth(), day);
    end = new Date(today.getFullYear(), today.getMonth() + 1, day);
  } else {
    start = new Date(today.getFullYear(), today.getMonth() - 1, day);
    end = new Date(today.getFullYear(), today.getMonth(), day);
  }

  const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000));
  const elapsedDays = Math.max(1, Math.round((today.getTime() - start.getTime()) / 86400000) + 1);
  const daysLeft = Math.max(1, Math.round((end.getTime() - today.getTime()) / 86400000));
  const fmt = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

  return {
    start,
    end,
    startKey: fmt(start),
    endKey: fmt(end),
    totalDays,
    elapsedDays,
    daysLeft,
    cycleKey: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`,
  };
}

export interface StreakDay {
  date: string;
  label: string;
  spent: number;
  isZero: boolean;
}

export interface BurnPoint {
  dayIndex: number;
  date: string;
  actual: number;
  ideal: number;
}

export interface AccountMetrics {
  daysLeft: number;
  totalDays: number;
  elapsedDays: number;
  cycleStartKey: string;
  cycleEndKey: string;
  cycleKey: string;
  sumIn: number;
  sumOutAll: number;
  sumOutRegular: number;
  sumOutEvents: number;
  paidFixed: number;
  upcomingFixed: number;
  totalFixed: number;
  realBankBalance: number;
  lockedSavings: number;
  availableAboveFloor: number;
  rawDaily: number;
  dailyBudget: number;
  spentToday: number;
  remainingToday: number;
  isSurvival: boolean;
  catTotals: Record<CategoryId, number>;
  leakTotal: number;
  noSpendStreak: number;
  bestStreak: number;
  streakDays: StreakDay[];
  avg7Days: number;
  burnRate: BurnPoint[];
  eventSpentMap: Record<string, number>;
  topCategory: CategoryId | null;
  topCategoryAmount: number;
  disciplineScore: number;
}

export function emptyCategoryTotals(): Record<CategoryId, number> {
  return {
    'Courses / Jour': 0,
    'Resto / Bouffe': 0,
    Sorties: 0,
    'Essence / Transport': 0,
    Achats: 0,
    Autre: 0,
  };
}

export function computeMetrics(acc: KovaAccount): AccountMetrics {
  const bounds = getCycleBounds(acc.resetDay);
  const today = dateKey(0);

  const catTotals = emptyCategoryTotals();
  const dailySpendRegular: Record<string, number> = {};
  const eventSpentMap: Record<string, number> = {};

  let sumIn = 0;
  let sumOutAll = 0;
  let sumOutRegular = 0;
  let sumOutEvents = 0;
  let spentToday = 0;

  for (const tx of acc.transactions) {
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      sumIn += amt;
      continue;
    }

    sumOutAll += amt;
    if (tx.eventId) {
      sumOutEvents += amt;
      eventSpentMap[tx.eventId] = (eventSpentMap[tx.eventId] || 0) + amt;
      continue;
    }

    sumOutRegular += amt;
    dailySpendRegular[tx.date] = (dailySpendRegular[tx.date] || 0) + amt;
    if (tx.date === today) spentToday += amt;

    const cat = tx.category === 'Entrée' ? 'Autre' : tx.category;
    catTotals[cat] = (catTotals[cat] || 0) + amt;
  }

  const paidFixed = acc.fixedCharges.filter((f) => f.paid).reduce((s, f) => s + f.amount, 0);
  const upcomingFixed = acc.fixedCharges.filter((f) => !f.paid).reduce((s, f) => s + f.amount, 0);
  const totalFixed = paidFixed + upcomingFixed;

  // Event expenses ARE deducted from real bank balance
  const realBankBalance =
    acc.monthlyIncome + sumIn - sumOutAll - paidFixed + (acc.calibrationOffset || 0);
  const lockedSavings =
    acc.reserveAmount + (acc.payFirstActive ? acc.payFirstAmount : 0);
  const availableAboveFloor =
    realBankBalance - upcomingFixed - lockedSavings - acc.safetyFloor;

  const rawDaily = availableAboveFloor / bounds.daysLeft;
  const dailyBudget =
    acc.manualDailyCap > 0 ? Math.min(rawDaily, acc.manualDailyCap) : rawDaily;
  const remainingToday = dailyBudget - spentToday;
  const isSurvival = dailyBudget < acc.survivalThreshold;

  // 14-day No-Spend Streak (regular spending only)
  const dayNames = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  const streakDays: StreakDay[] = [];
  for (let i = 13; i >= 0; i--) {
    const dk = dateKey(-i);
    const spent = dailySpendRegular[dk] || 0;
    const dt = new Date(`${dk}T12:00:00`);
    streakDays.push({
      date: dk,
      label: dayNames[dt.getDay()] ?? '',
      spent,
      isZero: spent < 0.01,
    });
  }

  let noSpendStreak = 0;
  for (let i = streakDays.length - 1; i >= 0; i--) {
    if (streakDays[i].isZero) noSpendStreak++;
    else break;
  }

  let bestStreak = 0;
  let running = 0;
  for (const d of streakDays) {
    if (d.isZero) {
      running++;
      bestStreak = Math.max(bestStreak, running);
    } else {
      running = 0;
    }
  }

  // Last 7 days average speed (excluding events)
  let last7Sum = 0;
  for (let i = 0; i < 7; i++) {
    last7Sum += dailySpendRegular[dateKey(-i)] || 0;
  }
  const avg7Days = last7Sum / 7;

  // Burn-rate series (up to 14 points across cycle)
  const totalBudgetForBurn = Math.max(
    1,
    availableAboveFloor + sumOutRegular
  );
  const burnRate: BurnPoint[] = [];
  const stepDays = Math.max(1, Math.min(bounds.elapsedDays, 14));
  let cum = 0;
  for (let i = stepDays - 1; i >= 0; i--) {
    const dk = dateKey(-i);
    cum += dailySpendRegular[dk] || 0;
    const dayIndex = stepDays - i;
    const ideal = (totalBudgetForBurn / bounds.totalDays) * Math.min(bounds.totalDays, bounds.elapsedDays - i);
    burnRate.push({
      dayIndex,
      date: dk,
      actual: Math.round(cum * 100) / 100,
      ideal: Math.max(0, Math.round(ideal * 100) / 100),
    });
  }

  const leakTotal = LEAK_CATEGORIES.reduce((s, c) => s + (catTotals[c] || 0), 0);

  let topCategory: CategoryId | null = null;
  let topCategoryAmount = 0;
  for (const c of CATEGORIES) {
    const val = catTotals[c.id] || 0;
    if (val > topCategoryAmount) {
      topCategoryAmount = val;
      topCategory = c.id;
    }
  }

  // Discipline score (0..100)
  let score = 70;
  if (availableAboveFloor >= 0) score += 12;
  else score -= 25;
  score += Math.min(10, bestStreak * 2);
  const leakShare = sumOutRegular > 0 ? leakTotal / sumOutRegular : 0;
  score -= Math.round(leakShare * 22);
  if (acc.payFirstActive && acc.payFirstAmount > 0) score += 6;
  if (acc.savedFromImpulses > 0) score += 4;
  const disciplineScore = Math.max(12, Math.min(100, Math.round(score)));

  return {
    daysLeft: bounds.daysLeft,
    totalDays: bounds.totalDays,
    elapsedDays: bounds.elapsedDays,
    cycleStartKey: bounds.startKey,
    cycleEndKey: bounds.endKey,
    cycleKey: bounds.cycleKey,
    sumIn,
    sumOutAll,
    sumOutRegular,
    sumOutEvents,
    paidFixed,
    upcomingFixed,
    totalFixed,
    realBankBalance,
    lockedSavings,
    availableAboveFloor,
    rawDaily,
    dailyBudget,
    spentToday,
    remainingToday,
    isSurvival,
    catTotals,
    leakTotal,
    noSpendStreak,
    bestStreak,
    streakDays,
    avg7Days,
    burnRate,
    eventSpentMap,
    topCategory,
    topCategoryAmount,
    disciplineScore,
  };
}

export interface WeatherForecast {
  status: 'bonus' | 'crash' | 'critical';
  projectedEndBalance: number;
  dailyPace7: number;
  crashDateLabel: string | null;
  daysUntilCrash: number | null;
  message: string;
}

export function computeWeather(acc: KovaAccount, metrics: AccountMetrics): WeatherForecast {
  const v7 = metrics.avg7Days;
  const available = metrics.availableAboveFloor;

  if (available <= 0) {
    return {
      status: 'critical',
      projectedEndBalance: available,
      dailyPace7: v7,
      crashDateLabel: formatDateShort(dateKey(0)),
      daysUntilCrash: 0,
      message: `Plancher atteint aujourd'hui (${formatDateShort(dateKey(0))}). Passe en mode survie.`,
    };
  }

  const projectedEnd = available - v7 * metrics.daysLeft;
  if (projectedEnd < -0.5 && v7 > 0.05) {
    const daysToFloor = Math.max(0, Math.floor(available / v7));
    const crashDate = dateKey(daysToFloor);
    const label = formatDateShort(crashDate);
    return {
      status: 'crash',
      projectedEndBalance: projectedEnd,
      dailyPace7: v7,
      crashDateLabel: label,
      daysUntilCrash: daysToFloor,
      message: `À ce rythme, tu touches ton plancher le ${label}`,
    };
  }

  return {
    status: 'bonus',
    projectedEndBalance: Math.max(0, projectedEnd),
    dailyPace7: v7,
    crashDateLabel: null,
    daysUntilCrash: null,
    message: `À ce rythme, tu finis le cycle avec +${fmtShort(Math.max(0, projectedEnd))} de bonus`,
  };
}

export interface FixedAuditItem {
  id: string;
  name: string;
  amount: number;
  paid: boolean;
  annualCost: number;
  incomePercent: number;
  excluded: boolean;
}

export interface FixedAuditSummary {
  items: FixedAuditItem[];
  totalMonthly: number;
  totalAnnual: number;
  incomePercent: number;
  excludedMonthly: number;
  deltaDaily: number;
  deltaAnnual: number;
}

export function computeFixedAudit(
  acc: KovaAccount,
  metrics: AccountMetrics,
  excludedIds: string[]
): FixedAuditSummary {
  const excludedSet = new Set(excludedIds);
  const incomeBase = Math.max(1, acc.monthlyIncome);

  const items: FixedAuditItem[] = acc.fixedCharges.map((f) => ({
    id: f.id,
    name: f.name,
    amount: f.amount,
    paid: f.paid,
    annualCost: f.amount * 12,
    incomePercent: Math.round((f.amount / incomeBase) * 1000) / 10,
    excluded: excludedSet.has(f.id),
  }));

  const totalMonthly = acc.fixedCharges.reduce((s, f) => s + f.amount, 0);
  const excludedMonthly = acc.fixedCharges
    .filter((f) => excludedSet.has(f.id))
    .reduce((s, f) => s + f.amount, 0);

  return {
    items,
    totalMonthly,
    totalAnnual: totalMonthly * 12,
    incomePercent: Math.round((totalMonthly / incomeBase) * 1000) / 10,
    excludedMonthly,
    deltaDaily: excludedMonthly / Math.max(1, metrics.daysLeft),
    deltaAnnual: excludedMonthly * 12,
  };
}

export function computeEventUsage(ev: BudgetEvent, metrics: AccountMetrics) {
  const spent = metrics.eventSpentMap[ev.id] || 0;
  const remaining = ev.cap - spent;
  const ratio = ev.cap > 0 ? Math.min(1.5, spent / ev.cap) : 0;
  return { spent, remaining, ratio, isOver: spent > ev.cap };
}

export function buildCycleArchive(acc: KovaAccount, metrics: AccountMetrics): CycleArchive {
  const totalSaved = Math.max(
    0,
    Math.round(
      (acc.reserveAmount + (acc.payFirstActive ? acc.payFirstAmount : 0) + Math.max(0, metrics.availableAboveFloor)) *
        100
    ) / 100
  );

  return {
    id: `arch_${acc.id}_${metrics.cycleKey}_${uid()}`,
    cycleKey: metrics.cycleKey,
    label: formatCycleLabel(metrics.cycleKey),
    startDate: metrics.cycleStartKey,
    endDate: metrics.cycleEndKey,
    monthlyIncome: acc.monthlyIncome,
    totalExpenses: Math.round(metrics.sumOutAll * 100) / 100,
    totalIncome: Math.round(metrics.sumIn * 100) / 100,
    fixedTotal: Math.round(metrics.totalFixed * 100) / 100,
    totalSaved,
    topCategory: metrics.topCategory,
    topCategoryAmount: Math.round(metrics.topCategoryAmount * 100) / 100,
    leakTotal: Math.round(metrics.leakTotal * 100) / 100,
    bestStreak: metrics.bestStreak,
    disciplineScore: metrics.disciplineScore,
    categoryTotals: { ...metrics.catTotals },
    transactions: acc.transactions.map((t) => ({ ...t })),
    closedAt: new Date().toISOString(),
  };
}

export interface WrappedData {
  label: string;
  totalSaved: number;
  previousSaved: number;
  savedDelta: number;
  topCategory: CategoryId | null;
  topCategoryAmount: number;
  leakTotal: number;
  biggestExpense: Transaction | null;
  bestStreak: number;
  disciplineScore: number;
  disciplineVerdict: string;
}

export function computeWrapped(acc: KovaAccount, metrics: AccountMetrics, targetArchive?: CycleArchive): WrappedData {
  const prev = acc.archives
    .filter((a) => !targetArchive || a.id !== targetArchive.id)
    .slice()
    .sort((a, b) => b.cycleKey.localeCompare(a.cycleKey))[0];

  const sourceTx = targetArchive ? targetArchive.transactions : acc.transactions;
  const biggestExpense = sourceTx
    .filter((t) => t.type === 'expense')
    .sort((a, b) => b.amount - a.amount)[0] ?? null;

  const totalSaved = targetArchive
    ? targetArchive.totalSaved
    : Math.max(0, Math.round((metrics.lockedSavings + Math.max(0, metrics.remainingToday > 0 ? metrics.remainingToday : 0)) * 100) / 100);
  const previousSaved = prev ? prev.totalSaved : Math.max(0, totalSaved * 0.72);
  const disciplineScore = targetArchive ? targetArchive.disciplineScore : metrics.disciplineScore;

  let verdict = 'Solide — tu gardes le cap.';
  if (disciplineScore >= 85) verdict = 'Maîtrise totale. Discipline d’élite.';
  else if (disciplineScore >= 70) verdict = 'Très propre — quelques petits écarts.';
  else if (disciplineScore >= 50) verdict = 'Zone tiède — surveille les fuites.';
  else verdict = 'Alerte budget — active le mode focus.';

  return {
    label: targetArchive ? targetArchive.label : formatCycleLabel(metrics.cycleKey),
    totalSaved,
    previousSaved,
    savedDelta: Math.round((totalSaved - previousSaved) * 100) / 100,
    topCategory: targetArchive ? targetArchive.topCategory : metrics.topCategory,
    topCategoryAmount: targetArchive ? targetArchive.topCategoryAmount : metrics.topCategoryAmount,
    leakTotal: targetArchive ? targetArchive.leakTotal : metrics.leakTotal,
    biggestExpense,
    bestStreak: targetArchive ? targetArchive.bestStreak : metrics.bestStreak,
    disciplineScore,
    disciplineVerdict: verdict,
  };
}

export function extractTags(raw: string): string[] {
  const parts = raw
    .split(/[\s,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .map((s) => (s.startsWith('#') ? s : `#${s}`))
    .map((s) => s.slice(0, 20));
  return Array.from(new Set(parts)).slice(0, 8);
}

export function roundUpAmount(amount: number, step: 0 | 1 | 2): number {
  if (!step || amount <= 0) return 0;
  const rem = amount % step;
  return rem > 0.001 ? Math.round((step - rem) * 100) / 100 : 0;
}
