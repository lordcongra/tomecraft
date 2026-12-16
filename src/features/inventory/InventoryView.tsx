import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Hammer, Plus, Shield, Sparkles, Trash2, Upload } from 'lucide-react';
import { Badge, Button, Card, MediaImage, NumberSpinner, StatChip } from '@/components/ui';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useHomebrewStore } from '@/store/useHomebrewStore';
import { useUiStore } from '@/store/useUiStore';
import { resolveItemCatalog } from '@/utils/catalogResolver';
import { deleteMediaAsset, saveMediaAsset } from '@/utils/mediaStorage';
import { resolveCharacterStats } from '@/utils/statResolver';
import '@/features/inventory/inventory.css';

const ITEM_ART_KEY = 'tomecraft-item-art';

function readItemArtMap(): Record<string, string> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(ITEM_ART_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch (err) {
    console.error('[InventoryView] Failed to read item art map:', err);
    return {};
  }
}

function writeItemArtMap(map: Record<string, string>): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ITEM_ART_KEY, JSON.stringify(map));
    }
  } catch (err) {
    console.error('[InventoryView] Failed to write item art map:', err);
  }
}

export function InventoryView() {
  const characters = useCharacterStore((s) => s.characters);
  const activeCharacterId = useCharacterStore((s) => s.activeCharacterId);
  const upsertCharacter = useCharacterStore((s) => s.upsertCharacter);
  const toggleEquipItem = useCharacterStore((s) => s.toggleEquipItem);
  const toggleAttuneItem = useCharacterStore((s) => s.toggleAttuneItem);
  const packs = useHomebrewStore((s) => s.packs);
  const setActiveView = useUiStore((s) => s.setActiveView);

  const character = useMemo(
    () => characters.find((c) => c.id === activeCharacterId) ?? null,
    [characters, activeCharacterId],
  );
  const stats = useMemo(() => (character ? resolveCharacterStats(character) : null), [character]);
  const catalogItems = useMemo(() => resolveItemCatalog(packs), [packs]);

  const [artMap, setArtMap] = useState<Record<string, string>>(() => readItemArtMap());
  const [uploadItemId, setUploadItemId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedItemId, setSelectedItemId] = useState(() => catalogItems[0]?.id ?? '');

  if (!character || !stats) {
    return (
      <Card title="Inventory & Equipment">
        <p className="tc-inventory__muted">Select or create a character to manage equipment.</p>
      </Card>
    );
  }

  const totalWeight = character.inventory.reduce((sum, item) => sum + item.weightLb * item.quantity, 0);
  const attunedCount = character.inventory.filter((item) => item.attuned).length;

  const handleAddCatalogItem = () => {
    const template = catalogItems.find((i) => i.id === selectedItemId) ?? catalogItems[0];
    if (!template) return;
    const { source: _source, packId: _packId, packName: _packName, ...item } = template;
    const itemId = `${item.id}-${Date.now().toString(36)}`;
    upsertCharacter({
      ...character,
      inventory: [...character.inventory, { ...item, id: itemId }],
    });
  };

  const handleRemoveItem = async (itemId: string) => {
    const existingArt = artMap[itemId];
    if (existingArt) {
      await deleteMediaAsset(existingArt);
      const next = { ...artMap };
      delete next[itemId];
      setArtMap(next);
      writeItemArtMap(next);
    }
    upsertCharacter({ ...character, inventory: character.inventory.filter((i) => i.id !== itemId) });
  };

  const handleArtUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !uploadItemId) return;
    const savedKey = await saveMediaAsset(file, 'icon');
    if (!savedKey) return;
    if (artMap[uploadItemId]) await deleteMediaAsset(artMap[uploadItemId]);
    const next = { ...artMap, [uploadItemId]: savedKey };
    setArtMap(next);
    writeItemArtMap(next);
    setUploadItemId(null);
  };

  return (
    <div className="tc-inventory">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="tc-inventory__file-input"
        onChange={handleArtUpload}
      />

      <header className="tc-inventory__header">
        <div>
          <h2>Inventory &amp; Equipment</h2>
          <p className="tc-inventory__muted">
            Equipping and attuning items automatically applies their modifiers to your active stats.
          </p>
        </div>
        <div className="tc-inventory__actions">
          <StatChip label="AC" value={stats.ac} />
          <StatChip label="Attuned" value={`${attunedCount}/3`} />
          <StatChip label="Weight" value={`${totalWeight.toFixed(1)} lb`} />
        </div>
      </header>

      <Card title="Equipment List">
        <div className="tc-inventory__stack">
          <div className="tc-inventory__actions">
            <select
              aria-label="Catalog equipment to add"
              className="tc-inventory__select"
              style={{ flex: 1 }}
              value={selectedItemId}
              onChange={(e) => setSelectedItemId(e.target.value)}
            >
              {catalogItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.kind} • {item.source === 'homebrew' ? `Homebrew: ${item.packName ?? 'Pack'}` : 'SRD'})
                </option>
              ))}
            </select>
            <Button size="sm" variant="primary" onClick={handleAddCatalogItem}>
              <Plus size={14} aria-hidden="true" />
              <span>Add Item</span>
            </Button>
          </div>

          {character.inventory.length === 0 ? (
            <p className="tc-inventory__muted">Inventory is empty.</p>
          ) : (
            character.inventory.map((item) => (
              <div key={item.id} className="tc-inventory__row">
                <div className="tc-inventory__item-main">
                  <div className="tc-inventory__art-box">
                    <MediaImage
                      src={artMap[item.id] ?? null}
                      alt={`${item.name} art`}
                      fallbackSize={18}
                      className="tc-inventory__art-img"
                    />
                  </div>
                  <div>
                    <div className="tc-inventory__actions">
                      <strong>{item.name}</strong>
                      <Badge tone="primary">{item.kind}</Badge>
                      {item.weaponMastery && <Badge tone="success">{item.weaponMastery}</Badge>}
                      {item.modifiers.length > 0 && (
                        <Badge tone="warning">{item.modifiers.length} mod(s)</Badge>
                      )}
                    </div>
                    <p className="tc-inventory__muted">
                      Qty {item.quantity} • {item.weightLb} lb
                      {item.armorClassBase !== undefined ? ` • AC ${item.armorClassBase}` : ''}
                      {item.damageDice ? ` • ${item.damageDice} ${item.damageType ?? ''}` : ''}
                      {item.notes ? ` • ${item.notes}` : ''}
                    </p>
                  </div>
                </div>
                <div className="tc-inventory__actions">
                  <Button
                    size="sm"
                    variant={item.equipped ? 'primary' : 'ghost'}
                    onClick={() => toggleEquipItem(item.id)}
                  >
                    <Shield size={14} aria-hidden="true" />
                    <span>{item.equipped ? 'Equipped' : 'Equip'}</span>
                  </Button>
                  {item.requiresAttunement && (
                    <Button
                      size="sm"
                      variant={item.attuned ? 'secondary' : 'ghost'}
                      onClick={() => toggleAttuneItem(item.id)}
                      disabled={!item.attuned && attunedCount >= 3}
                    >
                      <Sparkles size={14} aria-hidden="true" />
                      <span>{item.attuned ? 'Attuned' : 'Attune'}</span>
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setUploadItemId(item.id);
                      fileInputRef.current?.click();
                    }}
                    aria-label={`Upload art for ${item.name}`}
                  >
                    <Upload size={14} aria-hidden="true" />
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => handleRemoveItem(item.id)}
                    aria-label={`Remove item ${item.name}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <div className="tc-inventory__grid">
        <Card title="Custom & Homebrew Items">
          <div className="tc-inventory__stack">
            <p className="tc-inventory__muted">
              Author custom weapons, armor, and magic items with stat modifiers in the <strong>Homebrew Workshop</strong> so they appear automatically in your equipment picker.
            </p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setActiveView('homebrew')}
              style={{ alignSelf: 'flex-start' }}
            >
              <Hammer size={14} aria-hidden="true" />
              <span>Open Homebrew Workshop</span>
            </Button>
          </div>
        </Card>

        <Card title="Currency">
          <div className="tc-inventory__currency">
            {(['pp', 'gp', 'ep', 'sp', 'cp'] as const).map((coin) => (
              <div key={coin} className="tc-inventory__stack" style={{ gap: 4 }}>
                <span className="tc-inventory__label">{coin.toUpperCase()}</span>
                <NumberSpinner
                  ariaLabel={`${coin.toUpperCase()} amount`}
                  min={0}
                  max={999999}
                  value={character.currency[coin]}
                  onChange={(val) =>
                    upsertCharacter({
                      ...character,
                      currency: {
                        ...character.currency,
                        [coin]: val,
                      },
                    })
                  }
                />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
