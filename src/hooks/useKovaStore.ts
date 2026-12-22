import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildCycleArchive,
  computeMetrics,
  dateKey,
  roundUpAmount,
  uid,
} from '../lib/budgetEngine';
import {
  loadLocalState,
  mergeAccountsSmart,
  normalizeAccount,
  saveLocalState,
} from '../lib/jsonSync';
import {
  isSupabaseConfigured,
  pullCloudState,
  pushCloudState,
  getCloudSession,
} from '../lib/supabase';
import type {
  BudgetEvent,
  CategoryId,
  FixedCharge,
  KovaAccount,
  KovaState,
  NeonIntensity,
  SyncStatus,
  TabId,
  ThemeMode,
  Transaction,
} from '../types/kova';

export function useKovaStore(username: string, pinHash: string | null) {
  const [state, setState] = useState<KovaState>(() => loadLocalState());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured ? 'synced' : 'local'
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; undoFn: (() => void) | null } | null>(null);
  const toastTimer = useRef<number | null>(null);
  const syncTimer = useRef<number | null>(null);
  const cloudReadyRef = useRef<boolean>(!isSupabaseConfigured);
  const stateRef = useRef<KovaState>(state);
  const usernameRef = useRef<string>(username);
  const pinHashRef = useRef<string | null>(pinHash);

  stateRef.current = state;
  usernameRef.current = username;
  pinHashRef.current = pinHash;

  const activeAccount =
    state.accounts.find((a) => a.id === state.activeAccountId) ?? state.accounts[0];

  const showToast = useCallback((message: string, undoFn?: () => void) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ message, undoFn: undoFn ?? null });
    toastTimer.current = window.setTimeout(() => setToast(null), undoFn ? 4800 : 2800);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const retrySync = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setSyncStatus('local');
      setSyncError(null);
      return;
    }
    if (!navigator.onLine) {
      setSyncStatus('offline');
      setSyncError('Pas de connexion réseau');
      showToast('Hors-ligne — pas de connexion réseau');
      return;
    }
    setSyncError(null);
    setSyncStatus('syncing');
    try {
      const session = await getCloudSession();
      if (!session) {
        setSyncStatus('local');
        setSyncError(null);
        return;
      }
      const res = await pushCloudState(
        session.user.id,
        usernameRef.current,
        stateRef.current,
        pinHashRef.current
      );
      if (res.ok) {
        setSyncStatus('synced');
        setSyncError(null);
        showToast('Synchronisé');
      } else {
        setSyncStatus('offline');
        setSyncError(res.error);
        showToast(res.error ? `Synchro échouée : ${res.error}` : 'Synchro échouée');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur réseau';
      setSyncStatus('offline');
      setSyncError(msg);
      showToast(`Synchro échouée : ${msg}`);
    }
  }, [showToast]);

  // Initial pull from Supabase so local defaults never overwrite existing cloud data
  useEffect(() => {
    if (!isSupabaseConfigured) {
      cloudReadyRef.current = true;
      setSyncStatus('local');
      setSyncError(null);
      return;
    }
    let cancelled = false;
    cloudReadyRef.current = false;

    (async () => {
      if (!navigator.onLine) {
        if (!cancelled) {
          setSyncStatus('offline');
          cloudReadyRef.current = true;
        }
        return;
      }
      try {
        const session = await getCloudSession();
        if (cancelled) return;
        if (!session) {
          setSyncStatus('local');
          setSyncError(null);
          cloudReadyRef.current = true;
          return;
        }
        setSyncStatus('syncing');
        const cloud = await pullCloudState(session.user.id);
        if (cancelled) return;
        if (cloud && cloud.accounts.length > 0) {
          const normalized = cloud.accounts.map((acc) => normalizeAccount(acc));
          setState((prev) => ({
            ...prev,
            accounts: normalized,
            theme: cloud.theme ?? prev.theme,
            neonIntensity: cloud.neonIntensity ?? prev.neonIntensity,
            activeAccountId:
              cloud.activeAccountId && normalized.some((a) => a.id === cloud.activeAccountId)
                ? cloud.activeAccountId
                : normalized[0].id,
          }));
          cloudReadyRef.current = true;
          setSyncStatus('synced');
          setSyncError(null);
        } else {
          cloudReadyRef.current = true;
          const res = await pushCloudState(
            session.user.id,
            username,
            stateRef.current,
            pinHashRef.current
          );
          if (cancelled) return;
          setSyncStatus(res.ok ? 'synced' : 'offline');
          setSyncError(res.ok ? null : res.error);
        }
      } catch (err) {
        if (cancelled) return;
        cloudReadyRef.current = true;
        setSyncStatus('offline');
        setSyncError(err instanceof Error ? err.message : 'Erreur réseau');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [username]);

  // Listen to browser online/offline transitions
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const onOnline = () => {
      void retrySync();
    };
    const onOffline = () => {
      setSyncStatus('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [retrySync]);

  // Persist locally on every change + debounced Supabase push
  useEffect(() => {
    saveLocalState(state);
    if (!isSupabaseConfigured) {
      setSyncStatus('local');
      return;
    }
    if (!cloudReadyRef.current) return;
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(async () => {
      if (!navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      setSyncStatus('syncing');
      try {
        const session = await getCloudSession();
        if (!session) {
          setSyncStatus('local');
          setSyncError(null);
          return;
        }
        const res = await pushCloudState(session.user.id, username, state, pinHash);
        setSyncStatus(res.ok ? 'synced' : 'offline');
        setSyncError(res.ok ? null : res.error);
      } catch (err) {
        setSyncStatus('offline');
        setSyncError(err instanceof Error ? err.message : 'Erreur réseau');
      }
    }, 650);
    return () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
    };
  }, [state, username, pinHash]);

  // Apply theme, neon intensity, and active account accent CSS variables
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', state.theme);
    root.setAttribute('data-neon', state.neonIntensity);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', state.theme === 'dark' ? '#050607' : '#E9EAEB');
    }
  }, [state.theme, state.neonIntensity]);

  // Automatic cycle rollover archive check
  useEffect(() => {
    setState((prev) => {
      let changed = false;
      const nextAccounts = prev.accounts.map((acc) => {
        const m = computeMetrics(acc);
        if (acc.lastCycleKey && acc.lastCycleKey !== m.cycleKey && acc.transactions.length > 0) {
          changed = true;
          const already = acc.archives.some((a) => a.cycleKey === acc.lastCycleKey);
          const nextArchives = already
            ? acc.archives
            : [buildCycleArchive(acc, m), ...acc.archives].slice(0, 12);
          return {
            ...acc,
            lastCycleKey: m.cycleKey,
            archives: nextArchives,
          };
        }
        if (acc.lastCycleKey !== m.cycleKey) {
          changed = true;
          return { ...acc, lastCycleKey: m.cycleKey };
        }
        return acc;
      });
      return changed ? { ...prev, accounts: nextAccounts } : prev;
    });
  }, []);

  const updateActiveAccount = useCallback((updater: (acc: KovaAccount) => KovaAccount) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      accounts: prev.accounts.map((a) => (a.id === prev.activeAccountId ? updater(a) : a)),
    }));
  }, []);

  const setActiveTab = useCallback((tab: TabId) => {
    setState((prev) => ({ ...prev, activeTab: tab }));
  }, []);

  const setActiveAccountId = useCallback((id: string) => {
    setState((prev) =>
      prev.accounts.some((a) => a.id === id) ? { ...prev, activeAccountId: id } : prev
    );
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const setNeonIntensity = useCallback((neonIntensity: NeonIntensity) => {
    setState((prev) => ({ ...prev, neonIntensity }));
  }, []);

  const togglePrivacy = useCallback(() => {
    setState((prev) => ({ ...prev, privacy: !prev.privacy }));
  }, []);

  // Transaction CRUD with Undo
  const upsertTransaction = useCallback(
    (payload: {
      id?: string;
      type: 'expense' | 'income';
      amount: number;
      category: CategoryId | 'Entrée';
      label: string;
      date: string;
      tags: string[];
      eventId?: string | null;
    }) => {
      const isEdit = Boolean(payload.id);
      let appliedRoundup = 0;

      updateActiveAccount((acc) => {
        if (isEdit) {
          return {
            ...acc,
            isDemo: false,
            transactions: acc.transactions.map((t) =>
              t.id === payload.id
                ? {
                    ...t,
                    type: payload.type,
                    amount: payload.amount,
                    category: payload.type === 'income' ? 'Entrée' : payload.category,
                    label: payload.label,
                    date: payload.date,
                    tags: payload.tags,
                    eventId: payload.type === 'income' ? null : payload.eventId ?? null,
                  }
                : t
            ),
          };
        }

        appliedRoundup =
          payload.type === 'expense' && !payload.eventId
            ? roundUpAmount(payload.amount, acc.roundUp)
            : 0;

        const newTx: Transaction = {
          id: `tx_${uid()}`,
          type: payload.type,
          amount: payload.amount,
          roundup: appliedRoundup,
          category: payload.type === 'income' ? 'Entrée' : payload.category,
          label: payload.label,
          date: payload.date || dateKey(0),
          tags: payload.tags,
          eventId: payload.type === 'income' ? null : payload.eventId ?? null,
        };

        return {
          ...acc,
          isDemo: false,
          reserveAmount: Math.round((acc.reserveAmount + appliedRoundup) * 100) / 100,
          pendingLivretTransfer:
            Math.round((acc.pendingLivretTransfer + appliedRoundup) * 100) / 100,
          transactions: [...acc.transactions, newTx],
        };
      });

      if (isEdit) {
        showToast('Mouvement mis à jour');
      } else if (appliedRoundup > 0) {
        showToast(`Ajouté (+${appliedRoundup.toFixed(2).replace('.', ',')} € arrondi)`);
      } else {
        showToast(payload.type === 'expense' ? 'Dépense ajoutée' : 'Entrée ajoutée');
      }
    },
    [showToast, updateActiveAccount]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      const removed = activeAccount.transactions.find((t) => t.id === id);
      if (!removed) return;
      updateActiveAccount((acc) => ({
        ...acc,
        transactions: acc.transactions.filter((t) => t.id !== id),
        reserveAmount: Math.max(
          0,
          Math.round((acc.reserveAmount - (removed.roundup || 0)) * 100) / 100
        ),
      }));
      showToast('Mouvement supprimé', () => {
        updateActiveAccount((acc) => ({
          ...acc,
          transactions: [...acc.transactions, removed],
          reserveAmount: Math.round((acc.reserveAmount + (removed.roundup || 0)) * 100) / 100,
        }));
      });
    },
    [activeAccount.transactions, showToast, updateActiveAccount]
  );

  // Recalibration
  const recalibrateBalance = useCallback(
    (realBankTarget: number) => {
      updateActiveAccount((acc) => {
        const m = computeMetrics(acc);
        const delta = Math.round((realBankTarget - m.realBankBalance) * 100) / 100;
        return {
          ...acc,
          isDemo: false,
          calibrationOffset: Math.round((acc.calibrationOffset + delta) * 100) / 100,
        };
      });
      showToast('Solde bancaire recalibré');
    },
    [showToast, updateActiveAccount]
  );

  // Secure remaining today
  const secureToday = useCallback(() => {
    const m = computeMetrics(activeAccount);
    if (m.remainingToday < 0.5) return;
    const amt = Math.floor(m.remainingToday * 100) / 100;
    updateActiveAccount((acc) => ({
      ...acc,
      reserveAmount: Math.round((acc.reserveAmount + amt) * 100) / 100,
      pendingLivretTransfer: Math.round((acc.pendingLivretTransfer + amt) * 100) / 100,
      lastSecuredDate: dateKey(0),
    }));
    showToast(`${amt.toFixed(2).replace('.', ',')} € sécurisés en réserve`);
  }, [activeAccount, showToast, updateActiveAccount]);

  const markLivretTransferred = useCallback(() => {
    updateActiveAccount((acc) => ({ ...acc, pendingLivretTransfer: 0 }));
    showToast('Virement livret confirmé');
  }, [showToast, updateActiveAccount]);

  // Fixed charges
  const addFixedCharge = useCallback(
    (name: string, amount: number) => {
      const charge: FixedCharge = {
        id: `fx_${uid()}`,
        name: name.trim().slice(0, 36) || 'Charge fixe',
        amount,
        paid: false,
      };
      updateActiveAccount((acc) => ({
        ...acc,
        fixedCharges: [...acc.fixedCharges, charge],
      }));
      showToast('Charge fixe ajoutée');
    },
    [showToast, updateActiveAccount]
  );

  const updateFixedCharge = useCallback(
    (id: string, patch: Partial<FixedCharge>) => {
      updateActiveAccount((acc) => ({
        ...acc,
        fixedCharges: acc.fixedCharges.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      }));
    },
    [updateActiveAccount]
  );

  const deleteFixedCharge = useCallback(
    (id: string) => {
      const prev = activeAccount.fixedCharges.find((f) => f.id === id);
      updateActiveAccount((acc) => ({
        ...acc,
        fixedCharges: acc.fixedCharges.filter((f) => f.id !== id),
      }));
      if (prev) {
        showToast('Charge supprimée', () => {
          updateActiveAccount((acc) => ({
            ...acc,
            fixedCharges: [...acc.fixedCharges, prev],
          }));
        });
      }
    },
    [activeAccount.fixedCharges, showToast, updateActiveAccount]
  );

  // Events
  const upsertEvent = useCallback(
    (ev: Omit<BudgetEvent, 'id'> & { id?: string }) => {
      updateActiveAccount((acc) => {
        if (ev.id) {
          return {
            ...acc,
            events: acc.events.map((e) => (e.id === ev.id ? { ...e, ...ev, id: ev.id } : e)),
          };
        }
        return {
          ...acc,
          events: [...acc.events, { ...ev, id: `ev_${uid()}` }],
        };
      });
      showToast(ev.id ? 'Événement mis à jour' : 'Budget événement créé');
    },
    [showToast, updateActiveAccount]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      updateActiveAccount((acc) => ({
        ...acc,
        events: acc.events.filter((e) => e.id !== id),
        transactions: acc.transactions.map((t) => (t.eventId === id ? { ...t, eventId: null } : t)),
      }));
      showToast('Événement supprimé');
    },
    [showToast, updateActiveAccount]
  );

  // Goals
  const addGoal = useCallback(
    (name: string, target: number) => {
      updateActiveAccount((acc) => ({
        ...acc,
        goals: [...acc.goals, { id: `g_${uid()}`, name: name.trim(), target, current: 0 }],
      }));
      showToast('Cagnotte créée');
    },
    [showToast, updateActiveAccount]
  );

  const contributeGoal = useCallback(
    (id: string, amount: number) => {
      updateActiveAccount((acc) => ({
        ...acc,
        goals: acc.goals.map((g) =>
          g.id === id ? { ...g, current: Math.round((g.current + amount) * 100) / 100 } : g
        ),
        reserveAmount: Math.round((acc.reserveAmount + amount) * 100) / 100,
        pendingLivretTransfer: Math.round((acc.pendingLivretTransfer + amount) * 100) / 100,
      }));
      showToast(`+${amount.toFixed(2).replace('.', ',')} € ajoutés à la cagnotte`);
    },
    [showToast, updateActiveAccount]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      updateActiveAccount((acc) => ({
        ...acc,
        goals: acc.goals.filter((g) => g.id !== id),
      }));
      showToast('Cagnotte supprimée');
    },
    [showToast, updateActiveAccount]
  );

  // Waitlist
  const addWaitlistItem = useCallback(
    (name: string, price: number, durationHours: 24 | 48 | 72) => {
      updateActiveAccount((acc) => ({
        ...acc,
        waitlist: [
          ...acc.waitlist,
          {
            id: `w_${uid()}`,
            name: name.trim(),
            price,
            durationHours,
            unlockAt: Date.now() + durationHours * 3600000,
          },
        ],
      }));
      showToast(`Mis en pause ${durationHours}h`);
    },
    [showToast, updateActiveAccount]
  );

  const resistWaitlistItem = useCallback(
    (id: string) => {
      const item = activeAccount.waitlist.find((w) => w.id === id);
      if (!item) return;
      updateActiveAccount((acc) => ({
        ...acc,
        waitlist: acc.waitlist.filter((w) => w.id !== id),
        savedFromImpulses: Math.round((acc.savedFromImpulses + item.price) * 100) / 100,
      }));
      showToast(`Bravo ! +${item.price.toFixed(0)} € sauvés`);
    },
    [activeAccount.waitlist, showToast, updateActiveAccount]
  );

  const deleteWaitlistItem = useCallback(
    (id: string) => {
      updateActiveAccount((acc) => ({
        ...acc,
        waitlist: acc.waitlist.filter((w) => w.id !== id),
      }));
    },
    [updateActiveAccount]
  );

  // Archives
  const archiveCurrentCycle = useCallback(() => {
    updateActiveAccount((acc) => {
      const m = computeMetrics(acc);
      const arch = buildCycleArchive(acc, m);
      const filtered = acc.archives.filter((a) => a.cycleKey !== arch.cycleKey);
      return {
        ...acc,
        archives: [arch, ...filtered].slice(0, 12),
      };
    });
    showToast('Cycle archivé dans l’historique');
  }, [showToast, updateActiveAccount]);

  // Accounts management
  const createAccount = useCallback(
    (data: { name: string; accent: string; resetDay: number; monthlyIncome: number; safetyFloor: number }) => {
      const acc = normalizeAccount({
        id: `acc_${uid()}`,
        name: data.name,
        accent: data.accent,
        resetDay: data.resetDay,
        monthlyIncome: data.monthlyIncome,
        safetyFloor: data.safetyFloor,
      });
      setState((prev) => ({
        ...prev,
        activeAccountId: acc.id,
        accounts: [...prev.accounts, acc],
        updatedAt: new Date().toISOString(),
      }));
      showToast(`Compte « ${acc.name} » créé`);
    },
    [showToast]
  );

  const updateAccountSettings = useCallback(
    (id: string, patch: Partial<KovaAccount>) => {
      setState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        accounts: prev.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      }));
    },
    []
  );

  const deleteAccount = useCallback(
    (id: string) => {
      setState((prev) => {
        if (prev.accounts.length <= 1) return prev;
        const remaining = prev.accounts.filter((a) => a.id !== id);
        return {
          ...prev,
          activeAccountId:
            prev.activeAccountId === id ? remaining[0].id : prev.activeAccountId,
          accounts: remaining,
          updatedAt: new Date().toISOString(),
        };
      });
      showToast('Compte supprimé');
    },
    [showToast]
  );

  // JSON import (merge or replace on active account, or multi-account import)
  const importAccounts = useCallback(
    (incoming: KovaAccount[], mode: 'merge' | 'replace') => {
      if (!incoming.length) return;
      if (incoming.length === 1) {
        const inc = incoming[0];
        updateActiveAccount((acc) =>
          mode === 'merge' ? mergeAccountsSmart(acc, inc) : { ...normalizeAccount(inc), id: acc.id, name: inc.name || acc.name }
        );
        showToast(
          mode === 'merge'
            ? `JSON fusionné (${inc.transactions.length} mvts lus)`
            : 'Compte remplacé depuis JSON'
        );
      } else {
        setState((prev) => {
          const next = mode === 'replace' ? incoming.map((a) => normalizeAccount(a)) : [...prev.accounts, ...incoming.map((a) => normalizeAccount(a))];
          return {
            ...prev,
            activeAccountId: next[0].id,
            accounts: next,
            updatedAt: new Date().toISOString(),
          };
        });
        showToast(`${incoming.length} comptes importés`);
      }
    },
    [showToast, updateActiveAccount]
  );

  return {
    state,
    activeAccount,
    syncStatus,
    syncError,
    retrySync,
    toast,
    showToast,
    dismissToast,
    setActiveTab,
    setActiveAccountId,
    toggleTheme,
    setTheme,
    setNeonIntensity,
    togglePrivacy,
    updateActiveAccount,
    upsertTransaction,
    deleteTransaction,
    recalibrateBalance,
    secureToday,
    markLivretTransferred,
    addFixedCharge,
    updateFixedCharge,
    deleteFixedCharge,
    upsertEvent,
    deleteEvent,
    addGoal,
    contributeGoal,
    deleteGoal,
    addWaitlistItem,
    resistWaitlistItem,
    deleteWaitlistItem,
    archiveCurrentCycle,
    createAccount,
    updateAccountSettings,
    deleteAccount,
    importAccounts,
  };
}
