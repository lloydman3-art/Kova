import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SplashScreen } from './components/SplashScreen';
import { AuthScreen } from './components/AuthScreen';
import { PinLockScreen } from './components/PinLockScreen';
import { Header } from './components/Header';
import { BottomDock } from './components/BottomDock';
import { DynamicIslandToast } from './components/DynamicIslandToast';
import { WrappedModal } from './components/WrappedModal';
import { TransactionSheet } from './components/modals/TransactionSheet';
import { RecalibrateSheet } from './components/modals/RecalibrateSheet';
import { SimulatorSheet } from './components/modals/SimulatorSheet';
import { EventSheet } from './components/modals/EventSheet';
import { AccountSheet } from './components/modals/AccountSheet';
import { JsonSyncSheet } from './components/modals/JsonSyncSheet';
import { SecuritySheet } from './components/modals/SecuritySheet';
import { DispoView } from './views/DispoView';
import { BudgetView } from './views/BudgetView';
import { EpargneView } from './views/EpargneView';
import { StatsView } from './views/StatsView';
import { useKovaStore } from './hooks/useKovaStore';
import { computeMetrics, computeWrapped } from './lib/budgetEngine';
import { getContrastText, hexToRgb, LOCK_TIMEOUT_MS } from './lib/constants';
import { loadAuthProfile, saveAuthProfile } from './lib/security';
import { signOutCloud } from './lib/supabase';
import type { AuthProfile, BudgetEvent, CycleArchive, Transaction } from './types/kova';

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  const [profile, setProfile] = useState<AuthProfile | null>(() => loadAuthProfile());
  const [locked, setLocked] = useState<boolean>(() => {
    const p = loadAuthProfile();
    return Boolean(p && p.pinEnabled && p.pinHash);
  });
  const [pinSetupMode, setPinSetupMode] = useState(false);
  const hiddenAtRef = useRef<number | null>(null);

  const store = useKovaStore(profile?.username ?? 'local', profile?.pinHash ?? null);
  const { state, activeAccount } = store;

  // Modals state
  const [txSheet, setTxSheet] = useState<{
    open: boolean;
    type: 'expense' | 'income';
    editTx: Transaction | null;
  }>({ open: false, type: 'expense', editTx: null });
  const [recalOpen, setRecalOpen] = useState(false);
  const [simOpen, setSimOpen] = useState(false);
  const [eventSheet, setEventSheet] = useState<{ open: boolean; edit: BudgetEvent | null }>({
    open: false,
    edit: null,
  });
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [jsonSheetOpen, setJsonSheetOpen] = useState(false);
  const [securitySheetOpen, setSecuritySheetOpen] = useState(false);
  const [wrappedState, setWrappedState] = useState<{
    open: boolean;
    archive?: CycleArchive;
  }>({ open: false });

  // Apply dynamic accent CSS variables per active account
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', activeAccount.accent);
    root.style.setProperty('--accent-rgb', hexToRgb(activeAccount.accent));
    root.style.setProperty('--accent-ink', getContrastText(activeAccount.accent));
  }, [activeAccount.accent]);

  // Auto-lock after 2 minutes in background
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAtRef.current = Date.now();
      } else if (hiddenAtRef.current && profile?.pinEnabled && profile?.pinHash) {
        if (Date.now() - hiddenAtRef.current >= LOCK_TIMEOUT_MS) {
          setLocked(true);
        }
        hiddenAtRef.current = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [profile]);

  const metrics = useMemo(() => computeMetrics(activeAccount), [activeAccount]);
  const wrappedData = useMemo(
    () => computeWrapped(activeAccount, metrics, wrappedState.archive),
    [activeAccount, metrics, wrappedState.archive]
  );

  const handleAuthenticated = useCallback((nextProfile: AuthProfile, isNew: boolean) => {
    saveAuthProfile(nextProfile);
    setProfile(nextProfile);
    if (isNew && nextProfile.pinEnabled) {
      setPinSetupMode(true);
      setLocked(false);
    } else if (nextProfile.pinEnabled && nextProfile.pinHash) {
      setLocked(true);
    } else {
      setLocked(false);
      setPinSetupMode(false);
    }
  }, []);

  const handlePinCreated = useCallback(
    (hash: string) => {
      setProfile((prev) => {
        if (!prev) return prev;
        const updated: AuthProfile = {
          ...prev,
          pinHash: hash || null,
          pinEnabled: Boolean(hash),
          lastUnlockedAt: Date.now(),
        };
        saveAuthProfile(updated);
        return updated;
      });
      setPinSetupMode(false);
      setLocked(false);
      if (hash) store.showToast('Code PIN activé');
    },
    [store]
  );

  const handleUnlock = useCallback(() => {
    setProfile((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, lastUnlockedAt: Date.now() };
      saveAuthProfile(updated);
      return updated;
    });
    setLocked(false);
  }, []);

  const handleLogout = useCallback(async () => {
    await signOutCloud();
    saveAuthProfile(null);
    setProfile(null);
    setLocked(false);
    setPinSetupMode(false);
  }, []);

  const handleTogglePinEnabled = useCallback((enabled: boolean) => {
    setProfile((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, pinEnabled: enabled };
      saveAuthProfile(updated);
      return updated;
    });
    if (enabled && !profile?.pinHash) {
      setPinSetupMode(true);
    }
  }, [profile?.pinHash]);

  return (
    <div className={state.privacy ? 'privacy-on' : ''}>
      {/* Strictly non-interactive dynamic neon aurora backdrop (hidden in light mode) */}
      <div className="kova-aurora-layer" aria-hidden="true">
        <div className="kova-aurora-blob b1" />
        <div className="kova-aurora-blob b2" />
        <div className="kova-aurora-blob b3" />
      </div>

      {/* Splash screen (~1.4s) */}
      <AnimatePresence>
        {!splashDone && (
          <SplashScreen accent={activeAccount.accent} onFinish={() => setSplashDone(true)} />
        )}
      </AnimatePresence>

      {/* Main routing: Auth -> PIN Setup / Lock -> App */}
      {splashDone && !profile ? (
        <AuthScreen accent={activeAccount.accent} onAuthenticated={handleAuthenticated} />
      ) : splashDone && pinSetupMode && profile ? (
        <PinLockScreen
          mode="setup"
          username={profile.username}
          expectedPinHash={profile.pinHash}
          accent={activeAccount.accent}
          onUnlock={handleUnlock}
          onPinCreated={handlePinCreated}
          onLogout={handleLogout}
        />
      ) : splashDone && locked && profile ? (
        <PinLockScreen
          mode="unlock"
          username={profile.username}
          expectedPinHash={profile.pinHash}
          accent={activeAccount.accent}
          onUnlock={handleUnlock}
          onPinCreated={handlePinCreated}
          onLogout={handleLogout}
        />
      ) : (
        <div className="kova-shell">
          <Header
            accounts={state.accounts}
            activeAccount={activeAccount}
            theme={state.theme}
            syncStatus={store.syncStatus}
            syncError={store.syncError}
            onRetrySync={store.retrySync}
            canLock={Boolean(profile?.pinEnabled && profile?.pinHash)}
            onSelectAccount={store.setActiveAccountId}
            onOpenAccounts={() => setAccountSheetOpen(true)}
            onToggleTheme={store.toggleTheme}
            onLock={() => setLocked(true)}
          />

          <main>
            <AnimatePresence mode="wait">
              <motion.div
                key={`${state.activeTab}_${activeAccount.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                {state.activeTab === 'dispo' && (
                  <DispoView
                    account={activeAccount}
                    metrics={metrics}
                    theme={state.theme}
                    privacy={state.privacy}
                    onTogglePrivacy={store.togglePrivacy}
                    onOpenBudget={() => store.setActiveTab('budget')}
                    onNewTx={(type) => setTxSheet({ open: true, type, editTx: null })}
                    onEditTx={(tx) => setTxSheet({ open: true, type: tx.type, editTx: tx })}
                    onOpenSim={() => setSimOpen(true)}
                    onOpenRecal={() => setRecalOpen(true)}
                    onSecureToday={store.secureToday}
                    onOpenWrapped={() => setWrappedState({ open: true })}
                    onOpenEvent={(ev) => setEventSheet({ open: true, edit: ev })}
                  />
                )}

                {state.activeTab === 'budget' && (
                  <BudgetView
                    account={activeAccount}
                    metrics={metrics}
                    onUpdateAccount={(patch) => store.updateAccountSettings(activeAccount.id, patch)}
                    onAddFixed={store.addFixedCharge}
                    onUpdateFixed={store.updateFixedCharge}
                    onDeleteFixed={store.deleteFixedCharge}
                    onOpenEvent={(ev) => setEventSheet({ open: true, edit: ev })}
                  />
                )}

                {state.activeTab === 'epargne' && (
                  <EpargneView
                    account={activeAccount}
                    metrics={metrics}
                    onUpdateAccount={(patch) => store.updateAccountSettings(activeAccount.id, patch)}
                    onMarkTransferred={store.markLivretTransferred}
                    onSecureToday={store.secureToday}
                    onAddGoal={store.addGoal}
                    onContributeGoal={store.contributeGoal}
                    onDeleteGoal={store.deleteGoal}
                    onResistWaitlist={store.resistWaitlistItem}
                    onDeleteWaitlist={store.deleteWaitlistItem}
                    onOpenSim={() => setSimOpen(true)}
                  />
                )}

                {state.activeTab === 'stats' && (
                  <StatsView
                    account={activeAccount}
                    metrics={metrics}
                    theme={state.theme}
                    neonIntensity={state.neonIntensity}
                    onSetNeonIntensity={store.setNeonIntensity}
                    onArchiveCurrent={store.archiveCurrentCycle}
                    onOpenWrapped={(archive) => setWrappedState({ open: true, archive })}
                    onOpenJsonSync={() => setJsonSheetOpen(true)}
                    onOpenSecurity={() => setSecuritySheetOpen(true)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          <BottomDock
            activeTab={state.activeTab}
            theme={state.theme}
            onSelect={store.setActiveTab}
          />
        </div>
      )}

      {/* Portal Modals & Dynamic Island Toast */}
      <DynamicIslandToast
        message={store.toast?.message ?? null}
        canUndo={Boolean(store.toast?.undoFn)}
        onUndo={() => {
          store.toast?.undoFn?.();
          store.dismissToast();
        }}
        onDismiss={store.dismissToast}
      />

      <TransactionSheet
        open={txSheet.open}
        initialType={txSheet.type}
        editTx={txSheet.editTx}
        account={activeAccount}
        onSave={store.upsertTransaction}
        onDelete={store.deleteTransaction}
        onClose={() => setTxSheet((s) => ({ ...s, open: false }))}
      />

      <RecalibrateSheet
        open={recalOpen}
        account={activeAccount}
        metrics={metrics}
        onConfirm={store.recalibrateBalance}
        onClose={() => setRecalOpen(false)}
      />

      <SimulatorSheet
        open={simOpen}
        account={activeAccount}
        metrics={metrics}
        onAddToWaitlist={store.addWaitlistItem}
        onClose={() => setSimOpen(false)}
      />

      <EventSheet
        open={eventSheet.open}
        editEvent={eventSheet.edit}
        onSave={store.upsertEvent}
        onDelete={store.deleteEvent}
        onClose={() => setEventSheet({ open: false, edit: null })}
      />

      <AccountSheet
        open={accountSheetOpen}
        accounts={state.accounts}
        activeAccount={activeAccount}
        onSelect={store.setActiveAccountId}
        onCreate={store.createAccount}
        onUpdate={store.updateAccountSettings}
        onDelete={store.deleteAccount}
        onClose={() => setAccountSheetOpen(false)}
      />

      <JsonSyncSheet
        open={jsonSheetOpen}
        account={activeAccount}
        onImport={store.importAccounts}
        onClose={() => setJsonSheetOpen(false)}
      />

      <SecuritySheet
        open={securitySheetOpen}
        profile={profile}
        onChangePin={() => setPinSetupMode(true)}
        onTogglePinEnabled={handleTogglePinEnabled}
        onLogout={handleLogout}
        onClose={() => setSecuritySheetOpen(false)}
      />

      <WrappedModal
        open={wrappedState.open}
        accountName={activeAccount.name}
        accent={activeAccount.accent}
        data={wrappedData}
        onClose={() => setWrappedState({ open: false })}
      />
    </div>
  );
}
