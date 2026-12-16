export interface SrdCondition {
  id: string;
  name: string;
  summary: string;
  effects: string[];
}

export const SRD_CONDITIONS: readonly SrdCondition[] = [
  {
    id: 'blinded',
    name: 'Blinded',
    summary: 'Cannot see; fails sight-based checks and suffers attack penalties.',
    effects: [
      'Automatically fails ability checks that require sight.',
      'Attack rolls against you have Advantage; your attack rolls have Disadvantage.',
    ],
  },
  {
    id: 'charmed',
    name: 'Charmed',
    summary: 'Cannot attack the charmer; charmer has Advantage on social checks.',
    effects: [
      'Cannot attack the charmer or target them with damaging abilities or magical effects.',
      'The charmer has Advantage on ability checks to interact with you socially.',
    ],
  },
  {
    id: 'deafened',
    name: 'Deafened',
    summary: 'Cannot hear and fails hearing-based checks.',
    effects: ['Automatically fails any ability check that requires hearing.'],
  },
  {
    id: 'frightened',
    name: 'Frightened',
    summary: 'Disadvantage on checks/attacks while source is in sight; cannot move closer.',
    effects: [
      'Disadvantage on ability checks and attack rolls while the source of fear is within line of sight.',
      'Cannot willingly move closer to the source of fear.',
    ],
  },
  {
    id: 'grappled',
    name: 'Grappled',
    summary: 'Speed becomes 0 and cannot benefit from speed bonuses.',
    effects: [
      'Speed is 0 and cannot increase.',
      'Disadvantage on attack rolls against any target other than the grappler.',
    ],
  },
  {
    id: 'incapacitated',
    name: 'Incapacitated',
    summary: 'Cannot take Actions, Bonus Actions, or Reactions; Concentration ends.',
    effects: [
      'Cannot take Actions, Bonus Actions, or Reactions.',
      'Concentration is broken immediately.',
      'Disadvantage on Initiative rolls.',
    ],
  },
  {
    id: 'invisible',
    name: 'Invisible',
    summary: 'Cannot be seen without special senses; Advantage on Initiative and attacks.',
    effects: [
      'Advantage on Initiative rolls.',
      'Attack rolls against you have Disadvantage; your attack rolls have Advantage.',
    ],
  },
  {
    id: 'paralyzed',
    name: 'Paralyzed',
    summary: 'Incapacitated, cannot move or speak; melee hits within 5 ft are Critical Hits.',
    effects: [
      'Incapacitated and cannot move or speak.',
      'Automatically fails Strength and Dexterity saving throws.',
      'Attack rolls against you have Advantage; hits from within 5 feet are Critical Hits.',
    ],
  },
  {
    id: 'petrified',
    name: 'Petrified',
    summary: 'Transformed into solid inanimate substance; Resistance to all damage.',
    effects: [
      'Incapacitated, cannot move or speak, and unaware of surroundings.',
      'Resistance to all damage; immune to Poison and Disease.',
      'Automatically fails Strength and Dexterity saving throws.',
    ],
  },
  {
    id: 'poisoned',
    name: 'Poisoned',
    summary: 'Disadvantage on attack rolls and ability checks.',
    effects: ['Disadvantage on attack rolls and ability checks.'],
  },
  {
    id: 'prone',
    name: 'Prone',
    summary: 'Only crawl or stand; melee attacks within 5 ft have Advantage.',
    effects: [
      'Your attack rolls have Disadvantage.',
      'Attack rolls against you have Advantage if within 5 feet, otherwise Disadvantage.',
    ],
  },
  {
    id: 'restrained',
    name: 'Restrained',
    summary: 'Speed 0; Disadvantage on attacks and Dexterity saves.',
    effects: [
      'Speed is 0 and cannot increase.',
      'Attack rolls against you have Advantage; your attack rolls have Disadvantage.',
      'Disadvantage on Dexterity saving throws.',
    ],
  },
  {
    id: 'stunned',
    name: 'Stunned',
    summary: 'Incapacitated; fails Str/Dex saves; attacks against you have Advantage.',
    effects: [
      'Incapacitated.',
      'Automatically fails Strength and Dexterity saving throws.',
      'Attack rolls against you have Advantage.',
    ],
  },
  {
    id: 'unconscious',
    name: 'Unconscious',
    summary: 'Incapacitated, Prone, drops held items; melee hits within 5 ft are Critical Hits.',
    effects: [
      'Incapacitated, Prone, and unaware of surroundings; drops whatever you are holding.',
      'Automatically fails Strength and Dexterity saving throws.',
      'Attack rolls against you have Advantage; hits from within 5 feet are Critical Hits.',
    ],
  },
];

export const SRD_CONDITION_MAP: Record<string, SrdCondition> = Object.fromEntries(
  SRD_CONDITIONS.map((condition) => [condition.id, condition]),
);
