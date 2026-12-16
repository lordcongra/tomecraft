import type {
  BackgroundDraft,
  ClassDraft,
  SpeciesDraft,
} from '@/features/homebrew/forms/CharacterOptionAuthorFields';
import type { GrantChoiceValue } from '@/features/homebrew/forms/GrantChoiceEditor';
import type { ItemDraft, SpellDraft } from '@/features/homebrew/forms/SpellItemAuthorFields';
import type { TraitDraft } from '@/features/homebrew/forms/TraitAuthorFields';
import type { FeatCategory, HomebrewEntry, LevelFeature, Modifier } from '@/types';

export const DEFAULT_SPELL_DRAFT: SpellDraft = {
  level: 1,
  school: 'evocation',
  castingTime: 'action',
  range: '60 feet',
  concentration: false,
  ritual: false,
  alwaysPrepared: false,
  classes: [],
};

export const DEFAULT_ITEM_DRAFT: ItemDraft = {
  kind: 'wondrous',
  weightLb: 1,
  armorClassBase: 0,
  damageDice: '',
  weaponMastery: '',
  requiresAttunement: false,
};

export const DEFAULT_SPECIES_DRAFT: SpeciesDraft = {
  creatureType: 'Humanoid',
  speed: 30,
  size: 'Medium',
  darkvision: 60,
  traitsText: 'Darkvision, Keen Senses',
  traitDetails: [],
};

export const DEFAULT_TRAIT_DRAFT: TraitDraft = {
  category: 'general',
  traitTypeLabel: '',
  repeatable: false,
  spellGrants: [],
  choices: [],
  subTraits: [],
};

export const DEFAULT_BACKGROUND_DRAFT: BackgroundDraft = {
  abilityOptions: ['str', 'con', 'wis'],
  originFeatName: 'Tough',
  skillsText: 'athletics, perception',
  toolProficiency: '',
  spellGrants: [],
  choices: [],
};

export function createDefaultClassDraft(): ClassDraft {
  return {
    hitDie: 8,
    savePrimary: 'con',
    saveSecondary: 'wis',
    primaryAbility: 'wis',
    spellcastingAbility: '',
    weaponMasteryCount: 0,
    featuresByLevel: [],
  };
}

export interface LoadedEntryFormState {
  name: string;
  description: string;
  spellDraft?: SpellDraft;
  itemDraft?: ItemDraft;
  featCategory?: FeatCategory;
  featGrants?: GrantChoiceValue;
  speciesDraft?: SpeciesDraft;
  traitDraft?: TraitDraft;
  backgroundDraft?: BackgroundDraft;
  classDraft?: ClassDraft;
  parentClassId?: string;
  subclassFeatures?: LevelFeature[];
}

export function extractEntryModifiers(entry: HomebrewEntry): Modifier[] {
  switch (entry.kind) {
    case 'item':
      return entry.item.modifiers;
    case 'trait':
      return entry.trait.modifiers;
    case 'feat':
    case 'species':
    case 'background':
    case 'subclass':
      return entry.modifiers;
    case 'spell':
    case 'class':
      return [];
  }
}

export function modifiersToShorthand(modifiers: readonly Modifier[]): string {
  return modifiers
    .map((m) => {
      const cond = m.condition ? ` while ${m.condition}` : '';
      if (m.mode === 'advantage') return `advantage ${m.target}${cond}`;
      if (m.mode === 'disadvantage') return `disadvantage ${m.target}${cond}`;
      if (m.mode === 'grant') {
        if (m.target === 'resistance' && typeof m.value === 'string') {
          return `resistance ${m.value}${cond}`;
        }
        if (m.target === 'immunity' && typeof m.value === 'string') {
          return `immunity ${m.value}${cond}`;
        }
        if (m.target === 'proficiency' && typeof m.value === 'string') {
          return `proficiency ${m.value}${cond}`;
        }
        if (m.target === 'expertise' && typeof m.value === 'string') {
          return `expertise ${m.value}${cond}`;
        }
        return `${m.target} ${String(m.value)}${cond}`;
      }
      if (m.mode === 'set') return `set ${m.target} ${String(m.value)}${cond}`;
      const num = typeof m.value === 'number' ? m.value : Number(m.value) || 0;
      const sign = num >= 0 ? '+' : '';
      return `${sign}${num} ${m.target}${cond}`;
    })
    .join('\n');
}

export function cloneEntryWithNewId(entry: HomebrewEntry): HomebrewEntry {
  const newId = `hb-${entry.kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const copyName = `${entry.name} (Copy)`;
  switch (entry.kind) {
    case 'spell':
      return {
        ...entry,
        id: newId,
        name: copyName,
        spell: { ...entry.spell, id: newId, name: copyName },
      };
    case 'item':
      return {
        ...entry,
        id: newId,
        name: copyName,
        item: { ...entry.item, id: newId, name: copyName },
      };
    case 'trait':
      return {
        ...entry,
        id: newId,
        name: copyName,
        trait: { ...entry.trait, id: newId, name: copyName },
      };
    default:
      return {
        ...entry,
        id: newId,
        name: copyName,
      };
  }
}

export function extractEntryFormState(entry: HomebrewEntry): LoadedEntryFormState {
  switch (entry.kind) {
    case 'spell':
      return {
        name: entry.name,
        description: entry.spell.description,
        spellDraft: {
          level: entry.spell.level,
          school: entry.spell.school,
          castingTime: entry.spell.castingTime,
          range: entry.spell.range,
          concentration: entry.spell.concentration,
          ritual: entry.spell.ritual,
          alwaysPrepared: Boolean(entry.spell.alwaysPrepared),
          classes: entry.spell.classes ?? [],
        },
      };
    case 'item':
      return {
        name: entry.name,
        description: entry.item.notes ?? '',
        itemDraft: {
          kind: entry.item.kind,
          weightLb: entry.item.weightLb,
          armorClassBase: entry.item.armorClassBase ?? 0,
          damageDice: entry.item.damageDice ?? '',
          weaponMastery: entry.item.weaponMastery ?? '',
          requiresAttunement: entry.item.requiresAttunement,
        },
      };
    case 'feat':
      return {
        name: entry.name,
        description: entry.description,
        featCategory: entry.category ?? 'general',
        featGrants: {
          spellGrants: entry.spellGrants ?? [],
          choices: entry.choices ?? [],
        },
      };
    case 'species':
      return {
        name: entry.name,
        description: entry.description ?? '',
        speciesDraft: {
          creatureType: entry.creatureType ?? 'Humanoid',
          speed: entry.speed,
          size: entry.size,
          darkvision: entry.darkvision ?? 0,
          traitsText: entry.traits.join(', '),
          traitDetails: entry.traitDetails ?? [],
        },
      };
    case 'trait':
      return {
        name: entry.name,
        description: entry.trait.description,
        traitDraft: {
          category: entry.trait.category,
          actionEconomy: entry.trait.actionEconomy,
          traitTypeLabel: entry.trait.traitTypeLabel ?? '',
          repeatable: Boolean(entry.trait.repeatable),
          spellGrants: entry.trait.spellGrants ?? [],
          choices: entry.trait.choices ?? [],
          resource: entry.trait.resource,
          senses: entry.trait.senses,
          speeds: entry.trait.speeds,
          creatureTypeOverride: entry.trait.creatureTypeOverride,
          subTraits: entry.trait.subTraits ?? [],
          grantedSpells: entry.trait.grantedSpells,
        },
      };
    case 'background':
      return {
        name: entry.name,
        description: entry.description ?? '',
        backgroundDraft: {
          abilityOptions: entry.abilityOptions,
          originFeatName: entry.originFeatName,
          skillsText: entry.skillProficiencies.join(', '),
          toolProficiency: entry.toolProficiency ?? '',
          spellGrants: entry.spellGrants ?? [],
          choices: entry.choices ?? [],
        },
      };
    case 'class':
      return {
        name: entry.name,
        description: entry.description ?? '',
        classDraft: {
          hitDie: entry.hitDie,
          savePrimary: entry.savingThrows[0],
          saveSecondary: entry.savingThrows[1],
          primaryAbility: entry.primaryAbilities[0] ?? 'str',
          spellcastingAbility: entry.spellcastingAbility ?? '',
          weaponMasteryCount: entry.weaponMasteryCount ?? 0,
          featuresByLevel: entry.featuresByLevel ?? [],
        },
      };
    case 'subclass':
      return {
        name: entry.name,
        description: entry.description,
        parentClassId: entry.parentClassId,
        subclassFeatures: entry.featuresByLevel ?? [],
      };
  }
}
