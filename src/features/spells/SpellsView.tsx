import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Flame, Hammer, Lock, Minus, Plus, RefreshCw, Trash2, Upload } from 'lucide-react';
import { Badge, Button, Card, MediaImage, NumberSpinner, StatChip } from '@/components/ui';
import { computeSpellSlotPools } from '@/features/build/levelUpUtils';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useHomebrewStore } from '@/store/useHomebrewStore';
import { useUiStore } from '@/store/useUiStore';
import type { Spell, SpellSlotPool } from '@/types';
import { resolveSpellCatalog } from '@/utils/catalogResolver';
import { deleteMediaAsset, saveMediaAsset } from '@/utils/mediaStorage';
import { resolveCharacterStats } from '@/utils/statResolver';
import '@/features/spells/spells.css';

const SPELL_ICONS_KEY = 'tomecraft-spell-icons';
const SPELL_LEVELS: ReadonlyArray<SpellSlotPool['level']> = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function readMap(): Record<string, string> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(SPELL_ICONS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch (err) {
    console.error('[SpellsView] Failed to read spell icon map:', err);
    return {};
  }
}

function writeMap(map: Record<string, string>): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(SPELL_ICONS_KEY, JSON.stringify(map));
  } catch (err) {
    console.error('[SpellsView] Failed to write spell icon map:', err);
  }
}

export function SpellsView() {
  const characters = useCharacterStore((s) => s.characters);
  const activeCharacterId = useCharacterStore((s) => s.activeCharacterId);
  const upsertCharacter = useCharacterStore((s) => s.upsertCharacter);
  const spendSpellSlot = useCharacterStore((s) => s.spendSpellSlot);
  const restoreSpellSlot = useCharacterStore((s) => s.restoreSpellSlot);
  const setConcentratingOn = useCharacterStore((s) => s.setConcentratingOn);
  const packs = useHomebrewStore((s) => s.packs);
  const setActiveView = useUiStore((s) => s.setActiveView);

  const character = useMemo(() => characters.find((c) => c.id === activeCharacterId) ?? null, [characters, activeCharacterId]);
  const stats = useMemo(() => (character ? resolveCharacterStats(character) : null), [character]);
  const catalogSpells = useMemo(() => resolveSpellCatalog(packs), [packs]);

  const [iconMap, setIconMap] = useState<Record<string, string>>(readMap);
  const [uploadSpellId, setUploadSpellId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [slotLevel, setSlotLevel] = useState<SpellSlotPool['level']>(1);
  const [slotMax, setSlotMax] = useState(2);
  const [slotIsPact, setSlotIsPact] = useState(false);

  const [selectedSpellId, setSelectedSpellId] = useState(() => catalogSpells[0]?.id ?? '');

  if (!character || !stats) {
    return (
      <Card title="Spellbook">
        <p className="tc-spells__muted">Select or create a character to manage spells and slots.</p>
      </Card>
    );
  }

  const handleUpsertSlotPool = () => {
    const max = Math.max(1, slotMax);
    const nextPool: SpellSlotPool = { level: slotLevel, current: max, max, resetOn: slotIsPact ? 'short-rest' : 'long-rest', isPactMagic: slotIsPact || undefined };
    const exists = character.spellSlots.some((s) => s.level === slotLevel && Boolean(s.isPactMagic) === slotIsPact);
    const spellSlots = exists
      ? character.spellSlots.map((s) => (s.level === slotLevel && Boolean(s.isPactMagic) === slotIsPact ? nextPool : s))
      : [...character.spellSlots, nextPool].sort((a, b) => a.level - b.level);
    upsertCharacter({ ...character, spellSlots });
  };

  const handleToggleSlotOverride = () => {
    const nextOverride = !character.spellSlotsManualOverride;
    const nextSlots = nextOverride
      ? character.spellSlots
      : computeSpellSlotPools(character.classes, character.spellSlots);
    upsertCharacter({
      ...character,
      spellSlotsManualOverride: nextOverride || undefined,
      spellSlots: nextSlots,
    });
  };

  const handleSyncSlotsFromClasses = () => {
    upsertCharacter({
      ...character,
      spellSlotsManualOverride: undefined,
      spellSlots: computeSpellSlotPools(character.classes, character.spellSlots),
    });
  };

  const handleAddCatalogSpell = () => {
    const tpl = catalogSpells.find((s) => s.id === selectedSpellId) ?? catalogSpells[0];
    if (!tpl || character.spells.some((s) => s.id === tpl.id)) return;
    const { source: _source, packId: _packId, packName: _packName, ...spell } = tpl;
    upsertCharacter({ ...character, spells: [...character.spells, { ...spell }] });
  };

  const handleToggleSpellFlag = (spellId: string, flag: 'prepared' | 'alwaysPrepared') => {
    upsertCharacter({
      ...character,
      spells: character.spells.map((s) => {
        if (s.id !== spellId) return s;
        if (flag === 'alwaysPrepared') {
          const nextAlways = !s.alwaysPrepared;
          return { ...s, alwaysPrepared: nextAlways || undefined, prepared: nextAlways ? true : s.prepared };
        }
        return { ...s, prepared: !s.prepared };
      }),
    });
  };

  const handleRemoveSpell = async (spellId: string) => {
    if (iconMap[spellId]) {
      await deleteMediaAsset(iconMap[spellId]);
      const next = { ...iconMap };
      delete next[spellId];
      setIconMap(next);
      writeMap(next);
    }
    upsertCharacter({ ...character, spells: character.spells.filter((s) => s.id !== spellId) });
  };

  const handleIconUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !uploadSpellId) return;
    const savedKey = await saveMediaAsset(file, 'icon');
    if (!savedKey) return;
    if (iconMap[uploadSpellId]) await deleteMediaAsset(iconMap[uploadSpellId]);
    const next = { ...iconMap, [uploadSpellId]: savedKey };
    setIconMap(next);
    writeMap(next);
    setUploadSpellId(null);
  };

  const orderedSlots = [...character.spellSlots.filter((s) => !s.isPactMagic), ...character.spellSlots.filter((s) => s.isPactMagic)];

  return (
    <div className="tc-spells">
      <input ref={fileInputRef} type="file" accept="image/*" className="tc-spells__file-input" onChange={handleIconUpload} />

      <header className="tc-spells__header">
        <div>
          <h2>Spellbook &amp; Slots</h2>
          <p className="tc-spells__muted">
            {character.name} • {character.spells.filter((s) => s.prepared || s.alwaysPrepared).length} prepared / granted spells
          </p>
        </div>
        <div className="tc-spells__actions">
          <StatChip label="Spell Save DC" value={stats.spellSaveDc} />
          <StatChip label="Spell Attack" value={stats.spellAttackBonus >= 0 ? `+${stats.spellAttackBonus}` : stats.spellAttackBonus} />
          {character.concentratingOn && (
            <Button size="sm" variant="danger" onClick={() => setConcentratingOn(undefined)}>
              <Flame size={14} aria-hidden="true" /><span>Concentrating: {character.concentratingOn} (Drop)</span>
            </Button>
          )}
        </div>
      </header>

      <Card title="Standard Spell Slots & Pact Magic">
        <div className="tc-spells__stack">
          <div className="tc-spells__actions" style={{ justifyContent: 'space-between' }}>
            <div className="tc-spells__actions">
              <select aria-label="Spell slot level" className="tc-spells__select" style={{ width: 'auto' }} value={slotLevel} onChange={(e) => setSlotLevel(Number.parseInt(e.target.value, 10) as SpellSlotPool['level'])}>
                {SPELL_LEVELS.map((lvl) => <option key={lvl} value={lvl}>Level {lvl}</option>)}
              </select>
              <NumberSpinner ariaLabel="Max spell slots" min={1} max={9} value={slotMax} onChange={setSlotMax} />
              <Button size="sm" variant={slotIsPact ? 'primary' : 'ghost'} onClick={() => setSlotIsPact((p) => !p)}>
                {slotIsPact ? 'Pact Slot (Short Rest)' : 'Standard Slot (Long Rest)'}
              </Button>
              <Button size="sm" variant="secondary" onClick={handleUpsertSlotPool}><Plus size={14} aria-hidden="true" /><span>Set Slot Pool</span></Button>
            </div>
            <div className="tc-spells__actions">
              <Button
                size="sm"
                variant={character.spellSlotsManualOverride ? 'secondary' : 'ghost'}
                onClick={handleToggleSlotOverride}
                title="Toggle between automatic 2024 class spell slot calculation and manual slot editing"
              >
                <Lock size={14} aria-hidden="true" />
                <span>{character.spellSlotsManualOverride ? 'Manual Override' : 'Auto-Sync (2024)'}</span>
              </Button>
              {character.classes.length > 0 && (
                <Button size="sm" variant="ghost" onClick={handleSyncSlotsFromClasses}>
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>Sync from Classes</span>
                </Button>
              )}
            </div>
          </div>

          <div className="tc-spells__slot-grid">
            {orderedSlots.map((slot) => (
              <div key={`${slot.level}-${slot.isPactMagic ? 'pact' : 'std'}`} className="tc-spells__slot-card">
                <div className="tc-spells__actions" style={{ justifyContent: 'space-between' }}>
                  <strong>Level {slot.level}</strong>
                  <Badge tone={slot.isPactMagic ? 'warning' : 'primary'}>{slot.isPactMagic ? 'Pact' : 'Standard'}</Badge>
                </div>
                <div className="tc-spells__actions" style={{ justifyContent: 'space-between' }}>
                  <span>{slot.current} / {slot.max}</span>
                  <div className="tc-spells__actions">
                    <Button size="sm" onClick={() => spendSpellSlot(slot.level)} disabled={slot.current <= 0} aria-label={`Spend level ${slot.level} slot`}><Minus size={14} aria-hidden="true" /></Button>
                    <Button size="sm" onClick={() => restoreSpellSlot(slot.level)} disabled={slot.current >= slot.max} aria-label={`Restore level ${slot.level} slot`}><Plus size={14} aria-hidden="true" /></Button>
                  </div>
                </div>
              </div>
            ))}
            {character.spellSlots.length === 0 && <p className="tc-spells__muted">No spell slots configured yet.</p>}
          </div>
        </div>
      </Card>

      <div className="tc-spells__grid">
        <Card title="Known, Prepared & Granted Spells">
          <div className="tc-spells__stack">
            <div className="tc-spells__actions">
              <select aria-label="Catalog spell to add" className="tc-spells__select" style={{ flex: 1 }} value={selectedSpellId} onChange={(e) => setSelectedSpellId(e.target.value)}>
                {catalogSpells.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.level === 0 ? 'Cantrip' : `Lvl ${s.level}`} • {s.source === 'homebrew' ? `Homebrew: ${s.packName ?? 'Pack'}` : 'SRD'})
                  </option>
                ))}
              </select>
              <Button size="sm" variant="primary" onClick={handleAddCatalogSpell}><Plus size={14} aria-hidden="true" /><span>Add Spell</span></Button>
            </div>

            {character.spells.length === 0 ? (
              <p className="tc-spells__muted">No spells in spellbook yet.</p>
            ) : (
              character.spells.map((spell) => (
                <div key={spell.id} className="tc-spells__row">
                  <div className="tc-spells__spell-main">
                    <div className="tc-spells__icon-box">
                      <MediaImage src={iconMap[spell.id] ?? null} alt={`${spell.name} icon`} fallbackSize={18} className="tc-spells__icon-img" />
                    </div>
                    <div>
                      <div className="tc-spells__actions">
                        <strong>{spell.name}</strong>
                        <Badge tone="primary">{spell.level === 0 ? 'Cantrip' : `Lvl ${spell.level}`}</Badge>
                        {spell.concentration && <Badge tone="warning">Concentration</Badge>}
                        {spell.ritual && <Badge tone="success">Ritual</Badge>}
                        {spell.alwaysPrepared && <Badge tone="primary">Always Prepared / Granted</Badge>}
                      </div>
                      <p className="tc-spells__muted">{spell.school} • {spell.castingTime} • {spell.range}</p>
                    </div>
                  </div>
                  <div className="tc-spells__actions">
                    <Button size="sm" variant={spell.prepared ? 'primary' : 'ghost'} onClick={() => handleToggleSpellFlag(spell.id, 'prepared')}>
                      {spell.prepared ? 'Prepared' : 'Prepare'}
                    </Button>
                    <Button size="sm" variant={spell.alwaysPrepared ? 'secondary' : 'ghost'} onClick={() => handleToggleSpellFlag(spell.id, 'alwaysPrepared')}>
                      Granted
                    </Button>
                    {spell.concentration && (
                      <Button size="sm" variant={character.concentratingOn === spell.name ? 'danger' : 'ghost'} onClick={() => setConcentratingOn(character.concentratingOn === spell.name ? undefined : spell.name)}>
                        Conc
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => { setUploadSpellId(spell.id); fileInputRef.current?.click(); }} aria-label={`Upload icon for ${spell.name}`}>
                      <Upload size={14} aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleRemoveSpell(spell.id)} aria-label={`Remove spell ${spell.name}`}>
                      <Trash2 size={14} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card title="Custom & Homebrew Spells">
          <div className="tc-spells__stack">
            <p className="tc-spells__muted">
              Author custom spells in the <strong>Homebrew Workshop</strong> so they persist across characters and appear automatically in your spell picker.
            </p>
            <Button size="sm" variant="secondary" onClick={() => setActiveView('homebrew')} style={{ alignSelf: 'flex-start' }}>
              <Hammer size={14} aria-hidden="true" /><span>Open Homebrew Workshop</span>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
