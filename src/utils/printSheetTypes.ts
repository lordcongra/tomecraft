import type { AbilityKey, Character, WeaponMastery } from '@/types';
import type { CatalogClass, CatalogSpecies, CatalogSubclass } from '@/utils/catalogResolver';
import type { ResolvedCharacterStats } from '@/utils/statResolver';

export interface PrintSheetInput {
  character: Character;
  stats: ResolvedCharacterStats;
  species?: CatalogSpecies;
  classes?: CatalogClass[];
  subclasses?: CatalogSubclass[];
}

export interface PrintSpellEntry {
  id: string;
  name: string;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  components: string;
  description: string;
  higherLevels?: string;
}

export interface PrintTraitEntry {
  id: string;
  name: string;
  source: string;
  description: string;
}

export interface PrintWeaponAttack {
  id: string;
  name: string;
  equipped: boolean;
  toHit: number;
  damageFormula: string;
  damageType: string;
  mastery?: string;
  masteryUnlocked: boolean;
  notes?: string;
}

export interface PrintSheetData {
  identity: {
    name: string;
    level: number;
    speciesName: string;
    classSummary: string;
    background: string;
    size?: string;
    creatureType?: string;
    heroicInspiration: boolean;
    exhaustion: number;
    conditions: string[];
    concentratingOn?: string;
  };
  combatVitals: {
    ac: number;
    maxHp: number;
    currentHp: number;
    tempHp: number;
    hitDice: Array<{ className: string; total: number; remaining: number; die: string }>;
    initiative: number;
    proficiencyBonus: number;
    speeds: { walk: number; fly: number; swim: number; climb: number };
    darkvision: number | null;
    abilities: Array<{ key: AbilityKey; label: string; score: number; modifier: number }>;
    savingThrows: Array<{ key: AbilityKey; label: string; bonus: number; proficient: boolean }>;
    resistancesAndImmunities: string[];
    weaponMasteries: Array<{ id: WeaponMastery; name: string; trigger: string; summary: string }>;
    resources: Array<{ id: string; name: string; current: number; max: number; resetOn: string }>;
    spellSlots: Array<{ level: number; current: number; max: number }>;
  };
  actions: {
    weaponAttacks: PrintWeaponAttack[];
    standardManeuvers: Array<{ name: string; summary: string }>;
    spells: PrintSpellEntry[];
    traits: PrintTraitEntry[];
  };
  bonusActions: {
    spells: PrintSpellEntry[];
    traits: PrintTraitEntry[];
  };
  reactions: {
    standardReactions: Array<{ name: string; summary: string }>;
    spells: PrintSpellEntry[];
    traits: PrintTraitEntry[];
  };
  spellsByLevel: {
    spellSaveDc: number;
    spellAttackBonus: number;
    levels: Array<{
      level: number;
      label: string;
      slotsCurrent?: number;
      slotsMax?: number;
      spells: PrintSpellEntry[];
    }>;
  };
  skillsFeatsAndPassives: {
    skills: Array<{
      id: string;
      name: string;
      ability: AbilityKey;
      bonus: number;
      proficient: boolean;
      expertise: boolean;
    }>;
    feats: Array<{
      id: string;
      name: string;
      category: string;
      sourceLabel: string;
      description: string;
    }>;
    passiveTraits: PrintTraitEntry[];
  };
}

export const ABILITY_LABELS: Record<AbilityKey, string> = {
  str: 'STR',
  dex: 'DEX',
  con: 'CON',
  int: 'INT',
  wis: 'WIS',
  cha: 'CHA',
};

export const STANDARD_2024_MANEUVERS: ReadonlyArray<{ name: string; summary: string }> = [
  {
    name: 'Unarmed Strike',
    summary: 'Damage (1 + STR bludgeoning), Grapple (STR/DEX save vs DC 8 + STR + PB), or Shove (prone or 5 ft push).',
  },
  { name: 'Dash', summary: 'Gain extra movement equal to your Speed for the current turn.' },
  { name: 'Disengage', summary: 'Your movement does not provoke Opportunity Attacks for the rest of the turn.' },
  { name: 'Dodge', summary: 'Until your next turn, attacks against you have Disadvantage and you have Advantage on DEX saves.' },
  { name: 'Help', summary: 'Aid an ally on an ability check or attack roll (within 5 ft of target) with Advantage.' },
  { name: 'Hide', summary: 'Make a DC 15 Dexterity (Stealth) check while Heavily Obscured or behind Cover.' },
  { name: 'Ready', summary: 'Prepare an Action or movement to trigger on a perceivable circumstance using your Reaction.' },
  { name: 'Search', summary: 'Make a Wisdom check (Insight, Medicine, Perception, or Survival) to discern something.' },
  { name: 'Study', summary: 'Make an Intelligence check (Arcana, History, Investigation, Nature, or Religion) to recall lore.' },
  { name: 'Influence', summary: 'Make a Charisma (Deception, Intimidation, Performance, Persuasion) or Wisdom (Animal Handling) check.' },
  { name: 'Utilize', summary: 'Use a nonmagical object or special feature of an item.' },
];

export const STANDARD_2024_REACTIONS: ReadonlyArray<{ name: string; summary: string }> = [
  {
    name: 'Opportunity Attack',
    summary: 'Make one melee attack with a weapon or Unarmed Strike when a creature you can see leaves your reach.',
  },
];
