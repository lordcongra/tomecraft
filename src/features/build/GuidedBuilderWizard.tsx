import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import {
  addClassToCharacter,
  applyBackgroundToCharacter,
  applyCustomSpeciesToCharacter,
  applySpeciesToCharacter,
  removeClassFromCharacter,
} from '@/features/build/buildUtils';
import { syncCharacterSpellSlots } from '@/features/build/levelUpUtils';
import { type GrantSource } from '@/features/build/grantResolverUtils';
import { computeLevel1MaxHp } from '@/features/build/guidedWizardUtils';
import {
  WizardAbilityStep,
  WizardSummaryStep,
} from '@/features/build/GuidedWizardLateSteps';
import {
  WizardBackgroundStep,
  WizardClassStep,
  WizardSpeciesStep,
  type AbilityMethod,
} from '@/features/build/GuidedWizardSteps';
import type { AbilityKey, Character } from '@/types';
import { buildBackgroundAsiBonuses, type BackgroundAsiChoice } from '@/utils/adapter2014';
import type {
  CatalogBackground,
  CatalogClass,
  CatalogFeat,
  CatalogSpecies,
  CatalogSubclass,
} from '@/utils/catalogResolver';
import { ABILITY_KEYS, type ResolvedCharacterStats } from '@/utils/statResolver';

export interface GuidedBuilderWizardProps {
  character: Character;
  stats: ResolvedCharacterStats;
  speciesCatalog: readonly CatalogSpecies[];
  backgroundCatalog: readonly CatalogBackground[];
  classCatalog: readonly CatalogClass[];
  subclassCatalog: readonly CatalogSubclass[];
  featCatalog: readonly CatalogFeat[];
  grantSources: readonly GrantSource[];
  pendingGrants: readonly GrantSource[];
  onUpdateCharacter: (next: Character) => void;
  onConfigureGrant: (sourceKey: string) => void;
  onComplete: () => void;
}

const WIZARD_STEPS = [
  'Identity & Species',
  'Background',
  'Class Lv 1',
  'Ability Scores',
  'Summary & HP',
] as const;

export function GuidedBuilderWizard({
  character,
  stats,
  speciesCatalog,
  backgroundCatalog,
  classCatalog,
  subclassCatalog,
  featCatalog,
  grantSources,
  pendingGrants,
  onUpdateCharacter,
  onConfigureGrant,
  onComplete,
}: GuidedBuilderWizardProps) {
  const [step, setStep] = useState(0);
  const [asiMode, setAsiMode] = useState<'2-1' | '1-1-1'>('2-1');
  const [plusTwo, setPlusTwo] = useState<AbilityKey>('str');
  const [plusOne, setPlusOne] = useState<AbilityKey>('con');
  const [tripleAsi, setTripleAsi] = useState<[AbilityKey, AbilityKey, AbilityKey]>(['str', 'dex', 'con']);
  const [asiError, setAsiError] = useState<string | null>(null);
  const [abilityMethod, setAbilityMethod] = useState<AbilityMethod>('standard');
  const [overwriteMultiLevelHp, setOverwriteMultiLevelHp] = useState(false);

  const matchedSpecies = useMemo(
    () => speciesCatalog.find((s) => s.name.toLowerCase() === character.species.trim().toLowerCase()) ?? null,
    [speciesCatalog, character.species],
  );
  const matchedBackground = useMemo(
    () => backgroundCatalog.find((b) => b.name.toLowerCase() === character.background.trim().toLowerCase()) ?? null,
    [backgroundCatalog, character.background],
  );
  const primaryClassEntry = character.classes[0] ?? null;
  const matchedClass = useMemo(
    () => (primaryClassEntry ? classCatalog.find((c) => c.id === primaryClassEntry.classId) ?? null : null),
    [classCatalog, primaryClassEntry],
  );

  const pendingKeySet = useMemo(() => new Set(pendingGrants.map((g) => g.sourceKey)), [pendingGrants]);
  const speciesGrants = useMemo(() => grantSources.filter((g) => g.kind === 'species-trait'), [grantSources]);
  const featGrants = useMemo(() => grantSources.filter((g) => g.kind === 'feat'), [grantSources]);

  const bgAbilityOptions: readonly AbilityKey[] =
    matchedBackground && matchedBackground.abilityOptions.length >= 2
      ? matchedBackground.abilityOptions
      : ABILITY_KEYS;

  const hpBreakdown = useMemo(
    () => computeLevel1MaxHp(character, stats.abilities.con.modifier),
    [character, stats.abilities.con.modifier],
  );

  const handleSpeciesChange = (speciesId: string) => {
    if (!speciesId) {
      onUpdateCharacter(applyCustomSpeciesToCharacter(character, ''));
      return;
    }
    const found = speciesCatalog.find((s) => s.id === speciesId);
    if (found) onUpdateCharacter(applySpeciesToCharacter(character, found));
  };

  const handleBackgroundChange = (bgId: string) => {
    if (!bgId) {
      onUpdateCharacter({ ...character, background: '' });
      return;
    }
    const found = backgroundCatalog.find((b) => b.id === bgId);
    if (!found) return;
    const result = applyBackgroundToCharacter(character, found, featCatalog);
    onUpdateCharacter(result.character);
    setAsiError(null);
    if (result.asiChoice?.mode === '2-1') {
      setAsiMode('2-1');
      setPlusTwo(result.asiChoice.plusTwo);
      setPlusOne(result.asiChoice.plusOne);
    }
    if (found.abilityOptions.length >= 3) {
      setTripleAsi([found.abilityOptions[0], found.abilityOptions[1], found.abilityOptions[2]]);
    }
  };

  const handleApplyBackgroundAsi = () => {
    try {
      const choice: BackgroundAsiChoice =
        asiMode === '2-1' ? { mode: '2-1', plusTwo, plusOne } : { mode: '1-1-1', abilities: tripleAsi };
      const abilityBonuses = buildBackgroundAsiBonuses(choice);
      setAsiError(null);
      onUpdateCharacter({ ...character, abilityBonuses });
    } catch (err) {
      setAsiError(err instanceof Error ? err.message : 'Invalid Background ASI selection.');
    }
  };

  const handleClassChange = (classId: string) => {
    let next = character;
    if (primaryClassEntry && primaryClassEntry.classId !== classId) {
      next = removeClassFromCharacter(next, primaryClassEntry.classId, classCatalog, subclassCatalog);
    }
    if (!classId) {
      onUpdateCharacter(next);
      return;
    }
    const found = classCatalog.find((c) => c.id === classId);
    if (found) onUpdateCharacter(syncCharacterSpellSlots(addClassToCharacter(next, found)));
  };

  const handleFinishWizard = () => {
    if (stats.totalLevel <= 1 || overwriteMultiLevelHp) {
      onUpdateCharacter({
        ...character,
        hp: { ...character.hp, max: hpBreakdown.total, current: hpBreakdown.total },
      });
    }
    onComplete();
  };

  return (
    <Card
      title={`Guided Character Setup — Step ${step + 1} of ${WIZARD_STEPS.length}: ${WIZARD_STEPS[step]}`}
      actions={<Badge tone="primary">2024 Rules</Badge>}
    >
      <div className="tc-build__wizard">
        <nav className="tc-build__wizard-steps" aria-label="Wizard steps">
          {WIZARD_STEPS.map((label, idx) => (
            <Button key={label} size="sm" variant={idx === step ? 'primary' : 'ghost'} onClick={() => setStep(idx)}>
              <span>{idx + 1}. {label}</span>
            </Button>
          ))}
        </nav>

        {step === 0 && (
          <WizardSpeciesStep
            character={character}
            speciesCatalog={speciesCatalog}
            matchedSpecies={matchedSpecies}
            speciesGrants={speciesGrants}
            pendingKeySet={pendingKeySet}
            onUpdateCharacter={onUpdateCharacter}
            onSpeciesChange={handleSpeciesChange}
            onConfigureGrant={onConfigureGrant}
          />
        )}

        {step === 1 && (
          <WizardBackgroundStep
            character={character}
            backgroundCatalog={backgroundCatalog}
            matchedBackground={matchedBackground}
            bgAbilityOptions={bgAbilityOptions}
            asiMode={asiMode}
            plusTwo={plusTwo}
            plusOne={plusOne}
            tripleAsi={tripleAsi}
            asiError={asiError}
            featGrants={featGrants}
            pendingKeySet={pendingKeySet}
            onBackgroundChange={handleBackgroundChange}
            onAsiModeChange={setAsiMode}
            onPlusTwoChange={setPlusTwo}
            onPlusOneChange={setPlusOne}
            onTripleAsiChange={setTripleAsi}
            onApplyAsi={handleApplyBackgroundAsi}
            onConfigureGrant={onConfigureGrant}
          />
        )}

        {step === 2 && (
          <WizardClassStep
            character={character}
            classCatalog={classCatalog}
            matchedClass={matchedClass}
            matchedBackground={matchedBackground}
            onClassChange={handleClassChange}
            onUpdateCharacter={onUpdateCharacter}
          />
        )}

        {step === 3 && (
          <WizardAbilityStep
            character={character}
            stats={stats}
            primaryAbilities={matchedClass?.primaryAbilities ?? []}
            abilityMethod={abilityMethod}
            onMethodChange={setAbilityMethod}
            onUpdateCharacter={onUpdateCharacter}
          />
        )}

        {step === 4 && (
          <>
            <WizardSummaryStep
              character={character}
              stats={stats}
              hpBreakdown={hpBreakdown}
              pendingGrants={pendingGrants}
              pendingKeySet={pendingKeySet}
              onConfigureGrant={onConfigureGrant}
            />
            {stats.totalLevel > 1 && (
              <label className="tc-build__row" style={{ cursor: 'pointer' }}>
                <span className="tc-build__row-info">
                  <input
                    type="checkbox"
                    checked={overwriteMultiLevelHp}
                    onChange={(e) => setOverwriteMultiLevelHp(e.target.checked)}
                  />
                  <span className="tc-build__detail-text">
                    Overwrite existing Level {stats.totalLevel} HP ({character.hp.max}) with Level 1 HP ({hpBreakdown.total})
                  </span>
                </span>
              </label>
            )}
          </>
        )}

        <footer className="tc-build__wizard-footer">
          <Button size="sm" variant="ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Back</span>
          </Button>
          {step < WIZARD_STEPS.length - 1 ? (
            <Button size="sm" variant="primary" onClick={() => setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1))}>
              <span>Next</span>
              <ChevronRight size={14} aria-hidden="true" />
            </Button>
          ) : (
            <Button size="sm" variant="primary" onClick={handleFinishWizard}>
              <Sparkles size={14} aria-hidden="true" />
              <span>
                {stats.totalLevel <= 1
                  ? `Apply Lv 1 HP (${hpBreakdown.total}) & Finish`
                  : overwriteMultiLevelHp
                    ? `Overwrite HP (${hpBreakdown.total}) & Finish`
                    : `Finish (Keep Lv ${stats.totalLevel} HP)`}
              </span>
              <Check size={14} aria-hidden="true" />
            </Button>
          )}
        </footer>
      </div>
    </Card>
  );
}
