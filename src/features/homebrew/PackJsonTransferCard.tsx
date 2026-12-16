import { useRef, useState, type ChangeEvent } from 'react';
import { Download, FileDown, FileUp, Upload } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useHomebrewStore, type PackImportMode } from '@/store/useHomebrewStore';
import type { HomebrewPack } from '@/types';
import { deserializeCharacter, deserializeHomebrewPack } from '@/utils/exportImport';

const IMPORT_MODE_OPTIONS: ReadonlyArray<{ value: PackImportMode; label: string }> = [
  { value: 'merge', label: 'Merge into matching pack' },
  { value: 'overwrite', label: 'Overwrite matching pack' },
  { value: 'clone', label: 'Import as new copy' },
];

function slugifyPackName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'homebrew-pack';
}

export interface PackJsonTransferCardProps {
  activePack: HomebrewPack | null;
}

export function PackJsonTransferCard({ activePack }: PackJsonTransferCardProps) {
  const importPackWithMode = useHomebrewStore((s) => s.importPackWithMode);
  const exportPackJson = useHomebrewStore((s) => s.exportPackJson);
  const importCharacterJson = useCharacterStore((s) => s.importCharacterJson);
  const exportActiveCharacterJson = useCharacterStore((s) => s.exportActiveCharacterJson);

  const [jsonPayload, setJsonPayload] = useState('');
  const [importMode, setImportMode] = useState<PackImportMode>('merge');
  const [jsonStatus, setJsonStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportCharacter = () => {
    const json = exportActiveCharacterJson();
    if (!json) {
      setJsonStatus({ ok: false, message: 'No active character to export.' });
      return;
    }
    setJsonPayload(json);
    setJsonStatus({ ok: true, message: 'Exported active character JSON.' });
  };

  const handleExportPack = () => {
    if (!activePack) {
      setJsonStatus({ ok: false, message: 'Select a Homebrew Pack to export.' });
      return;
    }
    const json = exportPackJson(activePack.id);
    if (!json) return;
    setJsonPayload(json);
    setJsonStatus({ ok: true, message: `Exported pack "${activePack.name}".` });
  };

  const handleDownloadPackFile = () => {
    if (!activePack) {
      setJsonStatus({ ok: false, message: 'Select a Homebrew Pack to download.' });
      return;
    }
    const json = exportPackJson(activePack.id);
    if (!json) return;

    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slugifyPackName(activePack.name)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setJsonPayload(json);
    setJsonStatus({ ok: true, message: `Downloaded "${link.download}".` });
  };

  const runPackImport = (rawJson: string) => {
    const check = deserializeHomebrewPack(rawJson);
    if (!check.ok) {
      setJsonStatus({ ok: false, message: `Pack import failed: ${check.error}` });
      return;
    }
    const res = importPackWithMode(rawJson, importMode);
    setJsonStatus(
      res.ok
        ? { ok: true, message: `Imported pack "${check.data.name}" (${importMode}).` }
        : { ok: false, message: res.error },
    );
  };

  const handleImportJson = (kind: 'character' | 'pack') => {
    if (!jsonPayload.trim()) {
      setJsonStatus({ ok: false, message: 'Paste JSON or upload a .json file before importing.' });
      return;
    }
    if (kind === 'character') {
      const check = deserializeCharacter(jsonPayload);
      if (!check.ok) {
        setJsonStatus({ ok: false, message: `Character import failed: ${check.error}` });
        return;
      }
      const res = importCharacterJson(jsonPayload);
      setJsonStatus(
        res.ok
          ? { ok: true, message: `Imported character "${check.data.name}".` }
          : { ok: false, message: res.error },
      );
      return;
    }
    runPackImport(jsonPayload);
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      setJsonPayload(text);
      runPackImport(text);
    } catch (err) {
      console.error('[PackJsonTransferCard] Failed to read uploaded .json file:', err);
      setJsonStatus({ ok: false, message: 'Failed to read uploaded .json file.' });
    }
  };

  return (
    <Card title="JSON Import / Export (Zod Validated)">
      <div className="tc-homebrew__stack">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="tc-homebrew__file-input"
          onChange={handleFileUpload}
        />

        <div className="tc-homebrew__actions">
          <Button size="sm" onClick={handleExportCharacter}>
            <Download size={14} aria-hidden="true" />
            <span>Export Active Character</span>
          </Button>
          <Button size="sm" onClick={handleExportPack} disabled={!activePack}>
            <Download size={14} aria-hidden="true" />
            <span>Export Active Pack</span>
          </Button>
          <Button size="sm" variant="secondary" onClick={handleDownloadPackFile} disabled={!activePack}>
            <FileDown size={14} aria-hidden="true" />
            <span>Download Pack .json</span>
          </Button>
          <Button size="sm" variant="primary" onClick={() => fileInputRef.current?.click()}>
            <FileUp size={14} aria-hidden="true" />
            <span>Upload Pack .json</span>
          </Button>
        </div>

        <div className="tc-homebrew__actions">
          <label className="tc-homebrew__actions" style={{ flex: 1 }}>
            <span className="tc-homebrew__label">Pack Import Conflict Mode</span>
            <select
              aria-label="Pack import conflict mode"
              className="tc-homebrew__select"
              style={{ width: 'auto', minWidth: 210 }}
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as PackImportMode)}
            >
              {IMPORT_MODE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <Button size="sm" variant="primary" onClick={() => handleImportJson('character')}>
            <Upload size={14} aria-hidden="true" />
            <span>Import Character JSON</span>
          </Button>
          <Button size="sm" variant="secondary" onClick={() => handleImportJson('pack')}>
            <Upload size={14} aria-hidden="true" />
            <span>Import Pack JSON</span>
          </Button>
        </div>

        <textarea
          aria-label="JSON import export payload"
          className="tc-homebrew__textarea"
          value={jsonPayload}
          onChange={(e) => setJsonPayload(e.target.value)}
          placeholder="Exported JSON appears here, or paste / upload Character or HomebrewPack .json to import..."
        />
        {jsonStatus && (
          <p className={jsonStatus.ok ? 'tc-homebrew__success' : 'tc-homebrew__error'}>
            {jsonStatus.message}
          </p>
        )}
      </div>
    </Card>
  );
}
