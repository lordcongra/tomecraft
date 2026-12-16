import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { SlidersHorizontal, Sparkles, Upload, UserPlus, X } from 'lucide-react';
import { Badge, Button, Card, MediaImage, StatChip } from '@/components/ui';
import { SRD_WEAPON_MASTERIES } from '@/data';
import { BuildAbilitiesCard } from '@/features/build/BuildAbilitiesCard';
import { ChoiceResolverModal } from '@/features/build/ChoiceResolverModal';
import { ClassProgressionSection } from '@/features/build/ClassProgressionSection';
import { FeatPickerSection } from '@/features/build/FeatPickerSection';
import { GuidedBuilderWizard } from '@/features/build/GuidedBuilderWizard';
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
  const primaryClassId = character?.classes[0]?.classId;
  const primaryAbilities = useMemo(
    () => classCatalog.find((c) => c.id === primaryClassId)?.primaryAbilities ?? [],
    [classCatalog, primaryClassId],
  );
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
  const isBlankStarter = Boolean(
    character && character.classes.length === 0 && !character.species && !character.background,
  );
  const [builderMode, setBuilderMode] = useState<'guided' | 'freeform'>(() =>
    isBlankStarter ? 'guided' : 'freeform',
  );

  useEffect(() => {
    setBuilderMode(isBlankStarter ? 'guided' : 'freeform');
  }, [character?.id]);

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
          <div className="tc-build__mode-toggle" role="group" aria-label="Builder mode">
            <Button
              size="sm"
              variant={builderMode === 'guided' ? 'primary' : 'ghost'}
              onClick={() => setBuilderMode('guided')}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Guided</span>
            </Button>
            <Button
              size="sm"
              variant={builderMode === 'freeform' ? 'primary' : 'ghost'}
              onClick={() => setBuilderMode('freeform')}
            >
              <span>Freeform</span>
            </Button>
          </div>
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

      {builderMode === 'guided' ? (
        <GuidedBuilderWizard
          character={character}
          stats={stats}
          speciesCatalog={speciesCatalog}
          backgroundCatalog={backgroundCatalog}
          classCatalog={classCatalog}
          subclassCatalog={subclassCatalog}
          featCatalog={featCatalog}
          grantSources={grantSources}
          pendingGrants={pendingGrants}
          onUpdateCharacter={upsertCharacter}
          onConfigureGrant={(sourceKey) => {
            const found = grantSources.find((g) => g.sourceKey === sourceKey);
            if (found) setActiveGrantSource(found);
          }}
          onComplete={() => setBuilderMode('freeform')}
        />
      ) : (
        <>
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
          featCatalog={featCatalog}
          onUpdateCharacter={(next, pendingGrantKey) => {
            upsertCharacter(next);
            if (pendingGrantKey) {
              const nextSources = collectCharacterGrantSources(next, featCatalog, speciesCatalog);
              const found = nextSources.find((g) => g.sourceKey === pendingGrantKey);
              if (found) setActiveGrantSource(found);
            }
          }}
        />
      </div>

      <BuildAbilitiesCard
        character={character}
        stats={stats}
        primaryAbilities={primaryAbilities}
        asiMode={asiMode}
        plusTwo={plusTwo}
        plusOne={plusOne}
        tripleAsi={tripleAsi}
        asiError={asiError}
        onUpdateCharacter={upsertCharacter}
        onAsiModeChange={setAsiMode}
        onPlusTwoChange={setPlusTwo}
        onPlusOneChange={setPlusOne}
        onTripleAsiChange={setTripleAsi}
        onApplyBackgroundAsi={handleApplyBackgroundAsi}
      />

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
        </>
      )}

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
