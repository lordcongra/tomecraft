import { describe, expect, it } from 'vitest';
import type { Character, HomebrewPack } from '@/types';
import {
  deserializeCharacter,
  deserializeHomebrewPack,
  mergeHomebrewPacks,
  serializeCharacter,
  serializeHomebrewPack,
} from '@/utils/exportImport';

const sampleCharacter: Character = {
  id: 'char-1',
  name: 'Lyra',
  species: 'Elf',
  background: 'Sage',
  classes: [{ classId: 'wizard', className: 'Wizard', level: 3, hitDie: 6, hitDiceUsed: 0 }],
  baseAbilities: { str: 8, dex: 14, con: 14, int: 16, wis: 12, cha: 10 },
  abilityBonuses: { str: 0, dex: 1, con: 0, int: 2, wis: 0, cha: 0 },
  hp: { current: 20, max: 20, temp: 0 },
  deathSaves: { successes: 0, failures: 0 },
  heroicInspiration: true,
  exhaustion: 0,
  conditions: [],
  proficientSkills: ['arcana'],
  expertiseSkills: [],
  savingThrowProficiencies: ['int', 'wis'],
  weaponMasteries: [],
  feats: [],
  resources: [],
  spellSlots: [{ level: 1, current: 4, max: 4, resetOn: 'long-rest' }],
  spells: [],
  inventory: [],
  currency: { cp: 0, sp: 0, ep: 0, gp: 15, pp: 0 },
  customModifiers: [],
  notes: '',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const samplePack: HomebrewPack = {
  id: 'pack-1',
  name: 'Arcane Relics',
  version: '1.0.0',
  author: 'DM',
  ruleset: '2024',
  entries: [
    {
      id: 'feat-1',
      kind: 'feat',
      name: 'Battle Caster',
      description: '+1 AC while concentrating',
      modifiers: [
        {
          id: 'm1',
          sourceId: 'feat-1',
          sourceLabel: 'Battle Caster',
          target: 'ac',
          value: 1,
          stacking: 'stack',
          condition: { kind: 'concentrating' },
        },
      ],
    },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('exportImport', () => {
  it('round-trips a valid Character through JSON serialization', () => {
    const json = serializeCharacter(sampleCharacter);
    const result = deserializeCharacter(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual(sampleCharacter);
    }
  });

  it('rejects malformed or invalid Character JSON safely', () => {
    expect(deserializeCharacter('{not-json')).toMatchObject({ ok: false });
    const invalid = deserializeCharacter(JSON.stringify({ id: '', name: 'Bad' }));
    expect(invalid.ok).toBe(false);
  });

  it('round-trips a valid HomebrewPack and rejects invalid entries', () => {
    const json = serializeHomebrewPack(samplePack);
    const result = deserializeHomebrewPack(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual(samplePack);
    }

    const badPack = deserializeHomebrewPack(JSON.stringify({ ...samplePack, ruleset: 'invalid' }));
    expect(badPack.ok).toBe(false);
  });

  it('merges incoming HomebrewPack entries by ID while preserving existing entries', () => {
    const incoming: HomebrewPack = {
      ...samplePack,
      version: '1.1.0',
      entries: [
        {
          id: 'feat-1',
          kind: 'feat',
          name: 'Battle Caster v2',
          description: '+2 AC while concentrating',
          modifiers: [],
        },
        {
          id: 'species-1',
          kind: 'species',
          name: 'Astral Elf',
          speed: 30,
          size: 'Medium',
          traits: ['Starlight Step'],
          modifiers: [],
        },
      ],
    };

    const merged = mergeHomebrewPacks(
      {
        ...samplePack,
        entries: [
          ...samplePack.entries,
          {
            id: 'sub-1',
            kind: 'subclass',
            name: 'Order of Scribes',
            parentClassId: 'wizard',
            description: 'Awakened Spellbook',
            modifiers: [],
          },
        ],
      },
      incoming,
    );

    expect(merged.version).toBe('1.1.0');
    expect(merged.entries).toHaveLength(3);
    expect(merged.entries.find((e) => e.id === 'feat-1')?.name).toBe('Battle Caster v2');
    expect(merged.entries.some((e) => e.id === 'sub-1')).toBe(true);
    expect(merged.entries.some((e) => e.id === 'species-1')).toBe(true);
  });
});
