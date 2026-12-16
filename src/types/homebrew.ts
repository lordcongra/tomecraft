import type { Item } from '@/types/equipment';
import type { Modifier } from '@/types/modifiers';
import type { ResourcePool } from '@/types/resources';
import type { AbilityKey, ActionEconomy, FeatCategory } from '@/types/rules2024';
import type { Spell } from '@/types/spells';

export type HomebrewEntryKind =
  | 'feat'
  | 'item'
  | 'spell'
  | 'species'
  | 'trait'
  | 'background'
  | 'class'
  | 'subclass';

export type ResourceTemplate = Omit<ResourcePool, 'current'>;

export interface LevelFeature {
  level: number;
  name: string;
  description: string;
  actionEconomy?: ActionEconomy;
  spellGrants?: TraitSpellGrant[];
  choices?: TraitChoiceGrant[];
}

export type SpeciesTraitCategory = 'combat' | 'exploration' | 'roleplaying' | 'general';

export type SpellcastingAbilityRule = 'int' | 'wis' | 'cha' | 'choice' | 'class-tied';

export interface TraitSpellGrant {
  /** Specific spell name (including homebrew), if fixed rather than a pool choice */
  spellName?: string;
  /** Number of spells or cantrips granted (default 1) */
  count?: number;
  /** 0 for cantrip, 1..9 for leveled spell */
  spellLevel?: number;
  /** Class or subclass spell list pool (e.g., 'Wizard', 'any', or subclass name) */
  spellList?: string;
  /** School restrictions (e.g., ['illusion', 'enchantment']) */
  schools?: string[];
  /** Character level at which this grant unlocks (e.g., 1, 3, 5) */
  unlockLevel?: number;
  /** Free cast frequency without expending a spell slot */
  castFrequency?: '1/Long Rest' | '1/Short Rest' | 'at-will';
  /** Spellcasting ability rule */
  abilityRule?: SpellcastingAbilityRule;
  /** Optional mapping from chosen casting ability to allowed class spell lists */
  abilitySpellListMap?: Partial<Record<'int' | 'wis' | 'cha', string[]>>;
  /** True when the spell is always prepared */
  alwaysPrepared?: boolean;
}

export type TraitChoiceKind =
  | 'ability'
  | 'skill'
  | 'tool'
  | 'language'
  | 'damage-type'
  | 'spell'
  | 'save-advantage';

export interface TraitChoiceGrant {
  kind: TraitChoiceKind;
  count: number;
  options?: string[];
  proficiencyLevel?: 'proficiency' | 'expertise';
  notes?: string;
}

export interface TraitResourceGrant {
  usesFormula: '1' | 'pb' | '2x-pb' | 'ability-mod';
  recharge: 'short' | 'long';
  ability?: AbilityKey;
}

export interface TraitSenses {
  darkvision?: number;
  blindsight?: number;
  tremorsense?: number;
}

export interface TraitSpeeds {
  fly?: number;
  swim?: number;
  climb?: number;
  walkDelta?: number;
}

export interface SpeciesSubTrait {
  id: string;
  name: string;
  description: string;
  modifiers: Modifier[];
  actionEconomy?: ActionEconomy;
  unlockAtRank?: number;
  grantedSpells?: string[];
  spellGrants?: TraitSpellGrant[];
  choices?: TraitChoiceGrant[];
  resource?: TraitResourceGrant;
  senses?: TraitSenses;
  speeds?: TraitSpeeds;
}

export interface SpeciesTraitDetail {
  id: string;
  name: string;
  category: SpeciesTraitCategory;
  description: string;
  modifiers: Modifier[];
  subTraits?: SpeciesSubTrait[];
  actionEconomy?: ActionEconomy;
  grantedSpells?: string[];
  traitTypeLabel?: string;
  spellGrants?: TraitSpellGrant[];
  choices?: TraitChoiceGrant[];
  resource?: TraitResourceGrant;
  creatureTypeOverride?: string;
  senses?: TraitSenses;
  speeds?: TraitSpeeds;
  repeatable?: boolean;
}

/**
 * A single authored or imported homebrew entity.
 */
export type HomebrewEntry =
  | {
      id: string;
      kind: 'feat';
      name: string;
      category?: FeatCategory;
      description: string;
      modifiers: Modifier[];
      spellGrants?: TraitSpellGrant[];
      choices?: TraitChoiceGrant[];
    }
  | {
      id: string;
      kind: 'item';
      name: string;
      item: Item;
    }
  | {
      id: string;
      kind: 'spell';
      name: string;
      spell: Spell;
    }
  | {
      id: string;
      kind: 'species';
      name: string;
      creatureType?: string;
      speed: number;
      size: 'Small' | 'Medium' | 'Small or Medium';
      darkvision?: number;
      traits: string[];
      traitDetails?: SpeciesTraitDetail[];
      description?: string;
      modifiers: Modifier[];
    }
  | {
      id: string;
      kind: 'background';
      name: string;
      abilityOptions: AbilityKey[];
      originFeatId?: string;
      originFeatName: string;
      skillProficiencies: string[];
      toolProficiency?: string;
      description?: string;
      modifiers: Modifier[];
      spellGrants?: TraitSpellGrant[];
      choices?: TraitChoiceGrant[];
    }
  | {
      id: string;
      kind: 'class';
      name: string;
      hitDie: 6 | 8 | 10 | 12;
      savingThrows: [AbilityKey, AbilityKey];
      primaryAbilities: AbilityKey[];
      spellcastingAbility?: AbilityKey;
      weaponMasteryCount?: number;
      resourceTemplates: ResourceTemplate[];
      description?: string;
      featuresByLevel?: LevelFeature[];
    }
  | {
      id: string;
      kind: 'subclass';
      name: string;
      parentClassId: string;
      description: string;
      modifiers: Modifier[];
      resourceTemplates?: ResourceTemplate[];
      featuresByLevel?: LevelFeature[];
    }
  | {
      id: string;
      kind: 'trait';
      name: string;
      trait: SpeciesTraitDetail;
    };

/**
 * A portable collection of homebrew content with schema versioning.
 */
export interface HomebrewPack {
  id: string;
  name: string;
  version: string;
  author: string;
  ruleset: '2024' | '2014-adapted';
  entries: HomebrewEntry[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Diagnostic report produced when adapting 2014 5e content to 2024 rules.
 */
export interface Adapter2014Report {
  packId: string;
  convertedCount: number;
  warnings: string[];
  appliedRules: string[];
}
