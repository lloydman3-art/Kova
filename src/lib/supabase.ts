import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js';
import type { KovaAccount, KovaState, NeonIntensity, ThemeMode } from '../types/kova';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

/**
 * Supabase stays dormant by default when env vars are not provided.
 * In that case, KOVA V2 operates 100% locally via localStorage with zero network calls.
 */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

export function usernameToEmail(username: string): string {
  const clean = username
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9._-]/g, '');
  return `${clean || 'user'}@kova-app.com`;
}

export async function getCloudSession(): Promise<Session | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session ?? null;
}

export async function signInWithUsername(
  username: string,
  password: string
): Promise<{ session: Session | null; error: string | null }> {
  const sb = getSupabaseClient();
  if (!sb) return { session: null, error: 'Supabase non configuré (mode local actif).' };
  const email = usernameToEmail(username);
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  return { session: data.session ?? null, error: error ? error.message : null };
}

export async function signUpWithUsername(
  username: string,
  password: string
): Promise<{ session: Session | null; error: string | null }> {
  const sb = getSupabaseClient();
  if (!sb) return { session: null, error: 'Supabase non configuré (mode local actif).' };
  const email = usernameToEmail(username);
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { data: { username: username.trim() } },
  });
  return { session: data.session ?? null, error: error ? error.message : null };
}

export async function signOutCloud(): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;
  await sb.auth.signOut();
}

export async function pushCloudState(
  userId: string,
  username: string,
  state: KovaState,
  pinHash: string | null
): Promise<{ ok: boolean; error: string | null }> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase non configuré.' };

  const { error: profileErr } = await sb.from('kova_profiles').upsert(
    {
      user_id: userId,
      username,
      pin_hash: pinHash,
      theme: state.theme,
      neon_intensity: state.neonIntensity,
      active_account_id: state.activeAccountId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (profileErr) {
    console.error('[KOVA sync] kova_profiles:', profileErr);
    return { ok: false, error: profileErr.message };
  }

  const accountRows = state.accounts.map((acc) => ({
    id: acc.id,
    user_id: userId,
    payload: acc,
    updated_at: new Date().toISOString(),
  }));

  if (accountRows.length > 0) {
    const { error: accErr } = await sb
      .from('kova_accounts')
      .upsert(accountRows, { onConflict: 'user_id,id' });
    if (accErr) {
      console.error('[KOVA sync] kova_accounts:', accErr);
      return { ok: false, error: accErr.message };
    }
  }

  const archiveRows = state.accounts.flatMap((acc) =>
    acc.archives.map((arch) => ({
      id: arch.id,
      user_id: userId,
      account_id: acc.id,
      cycle_key: arch.cycleKey,
      payload: arch,
    }))
  );
  if (archiveRows.length > 0) {
    const { error: archiveErr } = await sb
      .from('kova_archives')
      .upsert(archiveRows, { onConflict: 'user_id,id' });
    if (archiveErr) {
      console.error('[KOVA sync] kova_archives:', archiveErr);
      return { ok: false, error: archiveErr.message };
    }
  }

  return { ok: true, error: null };
}

export async function pullCloudState(userId: string): Promise<{
  accounts: KovaAccount[];
  theme?: ThemeMode;
  neonIntensity?: NeonIntensity;
  activeAccountId?: string;
  pinHash?: string | null;
} | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;

  const [{ data: profile }, { data: accounts }] = await Promise.all([
    sb.from('kova_profiles').select('*').eq('user_id', userId).maybeSingle(),
    sb.from('kova_accounts').select('*').eq('user_id', userId),
  ]);

  if (!accounts || accounts.length === 0) return null;

  return {
    accounts: accounts.map((row) => row.payload as KovaAccount),
    theme: (profile?.theme as ThemeMode) || undefined,
    neonIntensity: (profile?.neon_intensity as NeonIntensity) || undefined,
    activeAccountId: (profile?.active_account_id as string) || undefined,
    pinHash: (profile?.pin_hash as string | null) ?? null,
  };
}
