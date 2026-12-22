import { useRef, useState } from 'react';
import { Download, Copy, Upload, Check } from 'lucide-react';
import { SheetPortal } from '../SheetPortal';
import { exportAccountJSON, parseUniversalJSON } from '../../lib/jsonSync';
import { dateKey } from '../../lib/budgetEngine';
import type { KovaAccount } from '../../types/kova';

interface JsonSyncSheetProps {
  open: boolean;
  account: KovaAccount;
  onImport: (incoming: KovaAccount[], mode: 'merge' | 'replace') => void;
  onClose: () => void;
}

export function JsonSyncSheet({ open, account, onImport, onClose }: JsonSyncSheetProps) {
  const [pasteText, setPasteText] = useState('');
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const jsonOutput = exportAccountJSON(account);
  const slug = account.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'compte';
  const fileName = `kova-${slug}-${dateKey(0)}.json`;

  const handleDownload = () => {
    const blob = new Blob([jsonOutput], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonOutput);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Copie automatique indisponible sur ce navigateur.');
    }
  };

  const runImport = (text: string) => {
    setError(null);
    try {
      const parsed = parseUniversalJSON(text);
      onImport(parsed.accounts, mode);
      setPasteText('');
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Format JSON invalide.');
    }
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        runImport(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <SheetPortal
      open={open}
      onClose={onClose}
      title={`Import / Export JSON · ${account.name}`}
      subtitle="100 % rétro-compatible avec les exports KOVA v1 (compte unique ou multi-comptes)."
    >
      <div className="space-y-5">
        {/* Export */}
        <div className="kova-capsule p-4 space-y-3">
          <div className="text-xs font-bold font-display">Exporter ce compte uniquement</div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Fichier : <code>{fileName}</code>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="kova-btn-accent rounded-xl py-2.5 text-xs font-display inline-flex items-center justify-center gap-1.5"
            >
              <Download size={14} />
              Télécharger
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-xl py-2.5 text-xs font-semibold border inline-flex items-center justify-center gap-1.5"
              style={{ borderColor: 'var(--border)', background: 'var(--surface-subtle)' }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copié !' : 'Copier JSON'}
            </button>
          </div>
        </div>

        {/* Import */}
        <div className="kova-capsule p-4 space-y-3">
          <div className="text-xs font-bold font-display">Importer un JSON (v1 ou v2)</div>

          <div
            className="grid grid-cols-2 p-1 rounded-xl border"
            style={{ background: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
          >
            {(['merge', 'replace'] as const).map((m) => (
              <button
                key={m}
                type="button"
                data-testid={`import-mode-${m}`}
                onClick={() => setMode(m)}
                className="py-1.5 rounded-lg text-[11px] font-semibold"
                style={{
                  background: mode === m ? 'var(--surface)' : 'transparent',
                  color: mode === m ? 'var(--text)' : 'var(--text-muted)',
                  border: mode === m ? '1px solid var(--border)' : '1px solid transparent',
                }}
              >
                {m === 'merge' ? 'Fusionner (sans doublons)' : 'Remplacer'}
              </button>
            ))}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full py-2.5 rounded-xl border border-dashed text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <Upload size={14} />
            Choisir un fichier .json
          </button>

          <textarea
            data-testid="json-paste-input"
            rows={4}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder='Ou colle ton JSON v1/v2 ici (ex: {"bankBalance": 640, "transactions": [...]})'
            className="kova-text-input text-[11px] font-mono"
          />

          {error && (
            <div className="text-xs rounded-xl px-3 py-2 border border-[#ff453a]/40 bg-[#ff453a]/10 text-[#ff867f]">
              {error}
            </div>
          )}

          <button
            type="button"
            data-testid="json-import-btn"
            disabled={!pasteText.trim()}
            onClick={() => runImport(pasteText)}
            className="w-full kova-btn-accent rounded-xl py-3 text-xs font-display disabled:opacity-40"
          >
            Importer ce JSON ({mode === 'merge' ? 'Fusionner' : 'Remplacer'})
          </button>
        </div>
      </div>
    </SheetPortal>
  );
}
