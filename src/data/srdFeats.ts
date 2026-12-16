import type { FeatCategory, Modifier, TraitChoiceGrant, TraitSpellGrant } from '@/types';

export interface SrdFeatTemplate {
  id: string;
  name: string;
  category: FeatCategory;
  description: string;
  modifiers: Modifier[];
  spellGrants?: TraitSpellGrant[];
  choices?: TraitChoiceGrant[];
}

export const SRD_FEATS: readonly SrdFeatTemplate[] = [
  // Origin Feats
  {
    id: 'alert',
    name: 'Alert',
    category: 'origin',
    description: 'Add Proficiency Bonus to Initiative rolls and swap Initiative with a willing ally.',
    modifiers: [
      { id: 'alert-initiative', sourceId: 'alert', sourceLabel: 'Alert', target: 'initiative', value: 2, stacking: 'stack', notes: 'Add Proficiency Bonus to Initiative (base +2 at levels 1–4)' },
    ],
  },
  {
    id: 'crafter',
    name: 'Crafter',
    category: 'origin',
    description: 'Gain three Artisan’s Tool proficiencies, 20% discount on nonmagical gear, and fast crafting.',
    modifiers: [],
    choices: [
      {
        kind: 'tool',
        count: 3,
        options: [
          'Alchemist’s Supplies',
          'Brewer’s Supplies',
          'Calligrapher’s Supplies',
          'Carpenter’s Tools',
          'Cartographer’s Tools',
          'Cobbler’s Tools',
          'Cook’s Utensils',
          'Glassblower’s Tools',
          'Jeweler’s Tools',
          'Leatherworker’s Tools',
          'Mason’s Tools',
          'Painter’s Supplies',
          'Potter’s Tools',
          'Smith’s Tools',
          'Tinker’s Tools',
          'Weaver’s Tools',
          'Woodcarver’s Tools',
        ],
      },
    ],
  },
  { id: 'healer', name: 'Healer', category: 'origin', description: 'Use a Healer’s Kit to restore Hit Points and reroll 1s on healing dice.', modifiers: [] },
  { id: 'lucky', name: 'Lucky', category: 'origin', description: 'Gain Luck Points equal to Proficiency Bonus to grant Advantage or impose Disadvantage.', modifiers: [] },
  {
    id: 'magic-initiate-cleric',
    name: 'Magic Initiate (Cleric)',
    category: 'origin',
    description: 'Learn two Cleric cantrips and one 1st-level Cleric spell castable once per Long Rest.',
    modifiers: [],
    spellGrants: [
      { count: 2, spellLevel: 0, spellList: 'cleric', abilityRule: 'choice', alwaysPrepared: true },
      { count: 1, spellLevel: 1, spellList: 'cleric', castFrequency: '1/Long Rest', abilityRule: 'choice', alwaysPrepared: true },
    ],
  },
  {
    id: 'magic-initiate-druid',
    name: 'Magic Initiate (Druid)',
    category: 'origin',
    description: 'Learn two Druid cantrips and one 1st-level Druid spell castable once per Long Rest.',
    modifiers: [],
    spellGrants: [
      { count: 2, spellLevel: 0, spellList: 'druid', abilityRule: 'choice', alwaysPrepared: true },
      { count: 1, spellLevel: 1, spellList: 'druid', castFrequency: '1/Long Rest', abilityRule: 'choice', alwaysPrepared: true },
    ],
  },
  {
    id: 'magic-initiate-wizard',
    name: 'Magic Initiate (Wizard)',
    category: 'origin',
    description: 'Learn two Wizard cantrips and one 1st-level Wizard spell castable once per Long Rest.',
    modifiers: [],
    spellGrants: [
      { count: 2, spellLevel: 0, spellList: 'wizard', abilityRule: 'choice', alwaysPrepared: true },
      { count: 1, spellLevel: 1, spellList: 'wizard', castFrequency: '1/Long Rest', abilityRule: 'choice', alwaysPrepared: true },
    ],
  },
  {
    id: 'musician',
    name: 'Musician',
    category: 'origin',
    description: 'Gain three Musical Instrument proficiencies and grant Heroic Inspiration after a Rest.',
    modifiers: [],
    choices: [
      {
        kind: 'tool',
        count: 3,
        options: ['Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Horn', 'Lute', 'Lyre', 'Pan Flute', 'Shawm', 'Viol'],
      },
    ],
  },
  { id: 'savage-attacker', name: 'Savage Attacker', category: 'origin', description: 'Once per turn, roll weapon damage dice twice and use either result.', modifiers: [] },
  {
    id: 'skilled',
    name: 'Skilled',
    category: 'origin',
    description: 'Gain proficiency in any combination of three skills or tools.',
    modifiers: [],
    choices: [{ kind: 'skill', count: 3, proficiencyLevel: 'proficiency' }],
  },
  { id: 'tavern-brawler', name: 'Tavern Brawler', category: 'origin', description: '1d4 + STR unarmed strikes, reroll 1s on unarmed damage, and push 5 ft.', modifiers: [] },
  {
    id: 'tough',
    name: 'Tough',
    category: 'origin',
    description: 'Increase Hit Point maximum by +2 per character level.',
    modifiers: [
      { id: 'tough-hp', sourceId: 'tough', sourceLabel: 'Tough', target: 'maxHp', value: 2, stacking: 'stack', notes: '+2 HP per character level' },
    ],
  },

  // General Feats
  {
    id: 'asi',
    name: 'Ability Score Improvement',
    category: 'general',
    description: 'Increase one ability score by +2 or two ability scores by +1 (max 20).',
    modifiers: [],
    choices: [{ kind: 'ability', count: 2, options: ['str', 'dex', 'con', 'int', 'wis', 'cha'] }],
  },
  {
    id: 'athlete',
    name: 'Athlete',
    category: 'general',
    description: '+1 STR or DEX, Climb Speed equal to Walk Speed, and stand from Prone for 5 ft.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex'] }],
  },
  {
    id: 'charger',
    name: 'Charger',
    category: 'general',
    description: '+1 STR or DEX, +10 ft. Dash speed, and +1d8 damage or 10 ft. push after moving 10 ft.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex'] }],
  },
  {
    id: 'defensive-duelist',
    name: 'Defensive Duelist',
    category: 'general',
    description: '+1 DEX and Reaction to add Proficiency Bonus to AC against melee attacks.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['dex'] }],
  },
  {
    id: 'dual-wielder',
    name: 'Dual Wielder',
    category: 'general',
    description: '+1 STR or DEX, Enhanced Dual Wielding Bonus Action attack, and Quick Draw.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex'] }],
  },
  {
    id: 'fey-touched',
    name: 'Fey-Touched',
    category: 'general',
    description: '+1 INT, WIS, or CHA, Misty Step, and one 1st-level Divination or Enchantment spell.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['int', 'wis', 'cha'] }],
    spellGrants: [
      { spellName: 'Misty Step', count: 1, spellLevel: 2, castFrequency: '1/Long Rest', abilityRule: 'choice', alwaysPrepared: true },
      { count: 1, spellLevel: 1, spellList: 'any', schools: ['divination', 'enchantment'], castFrequency: '1/Long Rest', abilityRule: 'choice', alwaysPrepared: true },
    ],
  },
  {
    id: 'great-weapon-master',
    name: 'Great Weapon Master',
    category: 'general',
    description: '+1 STR, Heavy Weapon Mastery (+Proficiency Bonus damage), and Hew Bonus Action.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str'] }],
  },
  {
    id: 'heavy-armor-master',
    name: 'Heavy Armor Master',
    category: 'general',
    description: '+1 CON or STR and reduce Bludgeoning, Piercing, and Slashing damage by Proficiency Bonus.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'con'] }],
  },
  {
    id: 'inspiring-leader',
    name: 'Inspiring Leader',
    category: 'general',
    description: '+1 WIS or CHA and grant Temporary HP equal to level + modifier after a Rest.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['wis', 'cha'] }],
  },
  {
    id: 'mage-slayer',
    name: 'Mage Slayer',
    category: 'general',
    description: '+1 STR or DEX, Concentration Breaker, and Guarded Mind auto-succeed once per Rest.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex'] }],
  },
  {
    id: 'polearm-master',
    name: 'Polearm Master',
    category: 'general',
    description: '+1 STR or DEX, 1d4 Bonus Action butt-end strike, and Reactive Strike on reach entry.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex'] }],
  },
  {
    id: 'resilient',
    name: 'Resilient',
    category: 'general',
    description: '+1 to one ability score and proficiency in its saving throws.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex', 'con', 'int', 'wis', 'cha'] }],
  },
  {
    id: 'sentinel',
    name: 'Sentinel',
    category: 'general',
    description: '+1 STR or DEX, Guardian opportunity attacks, and Halt speed to 0 on hit.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex'] }],
  },
  {
    id: 'sharpshooter',
    name: 'Sharpshooter',
    category: 'general',
    description: '+1 DEX, Bypass Cover, Firing in Melee without Disadvantage, and Long Shots.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['dex'] }],
  },
  {
    id: 'shield-master',
    name: 'Shield Master',
    category: 'general',
    description: '+1 STR, Shield Bash knock Prone/push, and Interpose Shield against DEX saves.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str'] }],
  },
  {
    id: 'skill-expert',
    name: 'Skill Expert',
    category: 'general',
    description: '+1 to any ability, 1 skill proficiency, and 1 skill Expertise.',
    modifiers: [],
    choices: [
      { kind: 'ability', count: 1, options: ['str', 'dex', 'con', 'int', 'wis', 'cha'] },
      { kind: 'skill', count: 1, proficiencyLevel: 'proficiency' },
      { kind: 'skill', count: 1, proficiencyLevel: 'expertise' },
    ],
  },
  {
    id: 'spell-sniper',
    name: 'Spell Sniper',
    category: 'general',
    description: '+1 INT, WIS, or CHA, Bypass Cover, Casting in Melee, and +60 ft. spell attack range.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['int', 'wis', 'cha'] }],
  },
  {
    id: 'war-caster',
    name: 'War Caster',
    category: 'general',
    description: '+1 INT, WIS, or CHA, Advantage on Concentration saves, Reactive Spell, and Somatic.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['int', 'wis', 'cha'] }],
  },

  // Fighting Style Feats
  {
    id: 'fs-archery',
    name: 'Archery',
    category: 'fighting-style',
    description: '+2 bonus to attack rolls made with Ranged weapons.',
    modifiers: [
      { id: 'fs-archery-atk', sourceId: 'fs-archery', sourceLabel: 'Archery', target: 'attackBonus', value: 2, stacking: 'stack' },
    ],
  },
  {
    id: 'fs-defense',
    name: 'Defense',
    category: 'fighting-style',
    description: '+1 bonus to Armor Class while wearing Light, Medium, or Heavy armor.',
    modifiers: [
      { id: 'fs-defense-ac', sourceId: 'fs-defense', sourceLabel: 'Defense', target: 'ac', value: 1, stacking: 'stack', condition: { kind: 'armored' } },
    ],
  },
  {
    id: 'fs-dueling',
    name: 'Dueling',
    category: 'fighting-style',
    description: '+2 bonus to damage rolls with a melee weapon in one hand and no other weapons.',
    modifiers: [
      { id: 'fs-dueling-dmg', sourceId: 'fs-dueling', sourceLabel: 'Dueling', target: 'damageBonus', value: 2, stacking: 'stack' },
    ],
  },
  { id: 'fs-great-weapon-fighting', name: 'Great Weapon Fighting', category: 'fighting-style', description: 'Treat 1s and 2s on two-handed melee weapon damage dice as 3s.', modifiers: [] },
  { id: 'fs-protection', name: 'Protection', category: 'fighting-style', description: 'Use a Reaction with a Shield to impose Disadvantage on an attack against an adjacent ally.', modifiers: [] },
  { id: 'fs-two-weapon-fighting', name: 'Two-Weapon Fighting', category: 'fighting-style', description: 'Add your ability modifier to the damage of your off-hand Light weapon attack.', modifiers: [] },

  // Epic Boon Feats
  {
    id: 'boon-combat-prowess',
    name: 'Boon of Combat Prowess',
    category: 'epic-boon',
    description: '+1 to any ability (max 30) and turn one missed attack per turn into a hit.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex', 'con', 'int', 'wis', 'cha'] }],
  },
  {
    id: 'boon-dimensional-travel',
    name: 'Boon of Dimensional Travel',
    category: 'epic-boon',
    description: '+1 to any ability (max 30) and teleport 30 ft. after Attack or Magic action.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex', 'con', 'int', 'wis', 'cha'] }],
  },
  {
    id: 'boon-fate',
    name: 'Boon of Fate',
    category: 'epic-boon',
    description: '+1 to any ability (max 30) and modify a d20 Test by 2d4 once per Initiative/Rest.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex', 'con', 'int', 'wis', 'cha'] }],
  },
  {
    id: 'boon-irresistible-offense',
    name: 'Boon of Irresistible Offense',
    category: 'epic-boon',
    description: '+1 STR or DEX (max 30), bypass BPS resistance, and deal bonus damage on a 20.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex'] }],
  },
  {
    id: 'boon-spell-recall',
    name: 'Boon of Spell Recall',
    category: 'epic-boon',
    description: '+1 INT, WIS, or CHA (max 30) and chance to retain 1st–4th level spell slots.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['int', 'wis', 'cha'] }],
  },
  {
    id: 'boon-night-spirit',
    name: 'Boon of the Night Spirit',
    category: 'epic-boon',
    description: '+1 to any ability (max 30), Invisible in Dim Light/Darkness, and broad resistance.',
    modifiers: [],
    choices: [{ kind: 'ability', count: 1, options: ['str', 'dex', 'con', 'int', 'wis', 'cha'] }],
  },
];

export const SRD_FEAT_MAP: Record<string, SrdFeatTemplate> = Object.fromEntries(
  SRD_FEATS.map((f) => [f.id, f]),
);
