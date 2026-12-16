import { GrantChoiceEditor } from '@/features/homebrew/forms/GrantChoiceEditor';
import { SubTraitListEditor } from '@/features/homebrew/forms/SubTraitListEditor';
import { TraitImpactPreview } from '@/features/homebrew/forms/TraitImpactPreview';
import type {
  ActionEconomy,
  Modifier,
  SpeciesSubTrait,
  SpeciesTraitCategory,
  TraitChoiceGrant,
  TraitResourceGrant,
  TraitSenses,
  TraitSpeeds,
  TraitSpellGrant,
} from '@/types';

export interface TraitDraft {
  category: SpeciesTraitCategory;
  actionEconomy?: ActionEconomy;
  traitTypeLabel: string;
  repeatable: boolean;
  spellGrants: TraitSpellGrant[];
  choices: TraitChoiceGrant[];
  resource?: TraitResourceGrant;
  senses?: TraitSenses;
  speeds?: TraitSpeeds;
  creatureTypeOverride?: string;
  subTraits: SpeciesSubTrait[];
  grantedSpells?: string[];
}

const TRAIT_CATEGORIES: ReadonlyArray<{ value: SpeciesTraitCategory; label: string }> = [
  { value: 'combat', label: 'Combat' },
  { value: 'exploration', label: 'Exploration' },
  { value: 'roleplaying', label: 'Roleplaying' },
  { value: 'general', label: 'General' },
];

const ACTION_ECONOMY_OPTIONS: ReadonlyArray<{ value: ActionEconomy | ''; label: string }> = [
  { value: '', label: 'Passive / None' },
  { value: 'action', label: 'Action' },
  { value: 'bonus-action', label: 'Bonus Action' },
  { value: 'reaction', label: 'Reaction' },
  { value: 'free', label: 'Free' },
];

export function TraitAuthorFields({
  draft,
  liveModifiers,
  onChange,
}: {
  draft: TraitDraft;
  liveModifiers: Modifier[];
  onChange: (next: TraitDraft) => void;
}) {
  return (
    <div className="tc-homebrew__stack">
      <div className="tc-homebrew__field-grid">
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Trait Category</span>
          <select
            aria-label="Workshop trait category"
            className="tc-homebrew__select"
            value={draft.category}
            onChange={(e) =>
              onChange({ ...draft, category: e.target.value as SpeciesTraitCategory })
            }
          >
            {TRAIT_CATEGORIES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Action Economy</span>
          <select
            aria-label="Workshop trait action economy"
            className="tc-homebrew__select"
            value={draft.actionEconomy ?? ''}
            onChange={(e) =>
              onChange({
                ...draft,
                actionEconomy: (e.target.value || undefined) as ActionEconomy | undefined,
              })
            }
          >
            {ACTION_ECONOMY_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Type Label (optional)</span>
          <input
            aria-label="Workshop trait type label"
            placeholder="e.g. Species Trait"
            className="tc-homebrew__input"
            value={draft.traitTypeLabel}
            onChange={(e) => onChange({ ...draft, traitTypeLabel: e.target.value })}
          />
        </label>
      </div>

      <label className="tc-homebrew__actions" style={{ cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={draft.repeatable}
          onChange={(e) => onChange({ ...draft, repeatable: e.target.checked })}
        />
        <span className="tc-homebrew__label">Repeatable trait</span>
      </label>

      <GrantChoiceEditor
        spellGrants={draft.spellGrants}
        choices={draft.choices}
        onChange={({ spellGrants, choices }) => onChange({ ...draft, spellGrants, choices })}
        title="Trait Grants & Player Choices"
      />

      <div className="tc-homebrew__stack" style={{ gap: 6 }}>
        <span className="tc-homebrew__label">
          Sub-Traits ({draft.subTraits.length})
        </span>
        <SubTraitListEditor
          parentId="trait-draft"
          subTraits={draft.subTraits}
          onChange={(subTraits) => onChange({ ...draft, subTraits })}
        />
      </div>

      <TraitImpactPreview
        trait={{
          modifiers: liveModifiers,
          spellGrants: draft.spellGrants,
          grantedSpells: draft.grantedSpells,
          choices: draft.choices,
          resource: draft.resource,
          senses: draft.senses,
          speeds: draft.speeds,
          creatureTypeOverride: draft.creatureTypeOverride,
          subTraits: draft.subTraits,
        }}
      />
    </div>
  );
}
