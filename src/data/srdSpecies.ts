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
    traitDetails: [
      { id: 'celestial-resistance', name: 'Celestial Resistance', category: 'combat', description: 'You have Resistance to Necrotic damage and Radiant damage.', modifiers: [] },
      { id: 'darkvision', name: 'Darkvision', category: 'exploration', description: 'You have Darkvision with a range of 60 feet.', modifiers: [], senses: { darkvision: 60 } },
      { id: 'healing-hands', name: 'Healing Hands', category: 'combat', actionEconomy: 'action', description: 'As a Magic action, touch a creature and roll d4s equal to your Proficiency Bonus to restore Hit Points (1/Long Rest).', modifiers: [], resource: { usesFormula: '1', recharge: 'long' } },
      { id: 'light-bearer', name: 'Light Bearer', category: 'general', description: 'You know the Light cantrip. Charisma is your spellcasting ability for it.', modifiers: [], grantedSpells: ['Light'] },
      { id: 'celestial-revelation', name: 'Celestial Revelation', category: 'combat', actionEconomy: 'bonus-action', description: 'At level 3, transform as a Bonus Action for 1 minute (Heavenly Wings, Inner Radiance, or Necrotic Shroud) once per Long Rest.', modifiers: [], resource: { usesFormula: '1', recharge: 'long' } },
    ],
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
    traitDetails: [
      {
        id: 'draconic-ancestry',
        name: 'Draconic Ancestry',
        category: 'general',
        description: 'Choose a dragon ancestry to determine the damage type of your Breath Weapon and Damage Resistance.',
        modifiers: [],
        choices: [{ kind: 'damage-type', count: 1, options: ['Acid', 'Cold', 'Fire', 'Lightning', 'Poison'] }],
      },
      { id: 'breath-weapon', name: 'Breath Weapon', category: 'combat', actionEconomy: 'action', description: 'Replace one attack with an elemental exhalation (15-ft. cone or 30-ft. line, DEX save). Uses equal to Proficiency Bonus per Long Rest.', modifiers: [], resource: { usesFormula: 'pb', recharge: 'long' } },
      { id: 'damage-resistance', name: 'Damage Resistance', category: 'combat', description: 'You have Resistance to the damage type determined by your Draconic Ancestry.', modifiers: [] },
      { id: 'darkvision', name: 'Darkvision', category: 'exploration', description: 'You have Darkvision with a range of 60 feet.', modifiers: [], senses: { darkvision: 60 } },
      { id: 'draconic-flight', name: 'Draconic Flight', category: 'exploration', actionEconomy: 'bonus-action', description: 'At level 5, sprout spectral wings as a Bonus Action to gain a Fly Speed equal to your Speed for 10 minutes (1/Long Rest).', modifiers: [], resource: { usesFormula: '1', recharge: 'long' } },
    ],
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
    traitDetails: [
      { id: 'darkvision', name: 'Darkvision', category: 'exploration', description: 'You have Darkvision with a range of 120 feet.', modifiers: [], senses: { darkvision: 120 } },
      { id: 'dwarven-resilience', name: 'Dwarven Resilience', category: 'combat', description: 'You have Resistance to Poison damage and Advantage on saving throws to avoid or end the Poisoned condition.', modifiers: [] },
      {
        id: 'dwarven-toughness',
        name: 'Dwarven Toughness',
        category: 'combat',
        description: 'Your Hit Point maximum increases by 1, and it increases by 1 again whenever you gain a level.',
        modifiers: [
          { id: 'dwarven-toughness-hp', sourceId: 'species', sourceLabel: 'Dwarven Toughness', target: 'maxHp', value: 1, stacking: 'stack', notes: '+1 HP per character level' },
        ],
      },
      { id: 'stonecunning', name: 'Stonecunning', category: 'exploration', actionEconomy: 'bonus-action', description: 'As a Bonus Action, gain Tremorsense out to 60 feet for 10 minutes while touching stone (PB/Long Rest).', modifiers: [], resource: { usesFormula: 'pb', recharge: 'long' } },
    ],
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
    traitDetails: [
      { id: 'darkvision', name: 'Darkvision', category: 'exploration', description: 'You have Darkvision with a range of 60 feet.', modifiers: [], senses: { darkvision: 60 } },
      {
        id: 'elven-lineage',
        name: 'Elven Lineage',
        category: 'general',
        description: 'Choose Drow (Dancing Lights), High Elf (Prestidigitation), or Wood Elf (Druidcraft, +5 ft. Speed), unlocking higher-level spells at levels 3 and 5.',
        modifiers: [],
        spellGrants: [{ count: 1, spellLevel: 0, spellList: 'any', abilityRule: 'choice', alwaysPrepared: true }],
      },
      { id: 'fey-ancestry', name: 'Fey Ancestry', category: 'combat', description: 'You have Advantage on saving throws you make to avoid or end the Charmed condition.', modifiers: [] },
      {
        id: 'keen-senses',
        name: 'Keen Senses',
        category: 'exploration',
        description: 'You have proficiency in the Insight, Perception, or Survival skill.',
        modifiers: [],
        choices: [{ kind: 'skill', count: 1, options: ['insight', 'perception', 'survival'], proficiencyLevel: 'proficiency' }],
      },
      { id: 'trance', name: 'Trance', category: 'roleplaying', description: 'You do not need to sleep, and magic cannot put you to sleep. You can finish a Long Rest in 4 hours.', modifiers: [] },
    ],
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
    traitDetails: [
      { id: 'darkvision', name: 'Darkvision', category: 'exploration', description: 'You have Darkvision with a range of 60 feet.', modifiers: [], senses: { darkvision: 60 } },
      {
        id: 'gnomish-cunning',
        name: 'Gnomish Cunning',
        category: 'combat',
        description: 'You have Advantage on Intelligence, Wisdom, and Charisma saving throws.',
        modifiers: [
          { id: 'gnomish-cunning-int', sourceId: 'species', sourceLabel: 'Gnomish Cunning', target: 'save.int', value: 0, stacking: 'advantage' },
          { id: 'gnomish-cunning-wis', sourceId: 'species', sourceLabel: 'Gnomish Cunning', target: 'save.wis', value: 0, stacking: 'advantage' },
          { id: 'gnomish-cunning-cha', sourceId: 'species', sourceLabel: 'Gnomish Cunning', target: 'save.cha', value: 0, stacking: 'advantage' },
        ],
      },
      {
        id: 'gnomish-lineage',
        name: 'Gnomish Lineage',
        category: 'general',
        description: 'Choose Forest Gnome (Minor Illusion, Speak with Animals) or Rock Gnome (Mending, Prestidigitation).',
        modifiers: [],
        spellGrants: [{ count: 1, spellLevel: 0, spellList: 'any', abilityRule: 'choice', alwaysPrepared: true }],
      },
    ],
  },
  {
    id: 'goliath',
    name: 'Goliath',
    speed: 35,
    size: 'Medium',
    traits: ['Giant Ancestry', 'Large Form (Level 5)', 'Powerful Build', 'Speed 35 ft.'],
    description: 'Towering descendants of giants with 35 ft. speed and supernatural Giant Ancestry.',
    modifiers: [],
    traitDetails: [
      { id: 'giant-ancestry', name: 'Giant Ancestry', category: 'combat', description: 'Choose a supernatural giant boon (Cloud, Fire, Frost, Hill, Stone, or Storm) usable PB times per Long Rest.', modifiers: [], resource: { usesFormula: 'pb', recharge: 'long' } },
      { id: 'large-form', name: 'Large Form', category: 'combat', actionEconomy: 'bonus-action', description: 'At level 5, change your size to Large as a Bonus Action for 10 minutes, gaining Advantage on Strength checks and +10 ft. Speed (1/Long Rest).', modifiers: [], resource: { usesFormula: '1', recharge: 'long' } },
      { id: 'powerful-build', name: 'Powerful Build', category: 'exploration', description: 'Advantage on ability checks to end the Grappled condition, and count as one size larger for carrying capacity.', modifiers: [] },
    ],
  },
  {
    id: 'halfling',
    name: 'Halfling',
    speed: 30,
    size: 'Small',
    traits: ['Brave', 'Halfling Nimbleness', 'Luck (reroll natural 1s)', 'Naturally Stealthy'],
    description: 'Resourceful, lucky folk who slip past larger foes and shrug off fear.',
    modifiers: [],
    traitDetails: [
      { id: 'brave', name: 'Brave', category: 'combat', description: 'You have Advantage on saving throws you make to avoid or end the Frightened condition.', modifiers: [] },
      { id: 'halfling-nimbleness', name: 'Halfling Nimbleness', category: 'exploration', description: 'You can move through the space of any creature that is of a size larger than yours.', modifiers: [] },
      { id: 'luck', name: 'Luck', category: 'general', description: 'When you roll a 1 on the d20 of a D20 Test, you can reroll the die and must use the new roll.', modifiers: [] },
      { id: 'naturally-stealthy', name: 'Naturally Stealthy', category: 'exploration', description: 'You can take the Hide action even when you are obscured only by a creature at least one size larger than you.', modifiers: [] },
    ],
  },
  {
    id: 'human',
    name: 'Human',
    speed: 30,
    size: 'Small or Medium',
    traits: ['Resourceful (Heroic Inspiration on Long Rest)', 'Skillful (1 Bonus Skill)', 'Versatile (1 Origin Feat)'],
    description: 'Adaptable and ambitious, gaining a bonus Skill proficiency and an extra Origin Feat.',
    modifiers: [],
    traitDetails: [
      { id: 'resourceful', name: 'Resourceful', category: 'general', description: 'You gain Heroic Inspiration whenever you finish a Long Rest.', modifiers: [] },
      {
        id: 'skillful',
        name: 'Skillful',
        category: 'general',
        description: 'You gain proficiency in one skill of your choice.',
        modifiers: [],
        choices: [{ kind: 'skill', count: 1, proficiencyLevel: 'proficiency' }],
      },
      { id: 'versatile', name: 'Versatile', category: 'general', description: 'You gain an Origin feat of your choice (Skilled is recommended).', modifiers: [] },
    ],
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
    traitDetails: [
      { id: 'adrenaline-rush', name: 'Adrenaline Rush', category: 'combat', actionEconomy: 'bonus-action', description: 'Take the Dash action as a Bonus Action and gain Temporary HP equal to your Proficiency Bonus (PB/Short or Long Rest).', modifiers: [], resource: { usesFormula: 'pb', recharge: 'short' } },
      { id: 'darkvision', name: 'Darkvision', category: 'exploration', description: 'You have Darkvision with a range of 120 feet.', modifiers: [], senses: { darkvision: 120 } },
      { id: 'relentless-endurance', name: 'Relentless Endurance', category: 'combat', description: 'When reduced to 0 Hit Points but not killed outright, you can drop to 1 Hit Point instead (1/Long Rest).', modifiers: [], resource: { usesFormula: '1', recharge: 'long' } },
    ],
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
    traitDetails: [
      { id: 'darkvision', name: 'Darkvision', category: 'exploration', description: 'You have Darkvision with a range of 60 feet.', modifiers: [], senses: { darkvision: 60 } },
      {
        id: 'fiendish-legacy',
        name: 'Fiendish Legacy',
        category: 'general',
        description: 'Choose Abyssal (Poison Spray), Chthonic (Chill Touch), or Infernal (Fire Bolt), gaining elemental resistance and higher-level spells at levels 3 and 5.',
        modifiers: [],
        spellGrants: [{ count: 1, spellLevel: 0, spellList: 'any', abilityRule: 'choice', alwaysPrepared: true }],
      },
      { id: 'otherworldly-presence', name: 'Otherworldly Presence', category: 'general', description: 'You know the Thaumaturgy cantrip.', modifiers: [], grantedSpells: ['Thaumaturgy'] },
    ],
  },
];

export const SRD_SPECIES_MAP: Record<string, SrdSpeciesTemplate> = Object.fromEntries(
  SRD_SPECIES.map((s) => [s.id, s]),
);
