import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Backpack, Plus, Shield, Sparkles, Trash2, Upload } from 'lucide-react';
import { Badge, Button, Card, MediaImage, StatChip } from '@/components/ui';
import { SRD_EQUIPMENT, SRD_WEAPON_MASTERIES } from '@/data';
import { useCharacterStore } from '@/store/useCharacterStore';
import type { Item, ItemKind, WeaponMastery } from '@/types';
import { deleteMediaAsset, saveMediaAsset } from '@/utils/mediaStorage';
import { parseModifierRules } from '@/utils/modifierParser';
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

  const character = useMemo(
    () => characters.find((c) => c.id === activeCharacterId) ?? null,
    [characters, activeCharacterId],
  );
  const stats = useMemo(() => (character ? resolveCharacterStats(character) : null), [character]);

  const [artMap, setArtMap] = useState<Record<string, string>>(() => readItemArtMap());
  const [uploadItemId, setUploadItemId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [srdItemId, setSrdItemId] = useState(SRD_EQUIPMENT[0]?.id ?? '');
  const [itemName, setItemName] = useState('');
  const [itemKind, setItemKind] = useState<ItemKind>('wondrous');
  const [itemWeight, setItemWeight] = useState('1');
  const [itemAc, setItemAc] = useState('');
  const [itemDamage, setItemDamage] = useState('');
  const [itemMastery, setItemMastery] = useState<WeaponMastery | ''>('');
  const [itemAttune, setItemAttune] = useState(false);
  const [itemModifiers, setItemModifiers] = useState('');
  const [itemNotes, setItemNotes] = useState('');

  if (!character || !stats) {
    return (
      <Card title="Inventory & Equipment">
        <p className="tc-inventory__muted">Select or create a character to manage equipment.</p>
      </Card>
    );
  }

  const totalWeight = character.inventory.reduce((sum, item) => sum + item.weightLb * item.quantity, 0);
  const attunedCount = character.inventory.filter((item) => item.attuned).length;

  const handleAddSrdItem = () => {
    const template = SRD_EQUIPMENT.find((i) => i.id === srdItemId);
    if (!template) return;
    const itemId = `${template.id}-${Date.now().toString(36)}`;
    upsertCharacter({
      ...character,
      inventory: [...character.inventory, { ...template, id: itemId }],
    });
  };

  const handleCreateCustomItem = () => {
    const name = itemName.trim();
    if (!name) return;
    const id = `item-${Date.now().toString(36)}`;
    const parsed = itemModifiers.trim()
      ? parseModifierRules(itemModifiers, { sourceId: id, sourceLabel: name })
      : { modifiers: [] };
    const acBase = Number.parseInt(itemAc, 10);
    const newItem: Item = {
      id,
      name,
      kind: itemKind,
      quantity: 1,
      weightLb: Math.max(0, Number.parseFloat(itemWeight) || 0),
      equipped: false,
      requiresAttunement: itemAttune,
      attuned: false,
      weaponMastery: itemKind === 'weapon' && itemMastery ? itemMastery : undefined,
      damageDice: itemKind === 'weapon' && itemDamage.trim() ? itemDamage.trim() : undefined,
      armorClassBase: (itemKind === 'armor' || itemKind === 'shield') && !Number.isNaN(acBase) ? acBase : undefined,
      modifiers: parsed.modifiers,
      notes: itemNotes.trim() || undefined,
    };
    upsertCharacter({ ...character, inventory: [...character.inventory, newItem] });
    setItemName('');
    setItemAc('');
    setItemDamage('');
    setItemModifiers('');
    setItemNotes('');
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
              aria-label="SRD equipment to add"
              className="tc-inventory__select"
              style={{ flex: 1 }}
              value={srdItemId}
              onChange={(e) => setSrdItemId(e.target.value)}
            >
              {SRD_EQUIPMENT.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.kind})
                </option>
              ))}
            </select>
            <Button size="sm" variant="primary" onClick={handleAddSrdItem}>
              <Plus size={14} aria-hidden="true" />
              <span>Add SRD Item</span>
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
        <Card title="Custom Item Creator">
          <div className="tc-inventory__stack">
            <div className="tc-inventory__field-grid">
              <input
                aria-label="Custom item name"
                placeholder="Item name (e.g. Cloak of Protection)"
                className="tc-inventory__input"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
              />
              <select
                aria-label="Custom item kind"
                className="tc-inventory__select"
                value={itemKind}
                onChange={(e) => setItemKind(e.target.value as ItemKind)}
              >
                {(['weapon', 'armor', 'shield', 'wondrous', 'consumable', 'tool', 'gear'] as const).map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <input
                aria-label="Item weight"
                type="number"
                min={0}
                step="0.5"
                placeholder="Weight (lb)"
                className="tc-inventory__input"
                value={itemWeight}
                onChange={(e) => setItemWeight(e.target.value)}
              />
              {(itemKind === 'armor' || itemKind === 'shield') && (
                <input
                  aria-label="Armor class base"
                  type="number"
                  placeholder="AC Base"
                  className="tc-inventory__input"
                  value={itemAc}
                  onChange={(e) => setItemAc(e.target.value)}
                />
              )}
              {itemKind === 'weapon' && (
                <>
                  <input
                    aria-label="Weapon damage dice"
                    placeholder="Damage (e.g. 1d8)"
                    className="tc-inventory__input"
                    value={itemDamage}
                    onChange={(e) => setItemDamage(e.target.value)}
                  />
                  <select
                    aria-label="Weapon mastery"
                    className="tc-inventory__select"
                    value={itemMastery}
                    onChange={(e) => setItemMastery(e.target.value as WeaponMastery | '')}
                  >
                    <option value="">No Mastery</option>
                    {SRD_WEAPON_MASTERIES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
            <div className="tc-inventory__actions">
              <Button size="sm" variant={itemAttune ? 'primary' : 'ghost'} onClick={() => setItemAttune((v) => !v)}>
                {itemAttune ? 'Requires Attunement' : 'No Attunement'}
              </Button>
            </div>
            <input
              aria-label="Item modifiers shorthand"
              placeholder="Modifiers shorthand (e.g. +1 ac; +1 save.con)"
              className="tc-inventory__input"
              value={itemModifiers}
              onChange={(e) => setItemModifiers(e.target.value)}
            />
            <input
              aria-label="Item notes"
              placeholder="Optional notes or granted spell/resource info"
              className="tc-inventory__input"
              value={itemNotes}
              onChange={(e) => setItemNotes(e.target.value)}
            />
            <Button size="sm" variant="primary" onClick={handleCreateCustomItem} style={{ alignSelf: 'flex-start' }}>
              <Backpack size={14} aria-hidden="true" />
              <span>Create Item</span>
            </Button>
          </div>
        </Card>

        <Card title="Currency">
          <div className="tc-inventory__currency">
            {(['pp', 'gp', 'ep', 'sp', 'cp'] as const).map((coin) => (
              <label key={coin} className="tc-inventory__stack" style={{ gap: 4 }}>
                <span className="tc-inventory__label">{coin.toUpperCase()}</span>
                <input
                  aria-label={`${coin.toUpperCase()} amount`}
                  type="number"
                  min={0}
                  className="tc-inventory__input"
                  value={character.currency[coin]}
                  onChange={(e) =>
                    upsertCharacter({
                      ...character,
                      currency: {
                        ...character.currency,
                        [coin]: Math.max(0, Number.parseInt(e.target.value, 10) || 0),
                      },
                    })
                  }
                />
              </label>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
