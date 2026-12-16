import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { SlidersHorizontal, Upload, UserPlus, X } from 'lucide-react';
import { Badge, Button, Card, MediaImage, NumberSpinner, StatChip } from '@/components/ui';
import { SRD_WEAPON_MASTERIES } from '@/data';
import { ChoiceResolverModal } from '@/features/build/ChoiceResolverModal';
import { ClassProgressionSection } from '@/features/build/ClassProgressionSection';
import { FeatPickerSection } from '@/features/build/FeatPickerSection';
import { IdentitySection } from '@/features/build/IdentitySection';
import {
  collectCharacterGrantSources,
  getPendingGrantSources,
  type GrantSource,
} from '@/features/build/grantResolverUtils';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useHomebrewStore } from '@/store/useHomebrewStore';
import type { AbilityKey } from '@/types';
import { buildBackgroundAsiBonuses, type BackgroundAsiChoice } from '@/utils/adapter2014';
import {
  resolveBackgroundCatalog,
  resolveClassCatalog,
  resolveFeatCatalog,
  resolveSpeciesCatalog,
  resolveSpellCatalog,
  resolveSubclassCatalog,
} from '@/utils/catalogResolver';
import { createBlankCharacter } from '@/utils/characterFactory';
import { deleteMediaAsset, saveMediaAsset } from '@/utils/mediaStorage';
import { ABILITY_KEYS, resolveCharacterStats } from '@/utils/statResolver';
import '@/features/build/build.css';

const PORTRAIT_KEY = 'tomecraft-character-portraits';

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

export function BuildView() {
  const characters = useCharacterStore((s) => s.characters);
  const activeCharacterId = useCharacterStore((s) => s.activeCharacterId);
  const setActiveCharacter = useCharacterStore((s) => s.setActiveCharacter);
  const upsertCharacter = useCharacterStore((s) => s.upsertCharacter);
  const packs = useHomebrewStore((s) => s.packs);

  const character = useMemo(
    () => characters.find((c) => c.id === activeCharacterId) ?? null,
    [characters, activeCharacterId],
  );
  const stats = useMemo(() => (character ? resolveCharacterStats(character) : null), [character]);

  const speciesCatalog = useMemo(() => resolveSpeciesCatalog(packs), [packs]);
  const backgroundCatalog = useMemo(() => resolveBackgroundCatalog(packs), [packs]);
  const classCatalog = useMemo(() => resolveClassCatalog(packs), [packs]);
  const subclassCatalog = useMemo(() => resolveSubclassCatalog(packs), [packs]);
  const featCatalog = useMemo(() => resolveFeatCatalog(packs), [packs]);
  const spellCatalog = useMemo(() => resolveSpellCatalog(packs), [packs]);

  const grantSources = useMemo(
    () => (character ? collectCharacterGrantSources(character, featCatalog, speciesCatalog) : []),
    [character, featCatalog, speciesCatalog],
  );
  const pendingGrants = useMemo(
    () => (character ? getPendingGrantSources(character, featCatalog, speciesCatalog) : []),
    [character, featCatalog, speciesCatalog],
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [portraitMap, setPortraitMap] = useState<Record<string, string>>(readMap);
  const [activeGrantSource, setActiveGrantSource] = useState<GrantSource | null>(null);
  const [asiMode, setAsiMode] = useState<'2-1' | '1-1-1'>('2-1');
  const [plusTwo, setPlusTwo] = useState<AbilityKey>('str');
  const [plusOne, setPlusOne] = useState<AbilityKey>('con');
  const [tripleAsi, setTripleAsi] = useState<[AbilityKey, AbilityKey, AbilityKey]>(['str', 'dex', 'con']);
  const [asiError, setAsiError] = useState<string | null>(null);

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

  const handleSyncBackgroundAsiState = (choice: BackgroundAsiChoice) => {
    setAsiError(null);
    if (choice.mode === '2-1') {
      setAsiMode('2-1');
      setPlusTwo(choice.plusTwo);
      setPlusOne(choice.plusOne);
    } else {
      setAsiMode('1-1-1');
      setTripleAsi(choice.abilities);
    }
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
            <p className="tc-build__muted">
              Level {stats.totalLevel} • PB +{stats.proficiencyBonus} • AC {stats.ac} • Max HP {stats.maxHp} • Speed {stats.speed.walk} ft.
            </p>
          </div>
        </div>
        <div className="tc-build__actions">
          <select
            aria-label="Active character"
            className="tc-build__select"
            style={{ width: 'auto', minWidth: 160 }}
            value={character.id}
            onChange={(e) => setActiveCharacter(e.target.value)}
          >
            {characters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const c = createBlankCharacter();
              upsertCharacter(c);
              setActiveCharacter(c.id);
            }}
          >
            <UserPlus size={14} aria-hidden="true" />
            <span>New</span>
          </Button>
          <input ref={fileInputRef} type="file" accept="image/*" className="tc-build__file-input" onChange={handlePortraitUpload} />
          <Button size="sm" onClick={() => fileInputRef.current?.click()}>
            <Upload size={14} aria-hidden="true" />
            <span>Portrait</span>
          </Button>
          {portraitKey && (
            <Button size="sm" variant="ghost" onClick={handleClearPortrait} aria-label="Clear portrait">
              <X size={14} aria-hidden="true" />
            </Button>
          )}
        </div>
      </header>

      {pendingGrants.length > 0 && (
        <div className="tc-build__pending-banner" role="status">
          <div className="tc-build__row-info">
            <Badge tone="warning">Pending Choices ({pendingGrants.length})</Badge>
            <span className="tc-build__muted">
              Select granted spells, abilities, or skills to complete character setup.
            </span>
          </div>
          <div className="tc-build__actions">
            {pendingGrants.map((grant) => (
              <Button
                key={grant.sourceKey}
                size="sm"
                variant="secondary"
                onClick={() => setActiveGrantSource(grant)}
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>{grant.label}</span>
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="tc-build__grid">
        <IdentitySection
          character={character}
          speciesCatalog={speciesCatalog}
          backgroundCatalog={backgroundCatalog}
          featCatalog={featCatalog}
          onUpdateCharacter={upsertCharacter}
          onBackgroundAsiApplied={handleSyncBackgroundAsiState}
          onConfigureGrant={(sourceKey) => {
            const found = grantSources.find((g) => g.sourceKey === sourceKey);
            if (found) setActiveGrantSource(found);
          }}
        />

        <ClassProgressionSection
          character={character}
          classCatalog={classCatalog}
          subclassCatalog={subclassCatalog}
          onUpdateCharacter={upsertCharacter}
        />
      </div>

      <Card title="Base Abilities & 2024 Background ASIs">
        <div className="tc-build__abilities">
          {ABILITY_KEYS.map((key) => {
            const resolved = stats.abilities[key];
            const bgBonus = character.abilityBonuses[key];
            return (
              <div key={key} className="tc-build__ability-card">
                <span className="tc-build__label">{key.toUpperCase()}</span>
                <NumberSpinner
                  ariaLabel={`Base ${key.toUpperCase()}`}
                  min={1}
                  max={30}
                  value={character.baseAbilities[key]}
                  onChange={(val) => upsertCharacter({ ...character, baseAbilities: { ...character.baseAbilities, [key]: val } })}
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
        <FeatPickerSection
          character={character}
          featCatalog={featCatalog}
          onUpdateCharacter={upsertCharacter}
          onConfigureGrant={(sourceKey) => {
            const found = grantSources.find((g) => g.sourceKey === sourceKey);
            if (found) setActiveGrantSource(found);
          }}
        />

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

      <ChoiceResolverModal
        open={activeGrantSource !== null}
        source={activeGrantSource}
        character={character}
        spellCatalog={spellCatalog}
        onClose={() => setActiveGrantSource(null)}
        onApply={upsertCharacter}
      />
    </div>
  );
}
