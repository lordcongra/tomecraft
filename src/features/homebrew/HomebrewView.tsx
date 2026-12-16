import { useMemo, useState } from 'react';
import { ArrowRightLeft, Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { Adapter2014Modal } from '@/features/homebrew/Adapter2014Modal';
import { ModifierBuilder } from '@/features/homebrew/ModifierBuilder';
import { PackJsonTransferCard } from '@/features/homebrew/PackJsonTransferCard';
import { WorkshopEntryAuthor } from '@/features/homebrew/WorkshopEntryAuthor';
import {
  cloneEntryWithNewId,
  extractEntryModifiers,
  modifiersToShorthand,
} from '@/features/homebrew/workshopEntryLoaderUtils';
import { useHomebrewStore } from '@/store/useHomebrewStore';
import type { HomebrewEntry, HomebrewPack, Modifier } from '@/types';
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
  const [liveModifiers, setLiveModifiers] = useState<Modifier[]>([]);
  const [entryToEdit, setEntryToEdit] = useState<{ entry: HomebrewEntry; nonce: number } | null>(
    null,
  );
  const [importedShorthand, setImportedShorthand] = useState<{
    text: string;
    name?: string;
    nonce: number;
  } | null>(null);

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
    const nonce = Date.now();
    setEntryToEdit({ entry, nonce });
    setImportedShorthand({
      text: modifiersToShorthand(extractEntryModifiers(entry)),
      name: entry.name,
      nonce,
    });
  };

  const handleDuplicateEntry = (entry: HomebrewEntry) => {
    if (!activePack) return;
    addEntry(activePack.id, cloneEntryWithNewId(entry));
  };

  const handleAddFeatQuick = (name: string, description: string, modifiers: Modifier[]) => {
    if (!activePack) return;
    addEntry(activePack.id, {
      id: `entry-${Date.now().toString(36)}`,
      kind: 'feat',
      name,
      description: description || 'Custom homebrew feat.',
      modifiers,
    });
  };

  return (
    <div className="tc-homebrew">
      <header className="tc-homebrew__header">
        <div>
          <h2>Homebrew Workshop &amp; 2014→2024 Adapter</h2>
          <p className="tc-homebrew__muted">
            Author spells, feats, items, species, backgrounds, classes &amp; subclasses into IndexedDB packs, preview modifiers live, and transfer validated .json packs.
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
              <p className="tc-homebrew__muted">No homebrew packs yet. Create one or import a .json pack below.</p>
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
                  <p className="tc-homebrew__muted">No entries yet. Author an entry in the Workshop.</p>
                ) : (
                  activePack.entries.map((entry) => (
                    <div key={entry.id} className="tc-homebrew__row">
                      <div className="tc-homebrew__actions">
                        <strong>{entry.name}</strong>
                        <Badge tone="primary">{entry.kind}</Badge>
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
                  ))
                )}
              </div>
            )}
          </div>
        </Card>

        <WorkshopEntryAuthor
          activePack={activePack}
          liveModifiers={liveModifiers}
          entryToEdit={entryToEdit}
          onCancelEdit={() => setEntryToEdit(null)}
          onCreateDefaultPack={handleEnsureDefaultPack}
          onSaveEntry={addEntry}
          onImportShorthand={(text, ruleName) =>
            setImportedShorthand({ text, name: ruleName, nonce: Date.now() })
          }
        />
      </div>

      <ModifierBuilder
        title="Stat Modifier Builder & Live Smart Preview (Attached to Workshop Entries)"
        onModifiersChange={setLiveModifiers}
        importedShorthand={importedShorthand}
        onAddToPack={activePack ? handleAddFeatQuick : undefined}
      />

      <PackJsonTransferCard activePack={activePack} />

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
