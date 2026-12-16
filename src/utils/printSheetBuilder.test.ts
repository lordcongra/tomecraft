import { describe, expect, it } from 'vitest';
import type { Character } from '@/types';
import type { CatalogClass, CatalogSpecies, CatalogSubclass } from '@/utils/catalogResolver';
import { buildPrintSheetData } from '@/utils/printSheetBuilder';
import { resolveCharacterStats } from '@/utils/statResolver';

function makeTestCharacter(): Character {
  return {
    id: 'char-1',
    name: 'Kaelen Thorne',
    species: 'Goliath',
    background: 'Guard',
    classes: [
      {
        classId: 'fighter',
        className: 'Fighter',
        subclassId: 'champion',
        subclassName: 'Champion',
        level: 5,
        hitDie: 10,
        hitDiceUsed: 1,
      },
    ],
    baseAbilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 10 },
    abilityBonuses: { str: 2, dex: 0, con: 1, int: 0, wis: 0, cha: 0 },
    hp: { current: 42, max: 44, temp: 5 },
    deathSaves: { successes: 0, failures: 0 },
    heroicInspiration: true,
    exhaustion: 0,
    conditions: [],
    proficientSkills: ['athletics', 'perception'],
    expertiseSkills: ['athletics'],
    savingThrowProficiencies: ['str', 'con'],
    weaponMasteries: ['topple'],
    feats: [
      {
        id: 'alert',
        name: 'Alert',
        category: 'origin',
        sourceLabel: 'Guard Background',
        modifiers: [],
        notes: 'Add Proficiency Bonus to Initiative.',
      },
    ],
    resources: [
      { id: 'second-wind', name: 'Second Wind', current: 2, max: 3, resetOn: 'short' },
    ],
    spellSlots: [{ level: 1, current: 2, max: 2 }],
    spells: [
      {
        id: 'fire-bolt',
        name: 'Fire Bolt',
        level: 0,
        school: 'evocation',
        castingTime: 'action',
        range: '120 ft',
        components: { verbal: true, somatic: true },
        duration: 'Instantaneous',
        concentration: false,
        ritual: false,
        prepared: false,
        description: 'Hurl a mote of fire.',
      },
      {
        id: 'healing-word',
        name: 'Healing Word',
        level: 1,
        school: 'abjuration',
        castingTime: 'bonus-action',
        range: '60 ft',
        components: { verbal: true, somatic: false },
        duration: 'Instantaneous',
        concentration: false,
        ritual: false,
        prepared: true,
        description: 'Heal a creature.',
      },
      {
        id: 'shield',
        name: 'Shield',
        level: 1,
        school: 'abjuration',
        castingTime: 'reaction',
        range: 'Self',
        components: { verbal: true, somatic: true },
        duration: '1 round',
        concentration: false,
        ritual: false,
        prepared: true,
        description: '+5 AC until start of next turn.',
      },
    ],
    inventory: [
      {
        id: 'battleaxe-1',
        name: 'Battleaxe',
        kind: 'weapon',
        quantity: 1,
        weightLb: 4,
        equipped: true,
        requiresAttunement: false,
        attuned: false,
        weaponMastery: 'topple',
        damageDice: '1d8',
        damageType: 'slashing',
        modifiers: [],
      },
    ],
    currency: { cp: 0, sp: 0, ep: 0, gp: 25, pp: 0 },
    customModifiers: [],
    notes: '',
    updatedAt: '2026-12-16T00:00:00.000Z',
  };
}

const TEST_SPECIES: CatalogSpecies = {
  id: 'goliath-homebrew',
  name: 'Goliath',
  source: 'srd',
  speed: 35,
  size: 'Medium',
  darkvision: 60,
  traits: ['Giant Ancestry', 'Large Form'],
  traitDetails: [
    {
      id: 'helping-hand',
      name: 'Helping Hand',
      category: 'combat',
      actionEconomy: 'bonus-action',
      description: 'Grant an ally advantage as a bonus action.',
      modifiers: [],
    },
    {
      id: 'magical-fortification',
      name: 'Magical Fortification',
      category: 'combat',
      actionEconomy: 'reaction',
      description: 'Gain resistance to triggering damage as a reaction.',
      modifiers: [],
    },
    {
      id: 'stone-endurance',
      name: 'Stone Endurance',
      category: 'general',
      description: 'Passive resilience against cold.',
      modifiers: [],
    },
  ],
  description: 'Towering descendants of giants.',
  modifiers: [],
};

const TEST_CLASSES: CatalogClass[] = [
  {
    id: 'fighter',
    name: 'Fighter',
    source: 'srd',
    hitDie: 10,
    primaryAbilities: ['str'],
    savingThrowProficiencies: ['str', 'con'],
    resourceTemplates: [],
    featuresByLevel: [
      {
        level: 2,
        name: 'Action Surge',
        description: 'Take one additional action on your turn.',
      },
      {
        level: 9,
        name: 'Indomitable',
        description: 'Reroll a failed saving throw.',
      },
    ],
  },
];

const TEST_SUBCLASSES: CatalogSubclass[] = [
  {
    id: 'champion',
    name: 'Champion',
    parentClassId: 'fighter',
    source: 'srd',
    description: 'Focuses on raw physical excellence and critical hits.',
    modifiers: [],
  },
];

describe('buildPrintSheetData', () => {
  it('groups combat vitals, actions, bonus actions, reactions, spells, and passives', () => {
    const character = makeTestCharacter();
    const stats = resolveCharacterStats(character, { baseWalkSpeed: TEST_SPECIES.speed });
    const data = buildPrintSheetData({
      character,
      stats,
      species: TEST_SPECIES,
      classes: TEST_CLASSES,
      subclasses: TEST_SUBCLASSES,
    });

    // Combat & Vitals
    expect(data.combatVitals.ac).toBe(stats.ac);
    expect(data.combatVitals.maxHp).toBe(stats.maxHp);
    expect(data.combatVitals.hitDice).toEqual([
      { className: 'Fighter', total: 5, remaining: 4, die: 'd10' },
    ]);
    expect(data.combatVitals.speeds.walk).toBe(35);
    expect(data.combatVitals.darkvision).toBe(60);
    expect(data.combatVitals.savingThrows.find((s) => s.key === 'str')?.proficient).toBe(true);
    expect(data.combatVitals.weaponMasteries.map((m) => m.id)).toContain('topple');
    expect(data.combatVitals.resources).toHaveLength(1);
    expect(data.combatVitals.resistancesAndImmunities).toContain('Magical Fortification');

    // Actions: Weapon + Standard 2024 Maneuvers + Action Spells
    expect(data.actions.weaponAttacks[0]).toMatchObject({
      name: 'Battleaxe',
      toHit: 7, // +4 STR +3 PB
      damageFormula: '1d8+4',
      mastery: 'Topple',
      masteryUnlocked: true,
    });
    expect(data.actions.standardManeuvers.map((m) => m.name)).toEqual(
      expect.arrayContaining(['Unarmed Strike', 'Dash', 'Disengage', 'Dodge', 'Help', 'Hide', 'Ready', 'Search', 'Study', 'Influence', 'Utilize']),
    );
    expect(data.actions.spells.map((s) => s.name)).toContain('Fire Bolt');

    // Bonus Actions
    expect(data.bonusActions.spells.map((s) => s.name)).toContain('Healing Word');
    expect(data.bonusActions.traits.map((t) => t.name)).toContain('Helping Hand');

    // Reactions
    expect(data.reactions.standardReactions.map((r) => r.name)).toContain('Opportunity Attack');
    expect(data.reactions.spells.map((s) => s.name)).toContain('Shield');
    expect(data.reactions.traits.map((t) => t.name)).toContain('Magical Fortification');

    // Spells by Level
    expect(data.spellsByLevel.levels.map((l) => l.label)).toEqual(['Cantrips', 'Level 1']);
    expect(data.spellsByLevel.levels[1].slotsMax).toBe(2);

    // Skills, Feats & Passive Traits
    const athletics = data.skillsFeatsAndPassives.skills.find((s) => s.id === 'athletics');
    expect(athletics).toMatchObject({ proficient: true, expertise: true });
    expect(data.skillsFeatsAndPassives.feats.map((f) => f.name)).toContain('Alert');
    expect(data.skillsFeatsAndPassives.passiveTraits.map((t) => t.name)).toContain('Action Surge');
    expect(data.skillsFeatsAndPassives.passiveTraits.map((t) => t.name)).not.toContain('Indomitable');
    expect(data.skillsFeatsAndPassives.passiveTraits.map((t) => t.name)).toContain('Champion');
  });
});
