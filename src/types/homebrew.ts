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
  | 'background'
  | 'class'
  | 'subclass';

export type ResourceTemplate = Omit<ResourcePool, 'current'>;

export interface LevelFeature {
  level: number;
  name: string;
  description: string;
}

export type SpeciesTraitCategory = 'combat' | 'exploration' | 'roleplaying' | 'general';

export interface SpeciesSubTrait {
  id: string;
  name: string;
  description: string;
  modifiers: Modifier[];
  actionEconomy?: ActionEconomy;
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
