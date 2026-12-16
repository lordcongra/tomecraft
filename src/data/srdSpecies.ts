import type { Modifier, SpeciesTraitDetail } from '@/types';

export interface SrdSpeciesTemplate {
  id: string;
  name: string;
  creatureType?: string;
  speed: number;
  size: 'Small' | 'Medium' | 'Small or Medium';
  darkvision?: number;
  traits: string[];
  traitDetails?: SpeciesTraitDetail[];
  description: string;
  modifiers: Modifier[];
}

export const SRD_SPECIES: readonly SrdSpeciesTemplate[] = [
  {
    id: 'aasimar',
    name: 'Aasimar',
    speed: 30,
    size: 'Small or Medium',
    darkvision: 60,
    traits: ['Celestial Resistance', 'Darkvision (60 ft.)', 'Healing Hands', 'Light Bearer', 'Celestial Revelation'],
    description: 'Mortals carrying a spark of the Upper Planes, able to heal and channel celestial radiance.',
    modifiers: [],
  },
  {
    id: 'dragonborn',
    name: 'Dragonborn',
    speed: 30,
    size: 'Medium',
    darkvision: 60,
    traits: ['Draconic Ancestry', 'Breath Weapon', 'Damage Resistance', 'Darkvision (60 ft.)', 'Draconic Flight'],
    description: 'Draconic humanoids wielding elemental breath weapons and ancestral resilience.',
    modifiers: [],
  },
  {
    id: 'dwarf',
    name: 'Dwarf',
    speed: 30,
    size: 'Medium',
    darkvision: 120,
    traits: ['Darkvision (120 ft.)', 'Dwarven Resilience', 'Dwarven Toughness (+1 HP/level)', 'Stonecunning'],
    description: 'Stout, resilient folk forged in stone with poison resistance and extra vitality.',
    modifiers: [],
  },
  {
    id: 'elf',
    name: 'Elf',
    speed: 30,
    size: 'Medium',
    darkvision: 60,
    traits: ['Darkvision (60 ft.)', 'Elven Lineage (Drow/High/Wood)', 'Fey Ancestry', 'Keen Senses', 'Trance'],
    description: 'Fey-touched, long-lived people attuned to magic, perception, and the Trance.',
    modifiers: [],
  },
  {
    id: 'gnome',
    name: 'Gnome',
    speed: 30,
    size: 'Small',
    darkvision: 60,
    traits: ['Darkvision (60 ft.)', 'Gnomish Cunning', 'Gnomish Lineage (Forest/Rock)'],
    description: 'Clever, curious folk with advantage on mental saving throws against magic.',
    modifiers: [],
  },
  {
    id: 'goliath',
    name: 'Goliath',
    speed: 35,
    size: 'Medium',
    traits: ['Giant Ancestry', 'Large Form (Level 5)', 'Powerful Build', 'Speed 35 ft.'],
    description: 'Towering descendants of giants with 35 ft. speed and supernatural Giant Ancestry.',
    modifiers: [],
  },
  {
    id: 'halfling',
    name: 'Halfling',
    speed: 30,
    size: 'Small',
    traits: ['Brave', 'Halfling Nimbleness', 'Luck (reroll natural 1s)', 'Naturally Stealthy'],
    description: 'Resourceful, lucky folk who slip past larger foes and shrug off fear.',
    modifiers: [],
  },
  {
    id: 'human',
    name: 'Human',
    speed: 30,
    size: 'Small or Medium',
    traits: ['Resourceful (Heroic Inspiration on Long Rest)', 'Skillful (1 Bonus Skill)', 'Versatile (1 Origin Feat)'],
    description: 'Adaptable and ambitious, gaining a bonus Skill proficiency and an extra Origin Feat.',
    modifiers: [],
  },
  {
    id: 'orc',
    name: 'Orc',
    speed: 30,
    size: 'Medium',
    darkvision: 120,
    traits: ['Adrenaline Rush', 'Darkvision (120 ft.)', 'Relentless Endurance'],
    description: 'Fierce survivors able to dash as a Bonus Action and endure lethal blows at 1 HP.',
    modifiers: [],
  },
  {
    id: 'tiefling',
    name: 'Tiefling',
    speed: 30,
    size: 'Small or Medium',
    darkvision: 60,
    traits: ['Darkvision (60 ft.)', 'Fiendish Legacy (Abyssal/Chthonic/Infernal)', 'Otherworldly Presence (Thaumaturgy)'],
    description: 'Planar-touched mortals bearing a Fiendish Legacy of spells and elemental resistance.',
    modifiers: [],
  },
];

export const SRD_SPECIES_MAP: Record<string, SrdSpeciesTemplate> = Object.fromEntries(
  SRD_SPECIES.map((s) => [s.id, s]),
);
