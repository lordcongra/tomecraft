import { describe, expect, it } from 'vitest';
import type { Character, HomebrewPack } from '@/types';
import {
  adaptCharacter2014Asi,
  adaptPack2014To2024,
  buildBackgroundAsiBonuses,
} from '@/utils/adapter2014';

describe('buildBackgroundAsiBonuses', () => {
  it('builds +2/+1 and +1/+1/+1 ability bonus maps and rejects duplicates', () => {
    expect(buildBackgroundAsiBonuses({ mode: '2-1', plusTwo: 'dex', plusOne: 'wis' })).toEqual({
      str: 0,
      dex: 2,
      con: 0,
      int: 0,
      wis: 1,
      cha: 0,
    });

    expect(buildBackgroundAsiBonuses({ mode: '1-1-1', abilities: ['str', 'con', 'cha'] })).toEqual({
      str: 1,
      dex: 0,
      con: 1,
      int: 0,
      wis: 0,
      cha: 1,
    });

    expect(() => buildBackgroundAsiBonuses({ mode: '2-1', plusTwo: 'str', plusOne: 'str' })).toThrow();
    expect(() =>
      buildBackgroundAsiBonuses({ mode: '1-1-1', abilities: ['str', 'str', 'con'] }),
    ).toThrow();
  });
});

describe('adaptPack2014To2024', () => {
  it('strips fixed 2014 racial ASIs and routes them to 2024 Background ASI', () => {
    const pack: HomebrewPack = {
      id: 'pack-2014',
      name: 'Legacy Species',
      version: '1.0.0',
      author: 'Author',
      ruleset: '2024',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      entries: [
        {
          id: 'trait-1',
          kind: 'feat',
          name: '2014 Mountain Dwarf Racial ASI',
          description: '+2 STR, +2 CON, +1 HP per level',
          modifiers: [
            { id: 'm1', sourceId: 'trait-1', sourceLabel: 'Racial ASI', target: 'ability.str', value: 2, stacking: 'stack' },
            { id: 'm2', sourceId: 'trait-1', sourceLabel: 'Racial ASI', target: 'ability.con', value: 2, stacking: 'stack' },
            { id: 'm3', sourceId: 'trait-1', sourceLabel: 'Dwarven Toughness', target: 'maxHp', value: 5, stacking: 'stack' },
          ],
        },
      ],
    };

    const { pack: adapted, report } = adaptPack2014To2024(pack, {
      asiChoice: { mode: '2-1', plusTwo: 'con', plusOne: 'str' },
    });

    expect(adapted.ruleset).toBe('2014-adapted');
    expect(report.convertedCount).toBe(1);
    expect(report.appliedRules).toHaveLength(2);
    expect(adapted.entries[0].kind === 'feat' && adapted.entries[0].modifiers).toHaveLength(1);
    expect(adapted.entries).toHaveLength(2);
  });
});

describe('adaptCharacter2014Asi', () => {
  it('strips racial ASI modifiers from character feats and sets 2024 abilityBonuses', () => {
    const char: Character = {
      id: 'c1',
      name: 'Bruenor',
      species: 'Dwarf',
      background: 'Soldier',
      classes: [],
      baseAbilities: { str: 15, dex: 10, con: 14, int: 8, wis: 12, cha: 10 },
      abilityBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
      hp: { current: 12, max: 12, temp: 0 },
      deathSaves: { successes: 0, failures: 0 },
      heroicInspiration: false,
      exhaustion: 0,
      conditions: [],
      proficientSkills: [],
      expertiseSkills: [],
      savingThrowProficiencies: [],
      weaponMasteries: [],
      feats: [
        {
          id: 'f1',
          name: '2014 Racial Ability Score Increase',
          category: 'origin',
          sourceLabel: 'Dwarf (2014)',
          modifiers: [
            { id: 'm1', sourceId: 'f1', sourceLabel: 'Dwarf (2014)', target: 'ability.con', value: 2, stacking: 'stack' },
          ],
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

    const { character, report } = adaptCharacter2014Asi(char, {
      mode: '2-1',
      plusTwo: 'str',
      plusOne: 'con',
    });

    expect(report.convertedCount).toBe(1);
    expect(character.feats[0].modifiers).toHaveLength(0);
    expect(character.abilityBonuses).toEqual({ str: 2, dex: 0, con: 1, int: 0, wis: 0, cha: 0 });
  });
});
