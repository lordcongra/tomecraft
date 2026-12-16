import type { Item } from '@/types/equipment';
import type { Modifier } from '@/types/modifiers';
import type { ResourcePool, SpellSlotPool } from '@/types/resources';
import type {
  AbilityKey,
  ExhaustionLevel,
  FeatCategory,
  WeaponMastery,
} from '@/types/rules2024';
import type { Spell } from '@/types/spells';

/**
 * A single class/subclass progression entry for multiclass-capable characters.
 */
export interface ClassLevel {
  classId: string;
  className: string;
  subclassId?: string;
  subclassName?: string;
  level: number;
  hitDie: 6 | 8 | 10 | 12;
  hitDiceUsed: number;
}

/**
 * A selected feat (2024 categorized feats: Origin, General, Fighting Style, Epic Boon).
 */
export interface FeatEntry {
  id: string;
  name: string;
  category: FeatCategory;
  sourceLabel: string;
  modifiers: Modifier[];
  notes?: string;
}

/**
 * Optional per-character accent color overrides.
 */
export interface CharacterTheme {
  primary?: string;
  secondary?: string;
}

/**
 * Canonical 2024 D&D 5e character sheet model.
 */
export interface Character {
  id: string;
  name: string;
  species: string;
  background: string;
  theme?: CharacterTheme;
  classes: ClassLevel[];
  baseAbilities: Record<AbilityKey, number>;
  abilityBonuses: Record<AbilityKey, number>;
  hp: {
    current: number;
    max: number;
    temp: number;
  };
  deathSaves: {
    successes: 0 | 1 | 2 | 3;
    failures: 0 | 1 | 2 | 3;
  };
  heroicInspiration: boolean;
  exhaustion: ExhaustionLevel;
  conditions: string[];
  concentratingOn?: string;
  proficientSkills: string[];
  expertiseSkills: string[];
  savingThrowProficiencies: AbilityKey[];
  weaponMasteries: WeaponMastery[];
  feats: FeatEntry[];
  resources: ResourcePool[];
  spellSlots: SpellSlotPool[];
  spellSlotsManualOverride?: boolean;
  spells: Spell[];
  inventory: Item[];
  currency: {
    cp: number;
    sp: number;
    ep: number;
    gp: number;
    pp: number;
  };
  customModifiers: Modifier[];
  resolvedChoices?: Record<string, string[]>;
  speciesTraitRanks?: Record<string, number>;
  notes: string;
  updatedAt: string;
}
