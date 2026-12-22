import {
  LEGACY_ACCENT_MAP,
  STORAGE_KEY_LEGACY_V1,
  STORAGE_KEY_V2,
} from './constants';
import {
  cycleKeyFromDate,
  dateKey,
  emptyCategoryTotals,
  formatCycleLabel,
  uid,
} from './budgetEngine';
import type {
  BudgetEvent,
  CategoryId,
  CycleArchive,
  FixedCharge,
  KovaAccount,
  KovaState,
  NeonIntensity,
  SavingsGoal,
  ThemeMode,
  Transaction,
  WaitlistItem,
} from '../types/kova';

export function normalizeCategory(raw: unknown): CategoryId {
  const s = String(raw || '').toLowerCase();
  if (s.includes('course')) return 'Courses / Jour';
  if (s.includes('resto') || s.includes('bouffe') || s.includes('repas') || s.includes('food')) {
    return 'Resto / Bouffe';
  }
  if (s.includes('sortie') || s.includes('couple') || s.includes('bar')) return 'Sorties';
  if (
    s.includes('transp') ||
    s.includes('essence') ||
    s.includes('bus') ||
    s.includes('carburant')
  ) {
    return 'Essence / Transport';
  }
  if (s.includes('achat') || s.includes('shop')) return 'Achats';
  return 'Autre';
}

export function normalizeAccent(raw: unknown): string {
  if (!raw) return '#C6FF3D';
  const s = String(raw).trim().toLowerCase();
  if (LEGACY_ACCENT_MAP[s]) return LEGACY_ACCENT_MAP[s];
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toUpperCase();
  return '#C6FF3D';
}

function normalizeDateStr(v: unknown): string {
  if (!v) return dateKey(0);
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  return dateKey(0);
}

export function normalizeAccount(raw: Record<string, unknown> | Partial<KovaAccount>): KovaAccount {
  const d = (raw || {}) as Record<string, unknown>;
  const pickNum = (...keys: string[]): number => {
    for (const k of keys) {
      if (d[k] !== undefined && d[k] !== null && d[k] !== '') {
        const n = Number(d[k]);
        if (Number.isFinite(n)) return n;
      }
    }
    return 0;
  };

  const rawFixed = (d.fixedCharges || d.fixed || d.charges || d.fixes) as unknown[];
  const fixedCharges: FixedCharge[] = Array.isArray(rawFixed)
    ? rawFixed.map((item) => {
        const f = item as Record<string, unknown>;
        return {
          id: String(f.id || uid()),
          name: String(f.name || f.label || 'Charge fixe').slice(0, 36),
          amount: Math.max(
            0,
            Number(
              f.amount != null
                ? f.amount
                : f.amountCents != null
                  ? Number(f.amountCents) / 100
                  : 0
            ) || 0
          ),
          paid: Boolean(f.paid || f.status === 'done'),
        };
      })
    : [];

  const rawTx = (d.transactions || d.tx || d.movements || d.history) as unknown[];
  const transactions: Transaction[] = Array.isArray(rawTx)
    ? rawTx
        .map((item): Transaction => {
          const t = item as Record<string, unknown>;
          const isInc = t.type === 'income' || t.type === 'in';
          const tagsRaw = Array.isArray(t.tags)
            ? t.tags.map((x) => {
                const s = String(x).trim().toLowerCase();
                return s.startsWith('#') ? s : `#${s}`;
              })
            : [];
          return {
            id: String(t.id || uid()),
            type: isInc ? 'income' : 'expense',
            amount: Math.max(
              0,
              Number(
                t.amount != null
                  ? t.amount
                  : t.amountCents != null
                    ? Number(t.amountCents) / 100
                    : 0
              ) || 0
            ),
            roundup: Math.max(0, Number(t.roundup || 0) || 0),
            category: isInc ? 'Entrée' : normalizeCategory(t.category || t.cat),
            label: String(t.label || t.note || '').slice(0, 48),
            date: normalizeDateStr(t.date || t.createdAt),
            tags: Array.from(new Set(tagsRaw.filter((x) => x.length > 1))),
            eventId: typeof t.eventId === 'string' ? t.eventId : null,
          };
        })
        .filter((t) => t.amount > 0)
    : [];

  const rawLimits = (d.categoryLimits || d.categoryCaps || d.limits || {}) as Record<string, unknown>;
  const categoryLimits = emptyCategoryTotals();
  Object.keys(rawLimits).forEach((k) => {
    const nk = normalizeCategory(k);
    const v = Number(rawLimits[k]);
    if (Number.isFinite(v) && v > 0) categoryLimits[nk] = v;
  });

  const rawGoals = (d.goals || d.cagnottes) as unknown[];
  const goals: SavingsGoal[] = Array.isArray(rawGoals)
    ? rawGoals.map((item) => {
        const g = item as Record<string, unknown>;
        return {
          id: String(g.id || uid()),
          name: String(g.name || g.label || 'Objectif').slice(0, 32),
          target: Math.max(1, Number(g.target || g.goal || 100) || 100),
          current: Math.max(0, Number(g.current || g.saved || 0) || 0),
        };
      })
    : [];

  const rawWait = (d.waitlist || d.wishlist || d.pendingPurchases) as unknown[];
  const waitlist: WaitlistItem[] = Array.isArray(rawWait)
    ? rawWait
        .map((item) => {
          const w = item as Record<string, unknown>;
          return {
            id: String(w.id || uid()),
            name: String(w.name || w.label || 'Envie').slice(0, 36),
            price: Math.max(0, Number(w.price || w.amount || 0) || 0),
            unlockAt: Number(w.unlockAt || Date.now() + 48 * 3600000),
            durationHours: Number(w.durationHours || 48),
          };
        })
        .filter((w) => w.price > 0)
    : [];

  const rawEvents = d.events as unknown[];
  const events: BudgetEvent[] = Array.isArray(rawEvents)
    ? rawEvents
        .map((item) => {
          const e = item as Record<string, unknown>;
          return {
            id: String(e.id || uid()),
            name: String(e.name || 'Événement').slice(0, 36),
            cap: Math.max(1, Number(e.cap || 50) || 50),
            startDate: normalizeDateStr(e.startDate),
            endDate: normalizeDateStr(e.endDate),
            accent: normalizeAccent(e.accent || '#00F0FF'),
          };
        })
        .filter((e) => e.cap > 0)
    : [];

  const rawArchives = d.archives as unknown[];
  const archives: CycleArchive[] = Array.isArray(rawArchives)
    ? rawArchives.map((item) => item as CycleArchive)
    : [];

  const legacyReserve =
    pickNum('reserveAmount', 'reserve', 'savings', 'savedReserve') +
    (d.reserveAmount === undefined ? pickNum('roundupSaved') + pickNum('securedDailyTotal') : 0);

  const payFirstAmount = Math.max(
    0,
    pickNum('payFirstAmount', 'payFirst', 'payYourselfFirst', 'autoSaveMonthly')
  );
  const payFirstActive =
    d.payFirstActive !== undefined
      ? Boolean(d.payFirstActive)
      : d.autoSaveActive !== undefined
        ? Boolean(d.autoSaveActive)
        : payFirstAmount > 0;

  const rawRound = d.roundUp != null ? d.roundUp : d.roundupStep != null ? d.roundupStep : d.arrondi;
  const roundUp: 0 | 1 | 2 = [0, 1, 2].includes(Number(rawRound))
    ? (Number(rawRound) as 0 | 1 | 2)
    : 0;

  const monthlyIncome =
    pickNum('monthlyIncome', 'bankBalance', 'balance', 'baseBalance', 'income', 'budget', 'bourse') ||
    (d.stipendCents ? Number(d.stipendCents) / 100 : 0);

  return {
    id: String(d.id || uid()),
    name: String(d.name || d.title || 'Compte').slice(0, 24),
    accent: normalizeAccent(d.accent || d.color || d.theme),
    resetDay: Math.min(
      28,
      Math.max(1, parseInt(String(d.resetDay || d.cycleDay || d.stipendDay || d.day || 1), 10) || 1)
    ),
    monthlyIncome,
    calibrationOffset: pickNum('calibrationOffset', 'recalibrationDelta', 'offset', 'adjustment'),
    safetyFloor: Math.max(0, pickNum('safetyFloor', 'floorAmount', 'floor', 'plancher', 'minBalance')),
    manualDailyCap: Math.max(0, pickNum('manualDailyCap', 'dailyCap')),
    survivalThreshold: Math.max(0, pickNum('survivalThreshold', 'strictThreshold') || 6),
    isDemo: Boolean(d.isDemo),
    fixedCharges,
    transactions,
    categoryLimits,
    reserveAmount: Math.max(0, Math.round(legacyReserve * 100) / 100),
    pendingLivretTransfer: Math.max(
      0,
      pickNum('pendingLivretTransfer', 'toTransfer') || Math.round(legacyReserve * 100) / 100
    ),
    payFirstAmount,
    payFirstActive,
    roundUp,
    lastSecuredDate: typeof d.lastSecuredDate === 'string' ? d.lastSecuredDate : null,
    goals,
    waitlist,
    savedFromImpulses: Math.max(0, pickNum('savedFromImpulses', 'savedImpulseTotal', 'moneySaved')),
    events,
    archives,
    lastCycleKey: typeof d.lastCycleKey === 'string' ? d.lastCycleKey : cycleKeyFromDate(),
  };
}

export function parseUniversalJSON(text: string): { multiple: boolean; accounts: KovaAccount[] } {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object') throw new Error('JSON invalide');

  if (Array.isArray(parsed)) {
    if (!parsed.length) throw new Error('Liste de comptes vide');
    return {
      multiple: parsed.length > 1,
      accounts: parsed.map((a) => normalizeAccount(a as Record<string, unknown>)),
    };
  }

  const obj = parsed as Record<string, unknown>;
  if (Array.isArray(obj.accounts) && obj.accounts.length > 0) {
    return {
      multiple: obj.accounts.length > 1,
      accounts: obj.accounts.map((a) => normalizeAccount(a as Record<string, unknown>)),
    };
  }

  const candidate = (obj.kovaAccount || obj.account || obj.data || obj.payload || obj) as Record<
    string,
    unknown
  >;
  if (!candidate || typeof candidate !== 'object') throw new Error('Aucun compte détecté');

  const keys = Object.keys(candidate);
  const known = [
    'monthlyIncome',
    'bankBalance',
    'balance',
    'baseBalance',
    'income',
    'budget',
    'bourse',
    'transactions',
    'tx',
    'history',
    'fixedCharges',
    'fixes',
    'safetyFloor',
    'floorAmount',
    'name',
  ];
  if (!keys.some((k) => known.includes(k))) throw new Error('Schéma JSON non reconnu');
  return { multiple: false, accounts: [normalizeAccount(candidate)] };
}

export function mergeAccountsSmart(current: KovaAccount, incoming: KovaAccount): KovaAccount {
  const merged = normalizeAccount(current);
  merged.isDemo = false;

  const txIds = new Set(merged.transactions.map((t) => t.id));
  const txSigs = new Set(
    merged.transactions.map((t) => `${t.date}|${t.amount}|${t.type}|${t.label}`)
  );
  for (const t of incoming.transactions) {
    const sig = `${t.date}|${t.amount}|${t.type}|${t.label}`;
    if (!txIds.has(t.id) && !txSigs.has(sig)) {
      merged.transactions.push(t);
      txIds.add(t.id);
      txSigs.add(sig);
    }
  }

  const fxIds = new Set(merged.fixedCharges.map((f) => f.id));
  const fxSigs = new Set(merged.fixedCharges.map((f) => `${f.name.toLowerCase()}|${f.amount}`));
  for (const f of incoming.fixedCharges) {
    const sig = `${f.name.toLowerCase()}|${f.amount}`;
    if (!fxIds.has(f.id) && !fxSigs.has(sig)) {
      merged.fixedCharges.push(f);
      fxIds.add(f.id);
      fxSigs.add(sig);
    }
  }

  const gIds = new Set(merged.goals.map((g) => g.id));
  const gNames = new Set(merged.goals.map((g) => g.name.toLowerCase()));
  for (const g of incoming.goals) {
    if (!gIds.has(g.id) && !gNames.has(g.name.toLowerCase())) {
      merged.goals.push(g);
    }
  }

  const wIds = new Set(merged.waitlist.map((w) => w.id));
  for (const w of incoming.waitlist) {
    if (!wIds.has(w.id)) merged.waitlist.push(w);
  }

  const evIds = new Set(merged.events.map((e) => e.id));
  for (const e of incoming.events) {
    if (!evIds.has(e.id)) merged.events.push(e);
  }

  const arKeys = new Set(merged.archives.map((a) => a.cycleKey));
  for (const a of incoming.archives) {
    if (!arKeys.has(a.cycleKey)) merged.archives.push(a);
  }

  (Object.keys(incoming.categoryLimits) as CategoryId[]).forEach((k) => {
    if (incoming.categoryLimits[k] > 0) merged.categoryLimits[k] = incoming.categoryLimits[k];
  });

  if (incoming.monthlyIncome > 0) merged.monthlyIncome = incoming.monthlyIncome;
  if (incoming.safetyFloor > 0) merged.safetyFloor = incoming.safetyFloor;
  if (incoming.manualDailyCap > 0) merged.manualDailyCap = incoming.manualDailyCap;
  merged.resetDay = incoming.resetDay || merged.resetDay;
  merged.reserveAmount = Math.max(merged.reserveAmount, incoming.reserveAmount);
  merged.pendingLivretTransfer = Math.max(
    merged.pendingLivretTransfer,
    incoming.pendingLivretTransfer
  );
  merged.savedFromImpulses = Math.max(merged.savedFromImpulses, incoming.savedFromImpulses);
  return merged;
}

export function exportAccountJSON(acc: KovaAccount): string {
  const payload = {
    schema: 'kova-v2-account',
    exportedAt: new Date().toISOString(),
    kovaAccount: acc,
  };
  return JSON.stringify(payload, null, 2);
}

function makeSampleArchive(
  accountId: string,
  monthsAgo: number,
  income: number,
  expenses: number,
  fixed: number,
  saved: number,
  topCat: CategoryId,
  topAmt: number,
  leakTotal: number,
  bestStreak: number,
  score: number
): CycleArchive {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  const ck = cycleKeyFromDate(d);
  const catTotals = emptyCategoryTotals();
  catTotals[topCat] = topAmt;
  catTotals['Resto / Bouffe'] = Math.max(catTotals['Resto / Bouffe'], Math.round(leakTotal * 0.6));
  catTotals.Sorties = Math.max(catTotals.Sorties, Math.round(leakTotal * 0.4));
  return {
    id: `arch_${accountId}_${ck}`,
    cycleKey: ck,
    label: formatCycleLabel(ck),
    startDate: `${ck}-01`,
    endDate: `${ck}-28`,
    monthlyIncome: income,
    totalExpenses: expenses,
    totalIncome: 0,
    fixedTotal: fixed,
    totalSaved: saved,
    topCategory: topCat,
    topCategoryAmount: topAmt,
    leakTotal,
    bestStreak,
    disciplineScore: score,
    categoryTotals: catTotals,
    transactions: [
      {
        id: `tx_arch_${monthsAgo}_1`,
        type: 'expense',
        amount: topAmt,
        roundup: 0,
        category: topCat,
        label: `Cumul ${topCat}`,
        date: `${ck}-14`,
        tags: ['#archive'],
        eventId: null,
      },
    ],
    closedAt: new Date().toISOString(),
  };
}

export function createDefaultState(): KovaState {
  const weekendEvId = 'ev_weekend_plage';
  const bourse = normalizeAccount({
    id: 'acc_bourse',
    name: 'Bourse',
    accent: '#C6FF3D',
    resetDay: 8,
    monthlyIncome: 560,
    safetyFloor: 0,
    payFirstAmount: 40,
    payFirstActive: true,
    roundUp: 1,
    survivalThreshold: 6,
    isDemo: true,
    fixedCharges: [
      { id: 'fx_mobile', name: 'Forfait mobile', amount: 12, paid: false },
      { id: 'fx_spotify', name: 'Spotify Étudiant', amount: 6, paid: false },
      { id: 'fx_icloud', name: 'iCloud+ 200 Go', amount: 2.99, paid: true },
    ],
    categoryLimits: {
      'Courses / Jour': 130,
      'Resto / Bouffe': 65,
      Sorties: 80,
      'Essence / Transport': 50,
      Achats: 60,
      Autre: 0,
    },
    goals: [
      { id: 'g_imprevus', name: 'Fonds imprévus', target: 200, current: 65 },
      { id: 'g_vacances', name: 'Trip vacances', target: 350, current: 40 },
    ],
    waitlist: [
      {
        id: 'w_casque',
        name: 'Écouteurs sans fil',
        price: 49,
        unlockAt: Date.now() + 26 * 3600000,
        durationHours: 48,
      },
    ],
    savedFromImpulses: 32,
    reserveAmount: 24,
    pendingLivretTransfer: 24,
    events: [
      {
        id: weekendEvId,
        name: 'Week-end plage',
        cap: 90,
        startDate: dateKey(2),
        endDate: dateKey(4),
        accent: '#00F0FF',
      },
    ],
    transactions: [
      {
        id: 'tx_1',
        type: 'expense',
        amount: 12.6,
        roundup: 0.4,
        category: 'Courses / Jour',
        label: 'Courses du soir',
        date: dateKey(-1),
        tags: ['#cours', '#promo'],
      },
      {
        id: 'tx_2',
        type: 'expense',
        amount: 24.5,
        roundup: 0.5,
        category: 'Sorties',
        label: 'Soirée rooftop',
        date: dateKey(-2),
        tags: ['#soirée'],
      },
      {
        id: 'tx_3',
        type: 'expense',
        amount: 6.4,
        roundup: 0.6,
        category: 'Resto / Bouffe',
        label: 'Sandwich & café',
        date: dateKey(-3),
        tags: ['#café'],
      },
      {
        id: 'tx_4',
        type: 'expense',
        amount: 19.0,
        roundup: 0,
        category: 'Essence / Transport',
        label: 'Plein week-end plage',
        date: dateKey(-1),
        tags: ['#weekend'],
        eventId: weekendEvId,
      },
    ],
    archives: [
      makeSampleArchive('acc_bourse', 1, 560, 392, 21, 96, 'Courses / Jour', 124, 118, 4, 82),
      makeSampleArchive('acc_bourse', 2, 560, 448, 21, 58, 'Resto / Bouffe', 142, 174, 2, 66),
    ],
  });

  const perso = normalizeAccount({
    id: 'acc_perso',
    name: 'Perso',
    accent: '#00F0FF',
    resetDay: 1,
    monthlyIncome: 1000,
    safetyFloor: 500,
    survivalThreshold: 12,
    payFirstAmount: 50,
    payFirstActive: false,
    roundUp: 0,
    isDemo: true,
    fixedCharges: [{ id: 'fx_assu', name: 'Assurance', amount: 29, paid: false }],
    transactions: [
      {
        id: 'tx_p1',
        type: 'expense',
        amount: 18,
        roundup: 0,
        category: 'Achats',
        label: 'Livre & fournitures',
        date: dateKey(-1),
        tags: ['#cours'],
      },
    ],
    archives: [
      makeSampleArchive('acc_perso', 1, 1000, 340, 29, 130, 'Achats', 112, 85, 5, 88),
    ],
  });

  return {
    version: 2,
    activeTab: 'dispo',
    activeAccountId: bourse.id,
    theme: 'dark',
    neonIntensity: 'high',
    privacy: false,
    taptic: true,
    accounts: [bourse, perso],
    updatedAt: new Date().toISOString(),
  };
}

export function loadLocalState(): KovaState {
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<KovaState>;
      if (parsed && Array.isArray(parsed.accounts) && parsed.accounts.length > 0) {
        const accounts = parsed.accounts.map((a) => normalizeAccount(a));
        const activeAccountId = accounts.some((a) => a.id === parsed.activeAccountId)
          ? (parsed.activeAccountId as string)
          : accounts[0].id;
        return {
          version: 2,
          activeTab: parsed.activeTab || 'dispo',
          activeAccountId,
          theme: (parsed.theme as ThemeMode) === 'light' ? 'light' : 'dark',
          neonIntensity: (['high', 'medium', 'low'].includes(String(parsed.neonIntensity))
            ? parsed.neonIntensity
            : 'high') as NeonIntensity,
          privacy: Boolean(parsed.privacy),
          taptic: parsed.taptic !== false,
          accounts,
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    }

    // Transparent auto-migration from KOVA v1 localStorage
    const rawV1 = window.localStorage.getItem(STORAGE_KEY_LEGACY_V1);
    if (rawV1) {
      const migrated = parseUniversalJSON(rawV1);
      if (migrated.accounts.length > 0) {
        const state: KovaState = {
          version: 2,
          activeTab: 'dispo',
          activeAccountId: migrated.accounts[0].id,
          theme: 'dark',
          neonIntensity: 'high',
          privacy: false,
          taptic: true,
          accounts: migrated.accounts,
          updatedAt: new Date().toISOString(),
        };
        saveLocalState(state);
        return state;
      }
    }
  } catch {
    // Fallback to default state
  }

  return createDefaultState();
}

export function saveLocalState(state: KovaState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}
