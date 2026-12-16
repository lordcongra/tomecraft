import type { AbilityKey, ResourcePool } from '@/types';

export interface SrdClassTemplate {
  id: string;
  name: string;
  hitDie: 6 | 8 | 10 | 12;
  primaryAbilities: AbilityKey[];
  savingThrowProficiencies: [AbilityKey, AbilityKey];
  spellcastingAbility?: AbilityKey;
  weaponMasteryCount?: number;
  resourceTemplates: Omit<ResourcePool, 'current'>[];
}

export const SRD_CLASSES: readonly SrdClassTemplate[] = [
  {
    id: 'barbarian',
    name: 'Barbarian',
    hitDie: 12,
    primaryAbilities: ['str', 'con'],
    savingThrowProficiencies: ['str', 'con'],
    weaponMasteryCount: 2,
    resourceTemplates: [
      { id: 'rage', name: 'Rage', max: 2, resetOn: 'long-rest', sourceLabel: 'Barbarian' },
    ],
  },
  {
    id: 'bard',
    name: 'Bard',
    hitDie: 8,
    primaryAbilities: ['cha', 'dex'],
    savingThrowProficiencies: ['dex', 'cha'],
    spellcastingAbility: 'cha',
    resourceTemplates: [
      {
        id: 'bardic-inspiration',
        name: 'Bardic Inspiration',
        max: 3,
        resetOn: 'long-rest',
        sourceLabel: 'Bard',
      },
    ],
  },
  {
    id: 'cleric',
    name: 'Cleric',
    hitDie: 8,
    primaryAbilities: ['wis', 'con'],
    savingThrowProficiencies: ['wis', 'cha'],
    spellcastingAbility: 'wis',
    resourceTemplates: [
      {
        id: 'channel-divinity',
        name: 'Channel Divinity',
        max: 2,
        resetOn: 'short-rest',
        sourceLabel: 'Cleric',
      },
    ],
  },
  {
    id: 'druid',
    name: 'Druid',
    hitDie: 8,
    primaryAbilities: ['wis', 'con'],
    savingThrowProficiencies: ['int', 'wis'],
    spellcastingAbility: 'wis',
    resourceTemplates: [
      {
        id: 'wild-shape',
        name: 'Wild Shape',
        max: 2,
        resetOn: 'short-rest',
        sourceLabel: 'Druid',
      },
    ],
  },
  {
    id: 'fighter',
    name: 'Fighter',
    hitDie: 10,
    primaryAbilities: ['str', 'dex'],
    savingThrowProficiencies: ['str', 'con'],
    weaponMasteryCount: 3,
    resourceTemplates: [
      {
        id: 'second-wind',
        name: 'Second Wind',
        max: 2,
        resetOn: 'short-rest',
        sourceLabel: 'Fighter',
      },
      {
        id: 'action-surge',
        name: 'Action Surge',
        max: 1,
        resetOn: 'short-rest',
        sourceLabel: 'Fighter',
      },
    ],
  },
  {
    id: 'monk',
    name: 'Monk',
    hitDie: 8,
    primaryAbilities: ['dex', 'wis'],
    savingThrowProficiencies: ['str', 'dex'],
    resourceTemplates: [
      {
        id: 'focus-points',
        name: 'Focus Points',
        max: 2,
        resetOn: 'short-rest',
        sourceLabel: 'Monk',
      },
    ],
  },
  {
    id: 'paladin',
    name: 'Paladin',
    hitDie: 10,
    primaryAbilities: ['str', 'cha'],
    savingThrowProficiencies: ['wis', 'cha'],
    spellcastingAbility: 'cha',
    weaponMasteryCount: 2,
    resourceTemplates: [
      {
        id: 'lay-on-hands',
        name: 'Lay on Hands (HP Pool)',
        max: 5,
        resetOn: 'long-rest',
        sourceLabel: 'Paladin',
      },
      {
        id: 'channel-divinity',
        name: 'Channel Divinity',
        max: 2,
        resetOn: 'short-rest',
        sourceLabel: 'Paladin',
      },
    ],
  },
  {
    id: 'ranger',
    name: 'Ranger',
    hitDie: 10,
    primaryAbilities: ['dex', 'wis'],
    savingThrowProficiencies: ['str', 'dex'],
    spellcastingAbility: 'wis',
    weaponMasteryCount: 2,
    resourceTemplates: [
      {
        id: 'favored-enemy',
        name: "Favored Enemy (Hunter's Mark)",
        max: 2,
        resetOn: 'long-rest',
        sourceLabel: 'Ranger',
      },
    ],
  },
  {
    id: 'rogue',
    name: 'Rogue',
    hitDie: 8,
    primaryAbilities: ['dex', 'int'],
    savingThrowProficiencies: ['dex', 'int'],
    weaponMasteryCount: 2,
    resourceTemplates: [],
  },
  {
    id: 'sorcerer',
    name: 'Sorcerer',
    hitDie: 6,
    primaryAbilities: ['cha', 'con'],
    savingThrowProficiencies: ['con', 'cha'],
    spellcastingAbility: 'cha',
    resourceTemplates: [
      {
        id: 'sorcery-points',
        name: 'Sorcery Points',
        max: 2,
        resetOn: 'long-rest',
        sourceLabel: 'Sorcerer',
      },
      {
        id: 'innate-sorcery',
        name: 'Innate Sorcery',
        max: 2,
        resetOn: 'long-rest',
        sourceLabel: 'Sorcerer',
      },
    ],
  },
  {
    id: 'warlock',
    name: 'Warlock',
    hitDie: 8,
    primaryAbilities: ['cha', 'con'],
    savingThrowProficiencies: ['wis', 'cha'],
    spellcastingAbility: 'cha',
    resourceTemplates: [
      {
        id: 'magical-cunning',
        name: 'Magical Cunning',
        max: 1,
        resetOn: 'long-rest',
        sourceLabel: 'Warlock',
      },
    ],
  },
  {
    id: 'wizard',
    name: 'Wizard',
    hitDie: 6,
    primaryAbilities: ['int', 'con'],
    savingThrowProficiencies: ['int', 'wis'],
    spellcastingAbility: 'int',
    resourceTemplates: [
      {
        id: 'arcane-recovery',
        name: 'Arcane Recovery',
        max: 1,
        resetOn: 'long-rest',
        sourceLabel: 'Wizard',
      },
    ],
  },
];

export const SRD_CLASS_MAP: Record<string, SrdClassTemplate> = Object.fromEntries(
  SRD_CLASSES.map((cls) => [cls.id, cls]),
);

export function createClassResourcePools(classId: string): ResourcePool[] {
  const template = SRD_CLASS_MAP[classId];
  if (!template) {
    return [];
  }
  return template.resourceTemplates.map((pool) => ({
    ...pool,
    current: pool.max,
  }));
}
