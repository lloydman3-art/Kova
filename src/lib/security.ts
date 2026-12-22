import { AUTH_STORAGE_KEY } from './constants';
import type { AuthProfile } from '../types/kova';

// Pure JS fallback SHA-256-like hash for non-secure contexts where crypto.subtle may be unavailable
function fallbackHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const combined = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  return `fb_${combined.padStart(16, '0')}`;
}

export async function hashSecret(secret: string): Promise<string> {
  const salted = `kova_v2_salt::${secret}`;
  try {
    if (window.crypto?.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(salted);
      const buffer = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below
  }
  return fallbackHash(salted);
}

export function loadAuthProfile(): AuthProfile | null {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthProfile;
    if (!parsed || typeof parsed.username !== 'string') return null;
    return {
      mode: parsed.mode === 'supabase' ? 'supabase' : 'local',
      username: parsed.username,
      passwordHash: parsed.passwordHash,
      pinHash: parsed.pinHash ?? null,
      pinEnabled: Boolean(parsed.pinEnabled),
      lastUnlockedAt: Number(parsed.lastUnlockedAt) || 0,
    };
  } catch {
    return null;
  }
}

export function saveAuthProfile(profile: AuthProfile | null): void {
  try {
    if (!profile) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(profile));
    }
  } catch {
    // Ignore storage quota errors
  }
}
