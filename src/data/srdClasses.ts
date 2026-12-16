import { SRD_CLASS_FEATURES } from '@/data/srdClassFeatures';
import { SRD_SUBCLASS_FEATURES_A, SRD_SUBCLASS_RESOURCES_A } from '@/data/srdSubclassFeaturesA';
import { SRD_SUBCLASS_FEATURES_B, SRD_SUBCLASS_RESOURCES_B } from '@/data/srdSubclassFeaturesB';
import type { AbilityKey, LevelFeature, ResourcePool, ResourceTemplate } from '@/types';
import { SKILL_ABILITY_MAP } from '@/utils/statResolver';

const ALL_SKILL_SLUGS = Object.keys(SKILL_ABILITY_MAP);

export interface SrdSubclassTemplate {
  id: string;
  name: string;
  parentClassId: string;
  description: string;
  resourceTemplates?: ResourceTemplate[];
  featuresByLevel?: LevelFeature[];
}

export interface SrdClassTemplate {
  id: string;
  name: string;
  hitDie: 6 | 8 | 10 | 12;
  primaryAbilities: AbilityKey[];
  savingThrowProficiencies: [AbilityKey, AbilityKey];
  spellcastingAbility?: AbilityKey;
  weaponMasteryCount?: number;
  skillChoicesCount?: number;
  skillOptions?: string[];
  resourceTemplates: ResourceTemplate[];
  subclasses: SrdSubclassTemplate[];
  featuresByLevel?: LevelFeature[];
}

const RAW_SRD_CLASSES: readonly SrdClassTemplate[] = [
  {
    id: 'barbarian',
    name: 'Barbarian',
    hitDie: 12,
    primaryAbilities: ['str', 'con'],
    savingThrowProficiencies: ['str', 'con'],
    weaponMasteryCount: 2,
    skillChoicesCount: 2,
    skillOptions: ['animal-handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'],
    resourceTemplates: [
      { id: 'rage', name: 'Rage', max: 2, resetOn: 'long-rest', sourceLabel: 'Barbarian' },
    ],
    subclasses: [
      { id: 'berserker', name: 'Path of the Berserker', parentClassId: 'barbarian', description: 'Channel untamed fury into Frenzy and Mindless Rage.' },
      { id: 'wild-heart', name: 'Path of the Wild Heart', parentClassId: 'barbarian', description: 'Attune to primal beasts for Rage of the Wilds.' },
      { id: 'world-tree', name: 'Path of the World Tree', parentClassId: 'barbarian', description: 'Draw vitality and teleportation from Yggdrasil.' },
      { id: 'zealot', name: 'Path of the Zealot', parentClassId: 'barbarian', description: 'Strike with Divine Fury and defy death itself.' },
    ],
  },
  {
    id: 'bard',
    name: 'Bard',
    hitDie: 8,
    primaryAbilities: ['cha', 'dex'],
    savingThrowProficiencies: ['dex', 'cha'],
    spellcastingAbility: 'cha',
    skillChoicesCount: 3,
    skillOptions: ALL_SKILL_SLUGS,
    resourceTemplates: [
      {
        id: 'bardic-inspiration',
        name: 'Bardic Inspiration',
        max: 3,
        resetOn: 'long-rest',
        sourceLabel: 'Bard',
      },
    ],
    subclasses: [
      { id: 'dance', name: 'College of Dance', parentClassId: 'bard', description: 'Weave Dazzling Footwork and Unarmed Strikes into performance.' },
      { id: 'glamour', name: 'College of Glamour', parentClassId: 'bard', description: 'Beguile allies and foes with Feywild Mantle of Inspiration.' },
      { id: 'lore', name: 'College of Lore', parentClassId: 'bard', description: 'Master Cutting Words and additional Magical Secrets.' },
      { id: 'valor', name: 'College of Valor', parentClassId: 'bard', description: 'Blend martial prowess and Combat Inspiration on the front line.' },
    ],
  },
  {
    id: 'cleric',
    name: 'Cleric',
    hitDie: 8,
    primaryAbilities: ['wis', 'con'],
    savingThrowProficiencies: ['wis', 'cha'],
    spellcastingAbility: 'wis',
    skillChoicesCount: 2,
    skillOptions: ['history', 'insight', 'medicine', 'persuasion', 'religion'],
    resourceTemplates: [
      {
        id: 'channel-divinity',
        name: 'Channel Divinity',
        max: 2,
        resetOn: 'short-rest',
        sourceLabel: 'Cleric',
      },
    ],
    subclasses: [
      { id: 'life', name: 'Life Domain', parentClassId: 'cleric', description: 'Empower healing spells with Disciple of Life.' },
      { id: 'light', name: 'Light Domain', parentClassId: 'cleric', description: 'Wield Warding Flare and radiant fire against darkness.' },
      { id: 'trickery', name: 'Trickery Domain', parentClassId: 'cleric', description: 'Deceive foes with Invoke Duplicity and stealth.' },
      { id: 'war', name: 'War Domain', parentClassId: 'cleric', description: 'Channel War Priest strikes and Guided Strike.' },
    ],
  },
  {
    id: 'druid',
    name: 'Druid',
    hitDie: 8,
    primaryAbilities: ['wis', 'con'],
    savingThrowProficiencies: ['int', 'wis'],
    spellcastingAbility: 'wis',
    skillChoicesCount: 2,
    skillOptions: ['arcana', 'animal-handling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'],
    resourceTemplates: [
      {
        id: 'wild-shape',
        name: 'Wild Shape',
        max: 2,
        resetOn: 'short-rest',
        sourceLabel: 'Druid',
      },
    ],
    subclasses: [
      { id: 'land', name: 'Circle of the Land', parentClassId: 'druid', description: 'Channel terrain-attuned Circle Spells and Land’s Aid.' },
      { id: 'moon', name: 'Circle of the Moon', parentClassId: 'druid', description: 'Transform into powerful combat Circle Forms as a Bonus Action.' },
      { id: 'sea', name: 'Circle of the Sea', parentClassId: 'druid', description: 'Command Wrath of the Sea and oceanic tempests.' },
      { id: 'stars', name: 'Circle of the Stars', parentClassId: 'druid', description: 'Assume Starry Form (Archer, Chalice, Dragon) with Star Map.' },
    ],
  },
  {
    id: 'fighter',
    name: 'Fighter',
    hitDie: 10,
    primaryAbilities: ['str', 'dex'],
    savingThrowProficiencies: ['str', 'con'],
    weaponMasteryCount: 3,
    skillChoicesCount: 2,
    skillOptions: ['acrobatics', 'animal-handling', 'athletics', 'history', 'insight', 'intimidation', 'persuasion', 'perception', 'survival'],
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
    subclasses: [
      { id: 'battle-master', name: 'Battle Master', parentClassId: 'fighter', description: 'Execute tactical Combat Superiority Maneuvers.' },
      { id: 'champion', name: 'Champion', parentClassId: 'fighter', description: 'Expand Critical Hit range and Remarkable Athlete prowess.' },
      { id: 'eldritch-knight', name: 'Eldritch Knight', parentClassId: 'fighter', description: 'Fuse martial strikes with Wizard Abjuration and Evocation magic.' },
      { id: 'psi-warrior', name: 'Psi Warrior', parentClassId: 'fighter', description: 'Channel Psionic Energy Dice into Protective Field and Telekinetic strikes.' },
    ],
  },
  {
    id: 'monk',
    name: 'Monk',
    hitDie: 8,
    primaryAbilities: ['dex', 'wis'],
    savingThrowProficiencies: ['str', 'dex'],
    skillChoicesCount: 2,
    skillOptions: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'],
    resourceTemplates: [
      {
        id: 'focus-points',
        name: 'Focus Points',
        max: 2,
        resetOn: 'short-rest',
        sourceLabel: 'Monk',
      },
    ],
    subclasses: [
      { id: 'mercy', name: 'Warrior of Mercy', parentClassId: 'monk', description: 'Balance Hand of Healing and Hand of Harm.' },
      { id: 'shadow', name: 'Warrior of Shadow', parentClassId: 'monk', description: 'Manipulate Shadow Arts and teleport between shadows.' },
      { id: 'elements', name: 'Warrior of the Elements', parentClassId: 'monk', description: 'Extend elemental reach and unleash Elemental Attunement.' },
      { id: 'open-hand', name: 'Warrior of the Open Hand', parentClassId: 'monk', description: 'Master Open Hand Technique and Wholeness of Body.' },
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
    skillChoicesCount: 2,
    skillOptions: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'],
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
    subclasses: [
      { id: 'devotion', name: 'Oath of Devotion', parentClassId: 'paladin', description: 'Imbue weapons with Sacred Weapon and Aura of Devotion.' },
      { id: 'glory', name: 'Oath of Glory', parentClassId: 'paladin', description: 'Inspire allies with Inspiring Smite and Aura of Alacrity.' },
      { id: 'ancients', name: 'Oath of the Ancients', parentClassId: 'paladin', description: 'Shield allies with Nature’s Wrath and Aura of Warding.' },
      { id: 'vengeance', name: 'Oath of Vengeance', parentClassId: 'paladin', description: 'Pursue foes relentlessly with Vow of Enmity.' },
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
    skillChoicesCount: 3,
    skillOptions: ['animal-handling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'],
    resourceTemplates: [
      {
        id: 'favored-enemy',
        name: "Favored Enemy (Hunter's Mark)",
        max: 2,
        resetOn: 'long-rest',
        sourceLabel: 'Ranger',
      },
    ],
    subclasses: [
      { id: 'beast-master', name: 'Beast Master', parentClassId: 'ranger', description: 'Fight alongside a loyal Primal Companion.' },
      { id: 'fey-wanderer', name: 'Fey Wanderer', parentClassId: 'ranger', description: 'Channel Dreadful Strikes and Feywild charm.' },
      { id: 'gloom-stalker', name: 'Gloom Stalker', parentClassId: 'ranger', description: 'Ambush from darkness with Dread Ambusher and Umbral Sight.' },
      { id: 'hunter', name: 'Hunter', parentClassId: 'ranger', description: 'Adapt with Hunter’s Prey and Defensive Tactics.' },
    ],
  },
  {
    id: 'rogue',
    name: 'Rogue',
    hitDie: 8,
    primaryAbilities: ['dex', 'int'],
    savingThrowProficiencies: ['dex', 'int'],
    weaponMasteryCount: 2,
    skillChoicesCount: 4,
    skillOptions: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'persuasion', 'sleight-of-hand', 'stealth'],
    resourceTemplates: [],
    subclasses: [
      { id: 'arcane-trickster', name: 'Arcane Trickster', parentClassId: 'rogue', description: 'Combine Sneak Attack with Illusion and Enchantment spells.' },
      { id: 'assassin', name: 'Assassin', parentClassId: 'rogue', description: 'Strike first with Assassinate and Envenom Weapons.' },
      { id: 'soulknife', name: 'Soulknife', parentClassId: 'rogue', description: 'Manifest Psychic Blades and Psionic Energy Dice.' },
      { id: 'thief', name: 'Thief', parentClassId: 'rogue', description: 'Master Fast Hands, Second-Story Work, and Use Magic Device.' },
    ],
  },
  {
    id: 'sorcerer',
    name: 'Sorcerer',
    hitDie: 6,
    primaryAbilities: ['cha', 'con'],
    savingThrowProficiencies: ['con', 'cha'],
    spellcastingAbility: 'cha',
    skillChoicesCount: 2,
    skillOptions: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'],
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
    subclasses: [
      { id: 'aberrant', name: 'Aberrant Sorcery', parentClassId: 'sorcerer', description: 'Wield Psionic Spells and Telepathic Speech.' },
      { id: 'clockwork', name: 'Clockwork Sorcery', parentClassId: 'sorcerer', description: 'Enforce cosmic order with Restore Balance and Bastion of Law.' },
      { id: 'draconic', name: 'Draconic Sorcery', parentClassId: 'sorcerer', description: 'Gain Draconic Resilience and Elemental Affinity.' },
      { id: 'wild-magic', name: 'Wild Magic Sorcery', parentClassId: 'sorcerer', description: 'Bend luck with Tides of Chaos and Wild Magic Surges.' },
    ],
  },
  {
    id: 'warlock',
    name: 'Warlock',
    hitDie: 8,
    primaryAbilities: ['cha', 'con'],
    savingThrowProficiencies: ['wis', 'cha'],
    spellcastingAbility: 'cha',
    skillChoicesCount: 2,
    skillOptions: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'],
    resourceTemplates: [
      {
        id: 'magical-cunning',
        name: 'Magical Cunning',
        max: 1,
        resetOn: 'long-rest',
        sourceLabel: 'Warlock',
      },
    ],
    subclasses: [
      { id: 'archfey', name: 'Archfey Patron', parentClassId: 'warlock', description: 'Teleport and charm foes with Steps of the Fey.' },
      { id: 'celestial', name: 'Celestial Patron', parentClassId: 'warlock', description: 'Channel Healing Light and radiant Pact magic.' },
      { id: 'fiend', name: 'Fiend Patron', parentClassId: 'warlock', description: 'Reap Dark One’s Blessing and fiendish resilience.' },
      { id: 'great-old-one', name: 'Great Old One Patron', parentClassId: 'warlock', description: 'Project Awakened Mind and Psychic Spells.' },
    ],
  },
  {
    id: 'wizard',
    name: 'Wizard',
    hitDie: 6,
    primaryAbilities: ['int', 'con'],
    savingThrowProficiencies: ['int', 'wis'],
    spellcastingAbility: 'int',
    skillChoicesCount: 2,
    skillOptions: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion'],
    resourceTemplates: [
      {
        id: 'arcane-recovery',
        name: 'Arcane Recovery',
        max: 1,
        resetOn: 'long-rest',
        sourceLabel: 'Wizard',
      },
    ],
    subclasses: [
      { id: 'abjurer', name: 'Abjurer', parentClassId: 'wizard', description: 'Protect allies with Arcane Ward and Abjuration Savant.' },
      { id: 'diviner', name: 'Diviner', parentClassId: 'wizard', description: 'Foresee outcomes with Portent dice.' },
      { id: 'evoker', name: 'Evoker', parentClassId: 'wizard', description: 'Shape explosive spells safely around allies with Sculpt Spells.' },
      { id: 'illusionist', name: 'Illusionist', parentClassId: 'wizard', description: 'Weave Improved Illusions and Malleable Illusions.' },
    ],
  },
];

const SRD_SUBCLASS_FEATURES: Record<string, LevelFeature[]> = {
  ...SRD_SUBCLASS_FEATURES_A,
  ...SRD_SUBCLASS_FEATURES_B,
};

const SRD_SUBCLASS_RESOURCES: Record<string, ResourceTemplate[]> = {
  ...SRD_SUBCLASS_RESOURCES_A,
  ...SRD_SUBCLASS_RESOURCES_B,
};

export const SRD_CLASSES: readonly SrdClassTemplate[] = RAW_SRD_CLASSES.map((cls) => ({
  ...cls,
  featuresByLevel: cls.featuresByLevel ?? SRD_CLASS_FEATURES[cls.id],
  subclasses: cls.subclasses.map((sub) => {
    const key = `${sub.parentClassId}:${sub.id}`;
    return {
      ...sub,
      featuresByLevel: sub.featuresByLevel ?? SRD_SUBCLASS_FEATURES[key],
      resourceTemplates: sub.resourceTemplates ?? SRD_SUBCLASS_RESOURCES[key],
    };
  }),
}));

export const SRD_CLASS_MAP: Record<string, SrdClassTemplate> = Object.fromEntries(
  SRD_CLASSES.map((cls) => [cls.id, cls]),
);

export const SRD_SUBCLASSES: readonly SrdSubclassTemplate[] = SRD_CLASSES.flatMap(
  (cls) => cls.subclasses,
);

export const SRD_SUBCLASS_MAP: Record<string, SrdSubclassTemplate> = Object.fromEntries(
  SRD_SUBCLASSES.map((sub) => [`${sub.parentClassId}:${sub.id}`, sub]),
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
