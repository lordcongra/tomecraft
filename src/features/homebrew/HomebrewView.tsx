import { useMemo, useState } from 'react';
import { ArrowRightLeft, Copy, FileJson, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Modal } from '@/components/ui';
import { Adapter2014Modal } from '@/features/homebrew/Adapter2014Modal';
import { PackJsonTransferCard } from '@/features/homebrew/PackJsonTransferCard';
import { WorkshopEntryAuthor } from '@/features/homebrew/WorkshopEntryAuthor';
import { cloneEntryWithNewId } from '@/features/homebrew/workshopEntryLoaderUtils';
import { WORKSHOP_CATEGORIES } from '@/features/homebrew/workshopImportUtils';
import { useHomebrewStore } from '@/store/useHomebrewStore';
import type { HomebrewEntry, HomebrewPack } from '@/types';
import '@/features/homebrew/homebrew.css';

export function HomebrewView() {
  const packs = useHomebrewStore((s) => s.packs);
  const activePackId = useHomebrewStore((s) => s.activePackId);
  const setActivePack = useHomebrewStore((s) => s.setActivePack);
  const upsertPack = useHomebrewStore((s) => s.upsertPack);
  const deletePack = useHomebrewStore((s) => s.deletePack);
  const addEntry = useHomebrewStore((s) => s.addEntry);
  const removeEntry = useHomebrewStore((s) => s.removeEntry);

  const activePack = useMemo(
    () => packs.find((p) => p.id === activePackId) ?? null,
    [packs, activePackId],
  );

  const [newPackName, setNewPackName] = useState('');
  const [newPackAuthor, setNewPackAuthor] = useState('Dungeon Master');
  const [adapterOpen, setAdapterOpen] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [entryToEdit, setEntryToEdit] = useState<{ entry: HomebrewEntry; nonce: number } | null>(
    null,
  );

  const createPackWithName = (name: string) => {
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
  };

  const handleCreatePack = () => {
    const name = newPackName.trim();
    if (!name) return;
    createPackWithName(name);
    setNewPackName('');
  };

  const handleEnsureDefaultPack = () => {
    createPackWithName(newPackName.trim() || 'My Homebrew Pack');
    setNewPackName('');
  };

  const handleEditEntry = (entry: HomebrewEntry) => {
    setEntryToEdit({ entry, nonce: Date.now() });
  };

  const handleDuplicateEntry = (entry: HomebrewEntry) => {
    if (!activePack) return;
    addEntry(activePack.id, cloneEntryWithNewId(entry));
  };

  return (
    <div className="tc-homebrew">
      <header className="tc-homebrew__header">
        <div>
          <h2>Homebrew Workshop &amp; 2014→2024 Adapter</h2>
          <p className="tc-homebrew__muted">
            Author spells, feats, items, species, traits, backgrounds, classes &amp; subclasses into IndexedDB packs, preview modifiers live, and transfer validated .json packs.
          </p>
        </div>
      </header>

      <div className="tc-homebrew__pack-bar" role="region" aria-label="Homebrew pack selector">
        <div className="tc-homebrew__actions" style={{ flex: '1 1 260px' }}>
          <span className="tc-homebrew__label">Active Pack</span>
          <select
            aria-label="Active homebrew pack"
            className="tc-homebrew__select"
            style={{ width: 'auto', minWidth: 180, flex: '1 1 180px' }}
            value={activePack?.id ?? ''}
            onChange={(e) => setActivePack(e.target.value || null)}
          >
            {packs.length === 0 ? (
              <option value="">No packs created</option>
            ) : (
              packs.map((pack) => (
                <option key={pack.id} value={pack.id}>
                  {pack.name} ({pack.entries.length})
                </option>
              ))
            )}
          </select>
          {activePack && (
            <>
              <Badge tone={activePack.ruleset === '2024' ? 'success' : 'warning'}>
                {activePack.ruleset}
              </Badge>
              <Button
                size="sm"
                variant="danger"
                onClick={() => deletePack(activePack.id)}
                aria-label={`Delete pack ${activePack.name}`}
                title={`Delete pack ${activePack.name}`}
              >
                <Trash2 size={14} aria-hidden="true" />
              </Button>
            </>
          )}
        </div>

        <div className="tc-homebrew__actions" style={{ flex: '1 1 280px' }}>
          <input
            aria-label="New pack name"
            placeholder="New pack name..."
            className="tc-homebrew__input"
            style={{ width: 'auto', minWidth: 140, flex: '1 1 140px' }}
            value={newPackName}
            onChange={(e) => setNewPackName(e.target.value)}
          />
          <input
            aria-label="New pack author"
            placeholder="Author"
            className="tc-homebrew__input"
            style={{ width: 110 }}
            value={newPackAuthor}
            onChange={(e) => setNewPackAuthor(e.target.value)}
          />
          <Button size="sm" variant="primary" disabled={!newPackName.trim()} onClick={handleCreatePack}>
            <Plus size={14} aria-hidden="true" />
            <span>Create</span>
          </Button>
        </div>

        <div className="tc-homebrew__actions">
          <Button size="sm" variant="secondary" onClick={() => setJsonModalOpen(true)}>
            <FileJson size={14} aria-hidden="true" />
            <span>JSON Transfer</span>
          </Button>
          {activePack && (
            <Button size="sm" variant="secondary" onClick={() => setAdapterOpen(true)}>
              <ArrowRightLeft size={14} aria-hidden="true" />
              <span>2014 → 2024 Adapter</span>
            </Button>
          )}
        </div>
      </div>

      <div className="tc-homebrew__grid">
        <Card title={activePack ? `Entries in ${activePack.name}` : 'Pack Entries'}>
          {!activePack ? (
            <p className="tc-homebrew__muted">
              No active pack selected. Create a pack above or import a .json pack via JSON Transfer.
            </p>
          ) : activePack.entries.length === 0 ? (
            <p className="tc-homebrew__muted">
              No entries yet. Author an entry in the Workshop.
            </p>
          ) : (
            <div className="tc-homebrew__stack">
              {WORKSHOP_CATEGORIES.map((cat) => {
                const groupEntries = activePack.entries.filter((e) => e.kind === cat.kind);
                if (groupEntries.length === 0) return null;
                return (
                  <div key={cat.kind} className="tc-homebrew__stack" style={{ gap: 6 }}>
                    <div className="tc-homebrew__actions">
                      <Badge tone="primary">{cat.label}</Badge>
                      <span className="tc-homebrew__muted">{groupEntries.length}</span>
                    </div>
                    {groupEntries.map((entry) => (
                      <div key={entry.id} className="tc-homebrew__row">
                        <div className="tc-homebrew__actions">
                          <strong>{entry.name}</strong>
                        </div>
                        <div className="tc-homebrew__actions">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditEntry(entry)}
                            aria-label={`Edit entry ${entry.name}`}
                            title="Edit entry"
                          >
                            <Pencil size={14} aria-hidden="true" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDuplicateEntry(entry)}
                            aria-label={`Duplicate entry ${entry.name}`}
                            title="Duplicate entry"
                          >
                            <Copy size={14} aria-hidden="true" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removeEntry(activePack.id, entry.id)}
                            aria-label={`Remove entry ${entry.name}`}
                            title="Remove entry"
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <WorkshopEntryAuthor
          activePack={activePack}
          entryToEdit={entryToEdit}
          onCancelEdit={() => setEntryToEdit(null)}
          onCreateDefaultPack={handleEnsureDefaultPack}
          onSaveEntry={addEntry}
        />
      </div>

      <Modal
        open={jsonModalOpen}
        title="JSON Pack & Character Transfer"
        onClose={() => setJsonModalOpen(false)}
      >
        <PackJsonTransferCard activePack={activePack} />
      </Modal>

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
