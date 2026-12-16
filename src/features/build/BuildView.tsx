import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Plus, Trash2, Upload, UserPlus, X } from 'lucide-react';
import { Badge, Button, Card, MediaImage, StatChip } from '@/components/ui';
import { createClassResourcePools, SRD_CLASSES, SRD_CLASS_MAP, SRD_WEAPON_MASTERIES } from '@/data';
import { useCharacterStore } from '@/store/useCharacterStore';
import type { AbilityKey, Character, ClassLevel, FeatCategory } from '@/types';
import { buildBackgroundAsiBonuses, type BackgroundAsiChoice } from '@/utils/adapter2014';
import { deleteMediaAsset, saveMediaAsset } from '@/utils/mediaStorage';
import { parseModifierRules } from '@/utils/modifierParser';
import { ABILITY_KEYS, resolveCharacterStats } from '@/utils/statResolver';
import '@/features/build/build.css';

const PORTRAIT_KEY = 'tomecraft-character-portraits';
const FEAT_CATEGORIES: ReadonlyArray<{ value: FeatCategory; label: string }> = [
  { value: 'origin', label: 'Origin' },
  { value: 'general', label: 'General' },
  { value: 'fighting-style', label: 'Fighting Style' },
  { value: 'epic-boon', label: 'Epic Boon' },
];

function readMap(): Record<string, string> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(PORTRAIT_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch (err) {
    console.error('[BuildView] Failed to read portrait map:', err);
    return {};
  }
}

function writeMap(map: Record<string, string>): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(PORTRAIT_KEY, JSON.stringify(map));
  } catch (err) {
    console.error('[BuildView] Failed to write portrait map:', err);
  }
}

function createBlankCharacter(): Character {
  return {
    id: `char-${Date.now().toString(36)}`,
    name: 'New Adventurer',
    species: 'Human',
    background: 'Wayfarer',
    classes: [{ classId: 'fighter', className: 'Fighter', level: 1, hitDie: 10, hitDiceUsed: 0 }],
    baseAbilities: { str: 15, dex: 14, con: 13, int: 10, wis: 12, cha: 8 },
    abilityBonuses: { str: 2, dex: 1, con: 0, int: 0, wis: 0, cha: 0 },
    hp: { current: 12, max: 12, temp: 0 },
    deathSaves: { successes: 0, failures: 0 },
    heroicInspiration: true,
    exhaustion: 0,
    conditions: [],
    proficientSkills: ['athletics', 'perception'],
    expertiseSkills: [],
    savingThrowProficiencies: ['str', 'con'],
    weaponMasteries: ['sap'],
    feats: [],
    resources: createClassResourcePools('fighter'),
    spellSlots: [],
    spells: [],
    inventory: [],
    currency: { cp: 0, sp: 0, ep: 0, gp: 50, pp: 0 },
    customModifiers: [],
    notes: '',
    updatedAt: new Date().toISOString(),
  };
}

export function BuildView() {
  const characters = useCharacterStore((s) => s.characters);
  const activeCharacterId = useCharacterStore((s) => s.activeCharacterId);
  const setActiveCharacter = useCharacterStore((s) => s.setActiveCharacter);
  const upsertCharacter = useCharacterStore((s) => s.upsertCharacter);

  const character = useMemo(
    () => characters.find((c) => c.id === activeCharacterId) ?? null,
    [characters, activeCharacterId],
  );
  const stats = useMemo(() => (character ? resolveCharacterStats(character) : null), [character]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [portraitMap, setPortraitMap] = useState<Record<string, string>>(readMap);
  const [selectedClassId, setSelectedClassId] = useState('fighter');
  const [asiMode, setAsiMode] = useState<'2-1' | '1-1-1'>('2-1');
  const [plusTwo, setPlusTwo] = useState<AbilityKey>('str');
  const [plusOne, setPlusOne] = useState<AbilityKey>('con');
  const [tripleAsi, setTripleAsi] = useState<[AbilityKey, AbilityKey, AbilityKey]>(['str', 'dex', 'con']);
  const [asiError, setAsiError] = useState<string | null>(null);
  const [featName, setFeatName] = useState('');
  const [featCategory, setFeatCategory] = useState<FeatCategory>('origin');
  const [featSource, setFeatSource] = useState('2024 Ruleset');
  const [featShorthand, setFeatShorthand] = useState('');

  if (!character || !stats) {
    return (
      <Card title="Character Builder">
        <Button variant="primary" onClick={() => upsertCharacter(createBlankCharacter())}>
          <UserPlus size={15} aria-hidden="true" />
          <span>Create Character</span>
        </Button>
      </Card>
    );
  }

  const portraitKey = portraitMap[character.id] ?? null;

  const handlePortraitUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const savedKey = await saveMediaAsset(file, 'portrait');
    if (!savedKey) return;
    if (portraitKey) await deleteMediaAsset(portraitKey);
    const next = { ...portraitMap, [character.id]: savedKey };
    setPortraitMap(next);
    writeMap(next);
  };

  const handleClearPortrait = async () => {
    if (!portraitKey) return;
    await deleteMediaAsset(portraitKey);
    const next = { ...portraitMap };
    delete next[character.id];
    setPortraitMap(next);
    writeMap(next);
  };

  const handleAddClass = () => {
    const tpl = SRD_CLASS_MAP[selectedClassId];
    if (!tpl || character.classes.some((c) => c.classId === tpl.id)) return;
    const existingIds = new Set(character.resources.map((r) => r.id));
    const addedRes = createClassResourcePools(tpl.id).filter((r) => !existingIds.has(r.id));
    upsertCharacter({
      ...character,
      classes: [...character.classes, { classId: tpl.id, className: tpl.name, level: 1, hitDie: tpl.hitDie, hitDiceUsed: 0 }],
      resources: [...character.resources, ...addedRes],
    });
  };

  const handleUpdateClass = (classId: string, patch: Partial<ClassLevel>) => {
    upsertCharacter({
      ...character,
      classes: character.classes.map((cls) => (cls.classId === classId ? { ...cls, ...patch } : cls)),
    });
  };

  const handleApplyBackgroundAsi = () => {
    try {
      const choice: BackgroundAsiChoice =
        asiMode === '2-1' ? { mode: '2-1', plusTwo, plusOne } : { mode: '1-1-1', abilities: tripleAsi };
      const abilityBonuses = buildBackgroundAsiBonuses(choice);
      setAsiError(null);
      upsertCharacter({ ...character, abilityBonuses });
    } catch (err) {
      setAsiError(err instanceof Error ? err.message : 'Invalid Background ASI selection.');
    }
  };

  const handleAddFeat = () => {
    const name = featName.trim();
    if (!name) return;
    const id = `feat-${Date.now().toString(36)}`;
    const parsed = featShorthand.trim() ? parseModifierRules(featShorthand, { sourceId: id, sourceLabel: name }) : { modifiers: [] };
    upsertCharacter({
      ...character,
      feats: [...character.feats, { id, name, category: featCategory, sourceLabel: featSource.trim() || '2024 Feat', modifiers: parsed.modifiers }],
    });
    setFeatName('');
    setFeatShorthand('');
  };

  return (
    <div className="tc-build">
      <header className="tc-build__header">
        <div className="tc-build__title-group">
          <div className="tc-build__portrait-box">
            <MediaImage src={portraitKey} alt={`${character.name} portrait`} className="tc-build__portrait-img" />
          </div>
          <div>
            <h2>Character Builder (2024 Rules)</h2>
            <p className="tc-build__muted">Level {stats.totalLevel} • PB +{stats.proficiencyBonus} • AC {stats.ac} • Max HP {stats.maxHp}</p>
          </div>
        </div>
        <div className="tc-build__actions">
          <select aria-label="Active character" className="tc-build__select" style={{ width: 'auto', minWidth: 160 }} value={character.id} onChange={(e) => setActiveCharacter(e.target.value)}>
            {characters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <Button size="sm" variant="secondary" onClick={() => { const c = createBlankCharacter(); upsertCharacter(c); setActiveCharacter(c.id); }}>
            <UserPlus size={14} aria-hidden="true" /><span>New</span>
          </Button>
          <input ref={fileInputRef} type="file" accept="image/*" className="tc-build__file-input" onChange={handlePortraitUpload} />
          <Button size="sm" onClick={() => fileInputRef.current?.click()}><Upload size={14} aria-hidden="true" /><span>Portrait</span></Button>
          {portraitKey && <Button size="sm" variant="ghost" onClick={handleClearPortrait} aria-label="Clear portrait"><X size={14} aria-hidden="true" /></Button>}
        </div>
      </header>

      <div className="tc-build__grid">
        <Card title="Identity & Vitals">
          <div className="tc-build__field-grid">
            <label className="tc-build__field">
              <span className="tc-build__label">Name</span>
              <input className="tc-build__input" value={character.name} onChange={(e) => upsertCharacter({ ...character, name: e.target.value })} />
            </label>
            <label className="tc-build__field">
              <span className="tc-build__label">Species</span>
              <input className="tc-build__input" value={character.species} onChange={(e) => upsertCharacter({ ...character, species: e.target.value })} />
            </label>
            <label className="tc-build__field">
              <span className="tc-build__label">Background</span>
              <input className="tc-build__input" value={character.background} onChange={(e) => upsertCharacter({ ...character, background: e.target.value })} />
            </label>
            <label className="tc-build__field">
              <span className="tc-build__label">Base Max HP</span>
              <input
                type="number"
                min={1}
                className="tc-build__input"
                value={character.hp.max}
                onChange={(e) => {
                  const max = Math.max(1, Number.parseInt(e.target.value, 10) || 1);
                  upsertCharacter({ ...character, hp: { ...character.hp, max, current: Math.min(character.hp.current, max) } });
                }}
              />
            </label>
          </div>
        </Card>

        <Card title="2024 Classes & Levels">
          <div className="tc-build__list">
            {character.classes.map((cls) => (
              <div key={cls.classId} className="tc-build__row">
                <div className="tc-build__row-info">
                  <strong>{cls.className}</strong>
                  <Badge tone="primary">d{cls.hitDie}</Badge>
                </div>
                <div className="tc-build__actions">
                  <input aria-label={`${cls.className} subclass`} placeholder="Subclass" className="tc-build__input" style={{ width: 120 }} value={cls.subclassName ?? ''} onChange={(e) => handleUpdateClass(cls.classId, { subclassName: e.target.value || undefined })} />
                  <input aria-label={`${cls.className} level`} type="number" min={1} max={20} className="tc-build__input" style={{ width: 64 }} value={cls.level} onChange={(e) => handleUpdateClass(cls.classId, { level: Math.min(20, Math.max(1, Number.parseInt(e.target.value, 10) || 1)) })} />
                  {character.classes.length > 1 && (
                    <Button size="sm" variant="danger" onClick={() => upsertCharacter({ ...character, classes: character.classes.filter((c) => c.classId !== cls.classId) })} aria-label={`Remove ${cls.className}`}>
                      <Trash2 size={14} aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
            <div className="tc-build__actions">
              <select aria-label="Add class" className="tc-build__select" style={{ width: 'auto', flex: 1 }} value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}>
                {SRD_CLASSES.map((c) => <option key={c.id} value={c.id}>{c.name} (d{c.hitDie})</option>)}
              </select>
              <Button size="sm" variant="primary" onClick={handleAddClass}><Plus size={14} aria-hidden="true" /><span>Add Class</span></Button>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Base Abilities & 2024 Background ASIs">
        <div className="tc-build__abilities">
          {ABILITY_KEYS.map((key) => {
            const resolved = stats.abilities[key];
            const bgBonus = character.abilityBonuses[key];
            return (
              <div key={key} className="tc-build__ability-card">
                <span className="tc-build__label">{key.toUpperCase()}</span>
                <input
                  aria-label={`Base ${key.toUpperCase()}`}
                  type="number"
                  min={1}
                  max={30}
                  className="tc-build__input"
                  value={character.baseAbilities[key]}
                  onChange={(e) => upsertCharacter({ ...character, baseAbilities: { ...character.baseAbilities, [key]: Math.min(30, Math.max(1, Number.parseInt(e.target.value, 10) || 10)) } })}
                />
                <span className="tc-build__ability-total">{resolved.score} ({resolved.modifier >= 0 ? `+${resolved.modifier}` : resolved.modifier})</span>
                {bgBonus > 0 && <Badge tone="primary">BG +{bgBonus}</Badge>}
              </div>
            );
          })}
        </div>

        <div className="tc-build__row" style={{ marginTop: 12 }}>
          <div className="tc-build__actions">
            <Button size="sm" variant={asiMode === '2-1' ? 'primary' : 'ghost'} onClick={() => setAsiMode('2-1')}>+2 / +1</Button>
            <Button size="sm" variant={asiMode === '1-1-1' ? 'primary' : 'ghost'} onClick={() => setAsiMode('1-1-1')}>+1 / +1 / +1</Button>
            {asiMode === '2-1' ? (
              <>
                <select aria-label="Background +2 ability" className="tc-build__select" style={{ width: 'auto' }} value={plusTwo} onChange={(e) => setPlusTwo(e.target.value as AbilityKey)}>
                  {ABILITY_KEYS.map((k) => <option key={k} value={k}>+2 {k.toUpperCase()}</option>)}
                </select>
                <select aria-label="Background +1 ability" className="tc-build__select" style={{ width: 'auto' }} value={plusOne} onChange={(e) => setPlusOne(e.target.value as AbilityKey)}>
                  {ABILITY_KEYS.map((k) => <option key={k} value={k}>+1 {k.toUpperCase()}</option>)}
                </select>
              </>
            ) : (
              ([0, 1, 2] as const).map((idx) => (
                <select
                  key={idx}
                  aria-label={`Background +1 ability ${idx + 1}`}
                  className="tc-build__select"
                  style={{ width: 'auto' }}
                  value={tripleAsi[idx]}
                  onChange={(e) => {
                    const next = [...tripleAsi] as [AbilityKey, AbilityKey, AbilityKey];
                    next[idx] = e.target.value as AbilityKey;
                    setTripleAsi(next);
                  }}
                >
                  {ABILITY_KEYS.map((k) => <option key={k} value={k}>+1 {k.toUpperCase()}</option>)}
                </select>
              ))
            )}
          </div>
          <Button size="sm" variant="secondary" onClick={handleApplyBackgroundAsi}>Apply Background ASI</Button>
        </div>
        {asiError && <p className="tc-build__error">{asiError}</p>}
      </Card>

      <div className="tc-build__grid">
        <Card title="2024 Feats (Origin / General / Fighting Style / Epic Boon)">
          <div className="tc-build__list">
            {character.feats.map((feat) => (
              <div key={feat.id} className="tc-build__row">
                <div className="tc-build__row-info">
                  <strong>{feat.name}</strong>
                  <Badge tone="primary">{feat.category}</Badge>
                  <span className="tc-build__muted">{feat.sourceLabel}</span>
                </div>
                <Button size="sm" variant="ghost" onClick={() => upsertCharacter({ ...character, feats: character.feats.filter((f) => f.id !== feat.id) })} aria-label={`Remove feat ${feat.name}`}>
                  <Trash2 size={14} aria-hidden="true" />
                </Button>
              </div>
            ))}
            <div className="tc-build__field-grid">
              <input aria-label="Feat name" placeholder="Feat name (e.g. Alert)" className="tc-build__input" value={featName} onChange={(e) => setFeatName(e.target.value)} />
              <select aria-label="Feat category" className="tc-build__select" value={featCategory} onChange={(e) => setFeatCategory(e.target.value as FeatCategory)}>
                {FEAT_CATEGORIES.map((cat) => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
              </select>
              <input aria-label="Feat source" placeholder="Source label" className="tc-build__input" value={featSource} onChange={(e) => setFeatSource(e.target.value)} />
              <input aria-label="Feat modifiers shorthand" placeholder="Optional: +3 initiative" className="tc-build__input" value={featShorthand} onChange={(e) => setFeatShorthand(e.target.value)} />
            </div>
            <Button size="sm" variant="primary" onClick={handleAddFeat} style={{ alignSelf: 'flex-start' }}><Plus size={14} aria-hidden="true" /><span>Add Feat</span></Button>
          </div>
        </Card>

        <Card title="Weapon Masteries & Saving Throws">
          <div className="tc-build__list">
            <span className="tc-build__label">2024 Weapon Masteries</span>
            <div className="tc-build__pills">
              {SRD_WEAPON_MASTERIES.map((m) => {
                const active = character.weaponMasteries.includes(m.id);
                return (
                  <Button
                    key={m.id}
                    size="sm"
                    variant={active ? 'primary' : 'ghost'}
                    title={m.summary}
                    onClick={() => upsertCharacter({ ...character, weaponMasteries: active ? character.weaponMasteries.filter((x) => x !== m.id) : [...character.weaponMasteries, m.id] })}
                  >
                    {m.name}
                  </Button>
                );
              })}
            </div>
            <span className="tc-build__label" style={{ marginTop: 8 }}>Saving Throw Proficiencies</span>
            <div className="tc-build__pills">
              {ABILITY_KEYS.map((key) => {
                const active = character.savingThrowProficiencies.includes(key);
                return (
                  <StatChip
                    key={key}
                    label={key.toUpperCase()}
                    value={stats.saves[key] >= 0 ? `+${stats.saves[key]}` : stats.saves[key]}
                    sublabel={active ? 'Proficient' : 'Base'}
                    onInspect={() => upsertCharacter({ ...character, savingThrowProficiencies: active ? character.savingThrowProficiencies.filter((k) => k !== key) : [...character.savingThrowProficiencies, key] })}
                  />
                );
              })}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
