import { Button, NumberSpinner } from '@/components/ui';
import { SRD_CLASSES } from '@/data';
import {
  GrantChoiceEditor,
  type GrantChoiceValue,
} from '@/features/homebrew/forms/GrantChoiceEditor';
import { LevelFeatureEditor } from '@/features/homebrew/forms/LevelFeatureEditor';
import {
  SpeciesAuthorFields,
  type SpeciesDraft,
} from '@/features/homebrew/forms/SpeciesAuthorFields';
import type {
  AbilityKey,
  FeatCategory,
  LevelFeature,
  TraitChoiceGrant,
  TraitSpellGrant,
} from '@/types';

export { SpeciesAuthorFields, type SpeciesDraft };

const ABILITIES: ReadonlyArray<AbilityKey> = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const FEAT_CATEGORIES: ReadonlyArray<{ value: FeatCategory; label: string }> = [
  { value: 'origin', label: 'Origin' },
  { value: 'general', label: 'General' },
  { value: 'fighting-style', label: 'Fighting Style' },
  { value: 'epic-boon', label: 'Epic Boon' },
];

export interface BackgroundDraft {
  abilityOptions: AbilityKey[];
  originFeatName: string;
  skillsText: string;
  toolProficiency: string;
  spellGrants: TraitSpellGrant[];
  choices: TraitChoiceGrant[];
}

export interface ClassDraft {
  hitDie: 6 | 8 | 10 | 12;
  savePrimary: AbilityKey;
  saveSecondary: AbilityKey;
  primaryAbility: AbilityKey;
  spellcastingAbility: AbilityKey | '';
  weaponMasteryCount: number;
  featuresByLevel: LevelFeature[];
}

export function FeatAuthorFields({
  category,
  grants,
  onChange,
  onGrantsChange,
}: {
  category: FeatCategory;
  grants: GrantChoiceValue;
  onChange: (next: FeatCategory) => void;
  onGrantsChange: (next: GrantChoiceValue) => void;
}) {
  return (
    <div className="tc-homebrew__stack">
      <label className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Feat Category</span>
        <select
          aria-label="Workshop feat category"
          className="tc-homebrew__select"
          value={category}
          onChange={(e) => onChange(e.target.value as FeatCategory)}
        >
          {FEAT_CATEGORIES.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      <GrantChoiceEditor
        spellGrants={grants.spellGrants}
        choices={grants.choices}
        onChange={onGrantsChange}
        title="Feat Grants & Player Choices"
      />
    </div>
  );
}

export function BackgroundAuthorFields({
  draft,
  onChange,
}: {
  draft: BackgroundDraft;
  onChange: (next: BackgroundDraft) => void;
}) {
  const toggleAbility = (ability: AbilityKey) => {
    const exists = draft.abilityOptions.includes(ability);
    const next = exists
      ? draft.abilityOptions.filter((a) => a !== ability)
      : [...draft.abilityOptions, ability];
    onChange({ ...draft, abilityOptions: next });
  };

  return (
    <div className="tc-homebrew__stack">
      <div className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Ability Options (2024)</span>
        <div className="tc-homebrew__pills">
          {ABILITIES.map((ab) => (
            <Button
              key={ab}
              size="sm"
              variant={draft.abilityOptions.includes(ab) ? 'primary' : 'ghost'}
              onClick={() => toggleAbility(ab)}
            >
              {ab.toUpperCase()}
            </Button>
          ))}
        </div>
      </div>
      <div className="tc-homebrew__field-grid">
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Origin Feat Name</span>
          <input
            aria-label="Workshop background origin feat"
            placeholder="e.g. Tough"
            className="tc-homebrew__input"
            value={draft.originFeatName}
            onChange={(e) => onChange({ ...draft, originFeatName: e.target.value })}
          />
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Skill Proficiencies (comma-separated)</span>
          <input
            aria-label="Workshop background skills"
            placeholder="e.g. athletics, perception"
            className="tc-homebrew__input"
            value={draft.skillsText}
            onChange={(e) => onChange({ ...draft, skillsText: e.target.value })}
          />
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Tool Proficiency</span>
          <input
            aria-label="Workshop background tool proficiency"
            placeholder="e.g. Smith's Tools"
            className="tc-homebrew__input"
            value={draft.toolProficiency}
            onChange={(e) => onChange({ ...draft, toolProficiency: e.target.value })}
          />
        </label>
      </div>
      <GrantChoiceEditor
        spellGrants={draft.spellGrants}
        choices={draft.choices}
        onChange={({ spellGrants, choices }) => onChange({ ...draft, spellGrants, choices })}
        title="Background Grants & Player Choices"
      />
    </div>
  );
}

export function ClassAuthorFields({
  draft,
  onChange,
}: {
  draft: ClassDraft;
  onChange: (next: ClassDraft) => void;
}) {
  return (
    <div className="tc-homebrew__stack">
      <div className="tc-homebrew__field-grid">
      <label className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Hit Die</span>
        <select
          aria-label="Workshop class hit die"
          className="tc-homebrew__select"
          value={draft.hitDie}
          onChange={(e) =>
            onChange({ ...draft, hitDie: Number.parseInt(e.target.value, 10) as ClassDraft['hitDie'] })
          }
        >
          {([6, 8, 10, 12] as const).map((die) => (
            <option key={die} value={die}>
              d{die}
            </option>
          ))}
        </select>
      </label>
      <label className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Primary Ability</span>
        <select
          aria-label="Workshop class primary ability"
          className="tc-homebrew__select"
          value={draft.primaryAbility}
          onChange={(e) => onChange({ ...draft, primaryAbility: e.target.value as AbilityKey })}
        >
          {ABILITIES.map((ab) => (
            <option key={ab} value={ab}>
              {ab.toUpperCase()}
            </option>
          ))}
        </select>
      </label>
      <label className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Save Proficiency 1</span>
        <select
          aria-label="Workshop class save 1"
          className="tc-homebrew__select"
          value={draft.savePrimary}
          onChange={(e) => onChange({ ...draft, savePrimary: e.target.value as AbilityKey })}
        >
          {ABILITIES.map((ab) => (
            <option key={ab} value={ab}>
              {ab.toUpperCase()}
            </option>
          ))}
        </select>
      </label>
      <label className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Save Proficiency 2</span>
        <select
          aria-label="Workshop class save 2"
          className="tc-homebrew__select"
          value={draft.saveSecondary}
          onChange={(e) => onChange({ ...draft, saveSecondary: e.target.value as AbilityKey })}
        >
          {ABILITIES.map((ab) => (
            <option key={ab} value={ab}>
              {ab.toUpperCase()}
            </option>
          ))}
        </select>
      </label>
      <label className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Spellcasting Ability</span>
        <select
          aria-label="Workshop class spellcasting ability"
          className="tc-homebrew__select"
          value={draft.spellcastingAbility}
          onChange={(e) =>
            onChange({ ...draft, spellcastingAbility: e.target.value as AbilityKey | '' })
          }
        >
          <option value="">None (Martial)</option>
          {ABILITIES.map((ab) => (
            <option key={ab} value={ab}>
              {ab.toUpperCase()}
            </option>
          ))}
        </select>
      </label>
      <label className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Weapon Masteries</span>
        <NumberSpinner
          ariaLabel="Workshop class weapon mastery count"
          min={0}
          max={6}
          value={draft.weaponMasteryCount}
          onChange={(weaponMasteryCount) => onChange({ ...draft, weaponMasteryCount })}
        />
      </label>
      </div>
      <LevelFeatureEditor
        features={draft.featuresByLevel}
        onChange={(featuresByLevel) => onChange({ ...draft, featuresByLevel })}
        label="Class Features & Grants"
      />
    </div>
  );
}

export function SubclassAuthorFields({
  parentClassId,
  featuresByLevel,
  onChange,
  onFeaturesChange,
}: {
  parentClassId: string;
  featuresByLevel: LevelFeature[];
  onChange: (next: string) => void;
  onFeaturesChange: (next: LevelFeature[]) => void;
}) {
  return (
    <div className="tc-homebrew__stack">
      <label className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Parent Class</span>
        <select
          aria-label="Workshop subclass parent class"
          className="tc-homebrew__select"
          value={parentClassId}
          onChange={(e) => onChange(e.target.value)}
        >
          {SRD_CLASSES.map((cls) => (
            <option key={cls.id} value={cls.id}>
              {cls.name}
            </option>
          ))}
        </select>
      </label>
      <LevelFeatureEditor
        features={featuresByLevel}
        onChange={onFeaturesChange}
        label="Subclass Features & Grants"
      />
    </div>
  );
}
