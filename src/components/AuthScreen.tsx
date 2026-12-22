import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Lock, User, HardDrive, Cloud } from 'lucide-react';
import { KovaLogo } from './KovaLogo';
import { isSupabaseConfigured, signInWithUsername, signUpWithUsername } from '../lib/supabase';
import { hashSecret } from '../lib/security';
import type { AuthProfile } from '../types/kova';

interface AuthScreenProps {
  accent: string;
  onAuthenticated: (profile: AuthProfile, isNew: boolean) => void;
}

export function AuthScreen({ accent, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanUser = username.trim();
    if (cleanUser.length < 2) {
      setError('Choisis un nom d’utilisateur (2 caractères min.).');
      return;
    }
    const minPasswordLen = isSupabaseConfigured ? 6 : 4;
    if (password.length < minPasswordLen) {
      setError(`Le mot de passe doit contenir au moins ${minPasswordLen} caractères.`);
      return;
    }

    setBusy(true);
    try {
      if (isSupabaseConfigured) {
        const res =
          mode === 'login'
            ? await signInWithUsername(cleanUser, password)
            : await signUpWithUsername(cleanUser, password);
        if (res.error || !res.session) {
          setError(res.error || 'Connexion impossible.');
          setBusy(false);
          return;
        }
        onAuthenticated(
          {
            mode: 'supabase',
            username: cleanUser,
            pinHash: null,
            pinEnabled: true,
            lastUnlockedAt: Date.now(),
          },
          mode === 'signup'
        );
      } else {
        const passwordHash = await hashSecret(password);
        onAuthenticated(
          {
            mode: 'local',
            username: cleanUser,
            passwordHash,
            pinHash: null,
            pinEnabled: true,
            lastUnlockedAt: Date.now(),
          },
          true
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleQuickLocal = () => {
    onAuthenticated(
      {
        mode: 'local',
        username: 'local',
        pinHash: null,
        pinEnabled: false,
        lastUnlockedAt: Date.now(),
      },
      false
    );
  };

  return (
    <div className="min-h-dvh flex items-center justify-center px-5 py-10 relative">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[390px] kova-card p-6 relative z-10"
      >
        <div className="flex flex-col items-center text-center mb-6">
          <div
            className="h-14 w-14 rounded-2xl flex items-center justify-center mb-4 border"
            style={{
              background: 'var(--surface-subtle)',
              borderColor: 'var(--accent-border)',
            }}
          >
            <KovaLogo size={34} accent={accent} />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Bienvenue sur KOVA</h1>
          <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
            Connexion simple par pseudo & mot de passe — zéro email requis.
          </p>

          <div
            className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium border"
            style={{
              background: 'var(--surface-subtle)',
              borderColor: 'var(--border)',
              color: 'var(--text-muted)',
            }}
          >
            {isSupabaseConfigured ? <Cloud size={12} /> : <HardDrive size={12} />}
            {isSupabaseConfigured ? 'Synchro Supabase prête' : 'Mode local (stockage sur cet appareil)'}
          </div>
        </div>

        <div
          className="grid grid-cols-2 p-1 rounded-2xl mb-5 border"
          style={{ background: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
        >
          {(['login', 'signup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className="py-2 rounded-xl text-xs font-semibold transition-all"
              style={{
                background: mode === m ? 'var(--surface)' : 'transparent',
                color: mode === m ? 'var(--text)' : 'var(--text-muted)',
                border: mode === m ? '1px solid var(--border)' : '1px solid transparent',
              }}
            >
              {m === 'login' ? 'Se connecter' : 'Créer un profil'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Nom d’utilisateur
            </label>
            <div className="relative">
              <User
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--text-subtle)' }}
              />
              <input
                type="text"
                autoComplete="username"
                placeholder="ex : loic"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="kova-text-input pl-10"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Mot de passe
            </label>
            <div className="relative">
              <Lock
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--text-subtle)' }}
              />
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="kova-text-input pl-10"
              />
            </div>
          </div>

          {error && (
            <div
              className="text-xs rounded-xl px-3 py-2 border"
              style={{
                borderColor: 'rgba(255,69,58,0.35)',
                background: 'rgba(255,69,58,0.1)',
                color: 'var(--danger)',
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full kova-btn-accent rounded-2xl py-3.5 text-sm font-display flex items-center justify-center gap-2 mt-2"
          >
            {busy ? 'Chargement...' : mode === 'login' ? 'Continuer' : 'Créer & choisir mon PIN'}
            <ArrowRight size={16} />
          </button>
        </form>

        {!isSupabaseConfigured && (
          <button
            type="button"
            onClick={handleQuickLocal}
            className="w-full mt-3 py-2.5 text-xs font-medium rounded-xl transition-colors"
            style={{ color: 'var(--text-muted)', background: 'transparent' }}
          >
            Accès rapide sans mot de passe (Mode local)
          </button>
        )}
      </motion.div>
    </div>
  );
}
