import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Badge, Button, DetailsDisclosure } from '@/components/ui';
import { SRD_WEAPON_MASTERIES } from '@/data';
import { splitCatalogBySource } from '@/features/build/buildUtils';
import { SpeciesTraitList } from '@/features/build/SpeciesTraitList';
import {
  ALL_SKILL_SLUGS,
  formatSkillLabel,
  type GrantSource,
} from '@/features/build/grantResolverUtils';
import {
  hasUnappliedBackgroundAsi,
  type AbilityMethod,
} from '@/features/build/guidedWizardUtils';
import type { AbilityKey, Character } from '@/types';
import type {
  CatalogBackground,
  CatalogClass,
  CatalogSpecies,
} from '@/utils/catalogResolver';
import { ABILITY_KEYS } from '@/utils/statResolver';

export type { AbilityMethod };

export interface GrantButtonsProps {
  grants: readonly GrantSource[];
  pendingKeySet: ReadonlySet<string>;
  onConfigureGrant: (sourceKey: string) => void;
}

export function WizardGrantButtons({ grants, pendingKeySet, onConfigureGrant }: GrantButtonsProps) {
  if (grants.length === 0) return null;
  return (
    <div className="tc-build__list">
      <span className="tc-build__label">Granted Choices</span>
      <div className="tc-build__actions">
        {grants.map((g) => {
          const isPending = pendingKeySet.has(g.sourceKey);
          return (
            <Button key={g.sourceKey} size="sm" variant={isPending ? 'secondary' : 'ghost'} onClick={() => onConfigureGrant(g.sourceKey)}>
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>{g.label}</span>
              <Badge tone={isPending ? 'warning' : 'success'}>{isPending ? 'Pending' : 'Ready'}</Badge>
            </Button>
          );
        })}
      </div>
    </div>
  );
}

export function WizardSpeciesStep(props: {
  character: Character;
  speciesCatalog: readonly CatalogSpecies[];
  matchedSpecies: CatalogSpecies | null;
  speciesGrants: readonly GrantSource[];
  pendingKeySet: ReadonlySet<string>;
  onUpdateCharacter: (next: Character) => void;
  onSpeciesChange: (speciesId: string) => void;
  onConfigureGrant: (sourceKey: string) => void;
}) {
  const grouped = splitCatalogBySource(props.speciesCatalog);
  return (
    <div className="tc-build__list">
      <div className="tc-build__field-grid">
        <label className="tc-build__field">
          <span className="tc-build__label">Character Name</span>
          <input
            className="tc-build__input"
            value={props.character.name}
            onChange={(e) => props.onUpdateCharacter({ ...props.character, name: e.target.value })}
          />
        </label>
        <label className="tc-build__field">
          <span className="tc-build__label">Species</span>
          <select
            aria-label="Wizard Species"
            className="tc-build__select"
            value={props.matchedSpecies?.id ?? ''}
            onChange={(e) => props.onSpeciesChange(e.target.value)}
          >
            <option value="">Select Species...</option>
            <optgroup label="PHB 2024">
              {grouped.srd.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </optgroup>
            {grouped.homebrew.length > 0 && (
              <optgroup label="Homebrew">
                {grouped.homebrew.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </optgroup>
            )}
          </select>
        </label>
      </div>
      {props.matchedSpecies && (
        <div className="tc-build__choice-block">
          <div className="tc-build__detail-meta">
            <Badge tone="primary">{props.matchedSpecies.size}</Badge>
            <Badge tone="neutral">Speed {props.matchedSpecies.speed} ft.</Badge>
            {props.matchedSpecies.traits.map((t) => <Badge key={t} tone="neutral">{t}</Badge>)}
          </div>
          <p className="tc-build__detail-text">{props.matchedSpecies.description}</p>
          <SpeciesTraitList
            character={props.character}
            species={props.matchedSpecies}
            onUpdateCharacter={props.onUpdateCharacter}
            onConfigureGrant={props.onConfigureGrant}
          />
        </div>
      )}
      <WizardGrantButtons grants={props.speciesGrants} pendingKeySet={props.pendingKeySet} onConfigureGrant={props.onConfigureGrant} />
    </div>
  );
}

export function WizardBackgroundStep(props: {
  character: Character;
  backgroundCatalog: readonly CatalogBackground[];
  matchedBackground: CatalogBackground | null;
  bgAbilityOptions: readonly AbilityKey[];
  asiMode: '2-1' | '1-1-1';
  plusTwo: AbilityKey;
  plusOne: AbilityKey;
  tripleAsi: [AbilityKey, AbilityKey, AbilityKey];
  asiError: string | null;
  featGrants: readonly GrantSource[];
  pendingKeySet: ReadonlySet<string>;
  onBackgroundChange: (bgId: string) => void;
  onAsiModeChange: (mode: '2-1' | '1-1-1') => void;
  onPlusTwoChange: (k: AbilityKey) => void;
  onPlusOneChange: (k: AbilityKey) => void;
  onTripleAsiChange: (next: [AbilityKey, AbilityKey, AbilityKey]) => void;
  onApplyAsi: () => void;
  onConfigureGrant: (sourceKey: string) => void;
}) {
  const grouped = splitCatalogBySource(props.backgroundCatalog);
  return (
    <div className="tc-build__list">
      <label className="tc-build__field">
        <span className="tc-build__label">Background</span>
        <select
          aria-label="Wizard Background"
          className="tc-build__select"
          value={props.matchedBackground?.id ?? ''}
          onChange={(e) => props.onBackgroundChange(e.target.value)}
        >
          <option value="">Select Background...</option>
          <optgroup label="PHB 2024">
            {grouped.srd.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </optgroup>
          {grouped.homebrew.length > 0 && (
            <optgroup label="Homebrew">
              {grouped.homebrew.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </optgroup>
          )}
        </select>
      </label>

      {props.matchedBackground && (
        <div className="tc-build__choice-block">
          <div className="tc-build__detail-meta">
            <Badge tone="primary">Origin Feat: {props.matchedBackground.originFeatName}</Badge>
            <Badge tone="neutral">Options: {props.matchedBackground.abilityOptions.map((a) => a.toUpperCase()).join(', ')}</Badge>
          </div>
          <p className="tc-build__detail-text">{props.matchedBackground.description}</p>
        </div>
      )}

      <div className="tc-build__row">
        <div className="tc-build__actions">
          <Button size="sm" variant={props.asiMode === '2-1' ? 'primary' : 'ghost'} onClick={() => props.onAsiModeChange('2-1')}>+2 / +1</Button>
          <Button size="sm" variant={props.asiMode === '1-1-1' ? 'primary' : 'ghost'} onClick={() => props.onAsiModeChange('1-1-1')}>+1 / +1 / +1</Button>
          {props.asiMode === '2-1' ? (
            <>
              <select aria-label="Wizard Background +2" className="tc-build__select tc-build__select--compact" value={props.plusTwo} onChange={(e) => props.onPlusTwoChange(e.target.value as AbilityKey)}>
                {props.bgAbilityOptions.map((k) => <option key={k} value={k}>+2 {k.toUpperCase()}</option>)}
              </select>
              <select aria-label="Wizard Background +1" className="tc-build__select tc-build__select--compact" value={props.plusOne} onChange={(e) => props.onPlusOneChange(e.target.value as AbilityKey)}>
                {props.bgAbilityOptions.map((k) => <option key={k} value={k}>+1 {k.toUpperCase()}</option>)}
              </select>
            </>
          ) : (
            ([0, 1, 2] as const).map((idx) => (
              <select
                key={idx}
                aria-label={`Wizard Background +1 slot ${idx + 1}`}
                className="tc-build__select tc-build__select--compact"
                value={props.tripleAsi[idx]}
                onChange={(e) => {
                  const next = [...props.tripleAsi] as [AbilityKey, AbilityKey, AbilityKey];
                  next[idx] = e.target.value as AbilityKey;
                  props.onTripleAsiChange(next);
                }}
              >
                {props.bgAbilityOptions.map((k) => <option key={k} value={k}>+1 {k.toUpperCase()}</option>)}
              </select>
            ))
          )}
        </div>
        <div className="tc-build__actions">
          {hasUnappliedBackgroundAsi(
            props.character.abilityBonuses,
            props.asiMode,
            props.plusTwo,
            props.plusOne,
            props.tripleAsi,
          ) && <Badge tone="warning">Unapplied changes</Badge>}
          <Button size="sm" variant="secondary" onClick={props.onApplyAsi}>Apply Background ASI</Button>
        </div>
      </div>
      {props.asiError && <p className="tc-build__error">{props.asiError}</p>}
      <div className="tc-build__pills">
        {ABILITY_KEYS.filter((k) => props.character.abilityBonuses[k] > 0).map((k) => (
          <Badge key={k} tone="primary">{k.toUpperCase()} +{props.character.abilityBonuses[k]}</Badge>
        ))}
      </div>
      <WizardGrantButtons grants={props.featGrants} pendingKeySet={props.pendingKeySet} onConfigureGrant={props.onConfigureGrant} />
    </div>
  );
}

export function WizardClassStep(props: {
  character: Character;
  classCatalog: readonly CatalogClass[];
  matchedClass: CatalogClass | null;
  matchedBackground?: CatalogBackground | null;
  onClassChange: (classId: string) => void;
  onUpdateCharacter: (next: Character) => void;
}) {
  const [showAllSkills, setShowAllSkills] = useState(false);
  const grouped = splitCatalogBySource(props.classCatalog);
  const primaryId = props.character.classes[0]?.classId ?? '';

  const bgSkillSet = new Set(props.matchedBackground?.skillProficiencies ?? []);
  const classSkillOptions = props.matchedClass?.skillOptions;
  const classSkillSet = classSkillOptions ? new Set(classSkillOptions) : null;
  const hasFilteredList = classSkillSet !== null && classSkillSet.size < ALL_SKILL_SLUGS.length;

  const visibleSkills = !classSkillSet
    ? ALL_SKILL_SLUGS
    : showAllSkills
      ? [
          ...ALL_SKILL_SLUGS.filter((slug) => classSkillSet.has(slug)),
          ...ALL_SKILL_SLUGS.filter((slug) => !classSkillSet.has(slug)),
        ]
      : ALL_SKILL_SLUGS.filter((slug) => classSkillSet.has(slug));

  const skillAllowance = props.matchedClass?.skillChoicesCount;
  const classSelectedCount = props.character.proficientSkills.filter((s) => !bgSkillSet.has(s)).length;
  const masteryCount = props.matchedClass?.weaponMasteryCount ?? 0;

  const renderMasteryPills = () => (
    <div className="tc-build__pills">
      {SRD_WEAPON_MASTERIES.map((m) => {
        const active = props.character.weaponMasteries.includes(m.id);
        return (
          <Button
            key={m.id}
            size="sm"
            variant={active ? 'primary' : 'ghost'}
            title={m.summary}
            onClick={() =>
              props.onUpdateCharacter({
                ...props.character,
                weaponMasteries: active
                  ? props.character.weaponMasteries.filter((x) => x !== m.id)
                  : [...props.character.weaponMasteries, m.id],
              })
            }
          >
            {m.name}
          </Button>
        );
      })}
    </div>
  );

  return (
    <div className="tc-build__list">
      <label className="tc-build__field">
        <span className="tc-build__label">Starting Class (Level 1)</span>
        <select aria-label="Wizard Class" className="tc-build__select" value={primaryId} onChange={(e) => props.onClassChange(e.target.value)}>
          <option value="">Select Class...</option>
          <optgroup label="PHB 2024">
            {grouped.srd.map((c) => <option key={c.id} value={c.id}>{c.name} (d{c.hitDie})</option>)}
          </optgroup>
          {grouped.homebrew.length > 0 && (
            <optgroup label="Homebrew">
              {grouped.homebrew.map((c) => <option key={c.id} value={c.id}>{c.name} (d{c.hitDie})</option>)}
            </optgroup>
          )}
        </select>
      </label>

      {props.matchedClass && (
        <div className="tc-build__choice-block">
          <div className="tc-build__detail-meta">
            <Badge tone="primary">Hit Die d{props.matchedClass.hitDie}</Badge>
            <Badge tone="success">Saves: {props.matchedClass.savingThrowProficiencies.map((s) => s.toUpperCase()).join(', ')}</Badge>
          </div>
          {props.matchedClass.description && <p className="tc-build__detail-text">{props.matchedClass.description}</p>}
        </div>
      )}

      <div className="tc-build__row-top">
        <div className="tc-build__detail-meta">
          <span className="tc-build__label">Skill Proficiencies</span>
          {skillAllowance !== undefined ? (
            <Badge
              tone={
                classSelectedCount === skillAllowance
                  ? 'success'
                  : classSelectedCount > skillAllowance
                    ? 'warning'
                    : 'neutral'
              }
            >
              Pick {skillAllowance} class skills ({classSelectedCount}/{skillAllowance})
            </Badge>
          ) : (
            <Badge tone="neutral">{props.character.proficientSkills.length} selected</Badge>
          )}
        </div>
        {hasFilteredList && (
          <Button size="sm" variant="ghost" onClick={() => setShowAllSkills((v) => !v)}>
            {showAllSkills ? 'Class skills only' : 'Show all skills'}
          </Button>
        )}
      </div>
      <div className="tc-build__pills">
        {visibleSkills.map((slug) => {
          const active = props.character.proficientSkills.includes(slug);
          const isBgSkill = bgSkillSet.has(slug);
          return (
            <Button
              key={slug}
              size="sm"
              variant={active ? 'primary' : 'ghost'}
              onClick={() =>
                props.onUpdateCharacter({
                  ...props.character,
                  proficientSkills: active
                    ? props.character.proficientSkills.filter((s) => s !== slug)
                    : [...props.character.proficientSkills, slug],
                })
              }
            >
              <span>{formatSkillLabel(slug)}</span>
              {isBgSkill && <Badge tone="neutral">BG</Badge>}
            </Button>
          );
        })}
      </div>

      {masteryCount > 0 ? (
        <>
          <div className="tc-build__detail-meta">
            <span className="tc-build__label">Weapon Masteries</span>
            <Badge
              tone={
                props.character.weaponMasteries.length === masteryCount
                  ? 'success'
                  : props.character.weaponMasteries.length > masteryCount
                    ? 'warning'
                    : 'neutral'
              }
            >
              {props.character.weaponMasteries.length} / {masteryCount}
            </Badge>
          </div>
          {renderMasteryPills()}
        </>
      ) : props.character.weaponMasteries.length > 0 ? (
        <DetailsDisclosure summary="Weapon Masteries (0 slots for this class)">
          {renderMasteryPills()}
        </DetailsDisclosure>
      ) : null}
    </div>
  );
}
