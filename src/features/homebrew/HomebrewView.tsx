import { useMemo, useState } from 'react';
import { ArrowRightLeft, Download, Plus, Trash2, Upload } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { Adapter2014Modal } from '@/features/homebrew/Adapter2014Modal';
import { ModifierBuilder } from '@/features/homebrew/ModifierBuilder';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useHomebrewStore } from '@/store/useHomebrewStore';
import type { HomebrewPack, Modifier } from '@/types';
import { deserializeCharacter, deserializeHomebrewPack } from '@/utils/exportImport';
import '@/features/homebrew/homebrew.css';

export function HomebrewView() {
  const packs = useHomebrewStore((s) => s.packs);
  const activePackId = useHomebrewStore((s) => s.activePackId);
  const setActivePack = useHomebrewStore((s) => s.setActivePack);
  const upsertPack = useHomebrewStore((s) => s.upsertPack);
  const deletePack = useHomebrewStore((s) => s.deletePack);
  const addEntry = useHomebrewStore((s) => s.addEntry);
  const removeEntry = useHomebrewStore((s) => s.removeEntry);
  const importPackJson = useHomebrewStore((s) => s.importPackJson);
  const exportPackJson = useHomebrewStore((s) => s.exportPackJson);

  const importCharacterJson = useCharacterStore((s) => s.importCharacterJson);
  const exportActiveCharacterJson = useCharacterStore((s) => s.exportActiveCharacterJson);

  const activePack = useMemo(
    () => packs.find((p) => p.id === activePackId) ?? null,
    [packs, activePackId],
  );

  const [newPackName, setNewPackName] = useState('');
  const [newPackAuthor, setNewPackAuthor] = useState('Dungeon Master');
  const [adapterOpen, setAdapterOpen] = useState(false);

  const [jsonPayload, setJsonPayload] = useState('');
  const [jsonStatus, setJsonStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const handleCreatePack = () => {
    const name = newPackName.trim();
    if (!name) return;
    const now = new Date().toISOString();
    const pack: HomebrewPack = {
      id: `pack-${Date.now().toString(36)}`,
      name,
      version: '1.0.0',
      author: newPackAuthor.trim() || 'Author',
      ruleset: '2024',
      entries: [],
      createdAt: now,
      updatedAt: now,
    };
    upsertPack(pack);
    setActivePack(pack.id);
    setNewPackName('');
  };

  const handleAddFeatToPack = (name: string, description: string, modifiers: Modifier[]) => {
    if (!activePack) return;
    addEntry(activePack.id, {
      id: `entry-${Date.now().toString(36)}`,
      kind: 'feat',
      name,
      description: description || 'Custom homebrew feat.',
      modifiers,
    });
  };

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

  const handleImportJson = (kind: 'character' | 'pack') => {
    if (!jsonPayload.trim()) {
      setJsonStatus({ ok: false, message: 'Paste JSON into the box before importing.' });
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

    const check = deserializeHomebrewPack(jsonPayload);
    if (!check.ok) {
      setJsonStatus({ ok: false, message: `Pack import failed: ${check.error}` });
      return;
    }
    const res = importPackJson(jsonPayload);
    setJsonStatus(
      res.ok
        ? { ok: true, message: `Imported pack "${check.data.name}".` }
        : { ok: false, message: res.error },
    );
  };

  return (
    <div className="tc-homebrew">
      <header className="tc-homebrew__header">
        <div>
          <h2>Homebrew Studio &amp; 2014→2024 Adapter</h2>
          <p className="tc-homebrew__muted">
            Author packs, preview modifiers live against your active character, and import/export validated JSON.
          </p>
        </div>
        {activePack && (
          <Button size="sm" variant="secondary" onClick={() => setAdapterOpen(true)}>
            <ArrowRightLeft size={14} aria-hidden="true" />
            <span>2014 → 2024 Adapter</span>
          </Button>
        )}
      </header>

      <div className="tc-homebrew__grid">
        <Card title="Homebrew Packs">
          <div className="tc-homebrew__stack">
            <div className="tc-homebrew__actions">
              <input
                aria-label="New pack name"
                placeholder="Pack name (e.g. Sunless Citadel)"
                className="tc-homebrew__input"
                style={{ flex: 1 }}
                value={newPackName}
                onChange={(e) => setNewPackName(e.target.value)}
              />
              <input
                aria-label="New pack author"
                placeholder="Author"
                className="tc-homebrew__input"
                style={{ width: 130 }}
                value={newPackAuthor}
                onChange={(e) => setNewPackAuthor(e.target.value)}
              />
              <Button size="sm" variant="primary" onClick={handleCreatePack}>
                <Plus size={14} aria-hidden="true" />
                <span>Create</span>
              </Button>
            </div>

            {packs.length === 0 ? (
              <p className="tc-homebrew__muted">No homebrew packs yet. Create one or import JSON below.</p>
            ) : (
              packs.map((pack) => (
                <div key={pack.id} className="tc-homebrew__row">
                  <div className="tc-homebrew__actions">
                    <Button
                      size="sm"
                      variant={pack.id === activePackId ? 'primary' : 'ghost'}
                      onClick={() => setActivePack(pack.id)}
                    >
                      {pack.name}
                    </Button>
                    <Badge tone={pack.ruleset === '2024' ? 'success' : 'warning'}>{pack.ruleset}</Badge>
                    <span className="tc-homebrew__muted">{pack.entries.length} entries</span>
                  </div>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => deletePack(pack.id)}
                    aria-label={`Delete pack ${pack.name}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </Button>
                </div>
              ))
            )}

            {activePack && (
              <div className="tc-homebrew__stack">
                <span className="tc-homebrew__label">Entries in {activePack.name}</span>
                {activePack.entries.length === 0 ? (
                  <p className="tc-homebrew__muted">No entries yet. Save a feat from the Modifier Builder.</p>
                ) : (
                  activePack.entries.map((entry) => (
                    <div key={entry.id} className="tc-homebrew__row">
                      <div className="tc-homebrew__actions">
                        <strong>{entry.name}</strong>
                        <Badge tone="primary">{entry.kind}</Badge>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeEntry(activePack.id, entry.id)}
                        aria-label={`Remove entry ${entry.name}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </Card>

        <ModifierBuilder onAddToPack={activePack ? handleAddFeatToPack : undefined} />
      </div>

      <Card title="JSON Import / Export (Zod Validated)">
        <div className="tc-homebrew__stack">
          <div className="tc-homebrew__actions">
            <Button size="sm" onClick={handleExportCharacter}>
              <Download size={14} aria-hidden="true" />
              <span>Export Active Character</span>
            </Button>
            <Button size="sm" onClick={handleExportPack} disabled={!activePack}>
              <Download size={14} aria-hidden="true" />
              <span>Export Active Pack</span>
            </Button>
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
            placeholder="Exported JSON appears here, or paste Character / HomebrewPack JSON to import..."
          />
          {jsonStatus && (
            <p className={jsonStatus.ok ? 'tc-homebrew__success' : 'tc-homebrew__error'}>{jsonStatus.message}</p>
          )}
        </div>
      </Card>

      <Adapter2014Modal
        open={adapterOpen}
        pack={activePack}
        onClose={() => setAdapterOpen(false)}
        onApplyAdapted={(adapted) => {
          upsertPack(adapted);
          setActivePack(adapted.id);
        }}
      />
    </div>
  );
}
