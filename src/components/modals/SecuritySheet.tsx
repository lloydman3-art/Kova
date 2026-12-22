import { Shield, LogOut, HardDrive, Cloud } from 'lucide-react';
import { SheetPortal } from '../SheetPortal';
import { isSupabaseConfigured } from '../../lib/supabase';
import type { AuthProfile } from '../../types/kova';

interface SecuritySheetProps {
  open: boolean;
  profile: AuthProfile | null;
  onChangePin: () => void;
  onTogglePinEnabled: (enabled: boolean) => void;
  onLogout: () => void;
  onClose: () => void;
}

export function SecuritySheet({
  open,
  profile,
  onChangePin,
  onTogglePinEnabled,
  onLogout,
  onClose,
}: SecuritySheetProps) {
  return (
    <SheetPortal
      open={open}
      onClose={onClose}
      title="Sécurité & Synchronisation"
      subtitle="Session persistante protégée par verrouillage PIN 4 chiffres."
    >
      <div className="space-y-4">
        <div className="kova-capsule p-4 flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center border"
            style={{ background: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
          >
            {isSupabaseConfigured ? <Cloud size={18} /> : <HardDrive size={18} />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold">
              {isSupabaseConfigured ? 'Supabase connecté' : 'Mode local actif'}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {isSupabaseConfigured
                ? `Profil : ${profile?.username ?? '—'}`
                : 'Stockage localStorage sécurisé (Supabase dormant, prêt dans src/lib/supabase.ts).'}
            </div>
          </div>
        </div>

        <div className="kova-capsule p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Shield size={16} style={{ color: 'var(--accent)' }} />
              <div>
                <div className="text-sm font-semibold">Verrouillage PIN 4 chiffres</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Auto-verrouillage après 2 min en arrière-plan
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onTogglePinEnabled(!profile?.pinEnabled)}
              className="rounded-full px-3 py-1 text-[11px] font-semibold border"
              style={{
                background: profile?.pinEnabled ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                borderColor: profile?.pinEnabled ? 'var(--accent-border)' : 'var(--border)',
              }}
            >
              {profile?.pinEnabled ? 'Activé' : 'Désactivé'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onChangePin();
            }}
            className="w-full py-2.5 rounded-xl text-xs font-semibold border"
            style={{ borderColor: 'var(--border)', background: 'var(--surface-subtle)' }}
          >
            {profile?.pinHash ? 'Modifier mon code PIN' : 'Créer un code PIN 4 chiffres'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onLogout();
          }}
          className="w-full py-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 border"
          style={{
            borderColor: 'rgba(255,69,58,0.3)',
            color: 'var(--danger)',
            background: 'rgba(255,69,58,0.08)',
          }}
        >
          <LogOut size={15} />
          Se déconnecter / changer de profil
        </button>
      </div>
    </SheetPortal>
  );
}
