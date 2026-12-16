import { describe, expect, it } from 'vitest';
import {
  detectPlayActionEconomy,
  resolvePlayEconomyActions,
} from '@/features/play/playActionUtils';
import type { Character } from '@/types';
import type {
  CatalogClass,
  CatalogFeat,
  CatalogSpecies,
  CatalogSubclass,
} from '@/utils/catalogResolver';
import { resolveCharacterStats } from '@/utils/statResolver';

function makeChar(): Character {
  return {
    id: 'char-play',
    name: 'Kaelen',
    species: 'Dragonborn',
    background: 'Soldier',
    classes: [
      {
        classId: 'fighter',
        className: 'Fighter',
        subclassId: 'battle-master',
        subclassName: 'Battle Master',
        level: 3,
        hitDie: 10,
        hitDiceUsed: 0,
      },
    ],
    baseAbilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 12 },
    abilityBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    hp: { current: 28, max: 28, temp: 0 },
    deathSaves: { successes: 0, failures: 0 },
    heroicInspiration: false,
    exhaustion: 0,
    conditions: [],
    proficientSkills: ['athletics'],
    expertiseSkills: [],
    savingThrowProficiencies: ['str', 'con'],
    weaponMasteries: [],
    feats: [
      {
        id: 'tavern-brawler',
        name: 'Tavern Brawler',
        category: 'origin',
        sourceLabel: 'Origin',
        modifiers: [],
      },
    ],
    resources: [],
    spellSlots: [],
    spells: [],
    inventory: [],
    currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    customModifiers: [],
    notes: '',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('playActionUtils', () => {
  it('detects explicit and prose action economy', () => {
    expect(detectPlayActionEconomy('reaction', 'Some passive text')).toBe('reaction');
    expect(detectPlayActionEconomy(undefined, 'Bonus Action: regain 1d10 HP.')).toBe('bonus-action');
    expect(detectPlayActionEconomy(undefined, 'As a reaction, reduce damage by 1d6.')).toBe('reaction');
    expect(detectPlayActionEconomy(undefined, 'As an action, exhale 1d10 fire damage.')).toBe('action');
    expect(detectPlayActionEconomy('passive', 'Passive feature')).toBeUndefined();
  });

  it('surfaces species, feat, class, and subclass action-economy traits with dice & DC triggers', () => {
    const char = makeChar();
    const stats = resolveCharacterStats(char);

    const species: CatalogSpecies = {
      id: 'dragonborn',
      name: 'Dragonborn',
      speed: 30,
      size: 'Medium',
      traits: ['Breath Weapon'],
      traitDetails: [
        {
          id: 'breath-weapon',
          name: 'Breath Weapon',
          category: 'combat',
          actionEconomy: 'action',
          description: 'Exhale energy for 1d10 fire damage (DC 8 + PB + CON mod DEX save).',
          modifiers: [],
        },
      ],
      description: 'Draconic ancestry.',
      modifiers: [],
      source: 'srd',
    };

    const classes: CatalogClass[] = [
      {
        id: 'fighter',
        name: 'Fighter',
        hitDie: 10,
        primaryAbilities: ['str'],
        savingThrowProficiencies: ['str', 'con'],
        resourceTemplates: [],
        source: 'srd',
        featuresByLevel: [
          {
            level: 1,
            name: 'Second Wind',
            description: 'Bonus Action: regain 1d10 + 3 HP.',
          },
          {
            level: 1,
            name: 'Fighting Style',
            description: 'Passive martial training.',
          },
        ],
      },
    ];

    const subclasses: CatalogSubclass[] = [
      {
        id: 'battle-master',
        name: 'Battle Master',
        parentClassId: 'fighter',
        description: 'Tactical superiority.',
        modifiers: [],
        source: 'srd',
        featuresByLevel: [
          {
            level: 3,
            name: 'Riposte',
            actionEconomy: 'reaction',
            description: 'Make a melee attack and add 1d8 damage.',
          },
        ],
      },
    ];

    const feats: CatalogFeat[] = [
      {
        id: 'tavern-brawler',
        name: 'Tavern Brawler',
        category: 'origin',
        actionEconomy: 'action',
        description: 'Deal 1d4 + STR bludgeoning damage.',
        modifiers: [],
        source: 'srd',
      },
    ];

    const actions = resolvePlayEconomyActions(char, stats, species, classes, subclasses, feats);
    expect(actions.map((a) => `${a.sourceKind}:${a.name}:${a.economy}`)).toEqual([
      'Species:Breath Weapon:action',
      'Feat:Tavern Brawler:action',
      'Class:Second Wind:bonus-action',
      'Subclass:Riposte:reaction',
    ]);

    expect(actions[0].diceTriggers[0].formula).toBe('1d10');
    expect(actions[0].dcTriggers[0]).toMatchObject({ dc: 12, ability: 'CON' });
    expect(actions[1].diceTriggers[0].formula).toBe('1d4+3');
    expect(actions[2].diceTriggers[0].formula).toBe('1d10+3');
    expect(actions[3].diceTriggers[0].formula).toBe('1d8');
  });
});
