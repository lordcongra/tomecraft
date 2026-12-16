import { Button, NumberSpinner } from '@/components/ui';
import { SRD_CLASSES } from '@/data';
import { SpeciesTraitEditor } from '@/features/homebrew/forms/SpeciesTraitEditor';
import type { AbilityKey, FeatCategory, SpeciesTraitDetail } from '@/types';

const ABILITIES: ReadonlyArray<AbilityKey> = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const FEAT_CATEGORIES: ReadonlyArray<{ value: FeatCategory; label: string }> = [
  { value: 'origin', label: 'Origin' },
  { value: 'general', label: 'General' },
  { value: 'fighting-style', label: 'Fighting Style' },
  { value: 'epic-boon', label: 'Epic Boon' },
];

export interface SpeciesDraft {
  creatureType: string;
  speed: number;
  size: 'Small' | 'Medium' | 'Small or Medium';
  darkvision: number;
  traitsText: string;
  traitDetails: SpeciesTraitDetail[];
}

export interface BackgroundDraft {
  abilityOptions: AbilityKey[];
  originFeatName: string;
  skillsText: string;
  toolProficiency: string;
}

export interface ClassDraft {
  hitDie: 6 | 8 | 10 | 12;
  savePrimary: AbilityKey;
  saveSecondary: AbilityKey;
  primaryAbility: AbilityKey;
  spellcastingAbility: AbilityKey | '';
  weaponMasteryCount: number;
}

export function FeatAuthorFields({
  category,
  onChange,
}: {
  category: FeatCategory;
  onChange: (next: FeatCategory) => void;
}) {
  return (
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
  );
}

export function SpeciesAuthorFields({
  draft,
  onChange,
}: {
  draft: SpeciesDraft;
  onChange: (next: SpeciesDraft) => void;
}) {
  return (
    <div className="tc-homebrew__stack">
      <div className="tc-homebrew__field-grid">
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Creature Type</span>
          <input
            aria-label="Workshop species creature type"
            placeholder="e.g. Humanoid, Fey"
            className="tc-homebrew__input"
            value={draft.creatureType}
            onChange={(e) => onChange({ ...draft, creatureType: e.target.value })}
          />
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Walk Speed (ft)</span>
          <NumberSpinner
            ariaLabel="Workshop species speed"
            min={5}
            max={120}
            step={5}
            value={draft.speed}
            onChange={(speed) => onChange({ ...draft, speed })}
          />
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Size</span>
          <select
            aria-label="Workshop species size"
            className="tc-homebrew__select"
            value={draft.size}
            onChange={(e) =>
              onChange({ ...draft, size: e.target.value as SpeciesDraft['size'] })
            }
          >
            <option value="Medium">Medium</option>
            <option value="Small">Small</option>
            <option value="Small or Medium">Small or Medium</option>
          </select>
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Darkvision (ft)</span>
          <NumberSpinner
            ariaLabel="Workshop species darkvision"
            min={0}
            max={120}
            step={30}
            value={draft.darkvision}
            onChange={(darkvision) => onChange({ ...draft, darkvision })}
          />
        </label>
      </div>
      <label className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Traits (comma-separated)</span>
        <input
          aria-label="Workshop species traits"
          placeholder="e.g. Fey Ancestry, Keen Senses, Trance"
          className="tc-homebrew__input"
          value={draft.traitsText}
          onChange={(e) => onChange({ ...draft, traitsText: e.target.value })}
        />
      </label>
      <SpeciesTraitEditor
        traits={draft.traitDetails}
        onChange={(traitDetails) => onChange({ ...draft, traitDetails })}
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
  );
}

export function SubclassAuthorFields({
  parentClassId,
  onChange,
}: {
  parentClassId: string;
  onChange: (next: string) => void;
}) {
  return (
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
  );
}
