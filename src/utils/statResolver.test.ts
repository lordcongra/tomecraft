import { describe, expect, it } from 'vitest';
import type { Character } from '@/types';
import { resolveCharacterStats } from '@/utils/statResolver';

function makeCharacter(overrides: Partial<Character> = {}): Character {
  return {
    id: 'char-1',
    name: 'Aelar',
    species: 'Elf',
    background: 'Sage',
    classes: [{ classId: 'wizard', className: 'Wizard', level: 5, hitDie: 6, hitDiceUsed: 0 }],
    baseAbilities: { str: 8, dex: 14, con: 14, int: 16, wis: 12, cha: 10 },
    abilityBonuses: { str: 0, dex: 1, con: 0, int: 2, wis: 0, cha: 0 },
    hp: { current: 32, max: 32, temp: 0 },
    deathSaves: { successes: 0, failures: 0 },
    heroicInspiration: false,
    exhaustion: 0,
    conditions: [],
    proficientSkills: ['arcana', 'perception'],
    expertiseSkills: ['arcana'],
    savingThrowProficiencies: ['int', 'wis'],
    weaponMasteries: [],
    feats: [],
    resources: [],
    spellSlots: [],
    spells: [],
    inventory: [],
    currency: { cp: 0, sp: 0, ep: 0, gp: 50, pp: 0 },
    customModifiers: [],
    notes: '',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('resolveCharacterStats', () => {
  it('computes ability modifiers, proficiency, saves, skills, and spellcasting stats', () => {
    const stats = resolveCharacterStats(makeCharacter());

    expect(stats.totalLevel).toBe(5);
    expect(stats.proficiencyBonus).toBe(3);
    expect(stats.abilities.int).toEqual({ score: 18, modifier: 4 });
    expect(stats.abilities.dex).toEqual({ score: 15, modifier: 2 });
    expect(stats.saves.int).toBe(7); // +4 INT + 3 PB
    expect(stats.skills.arcana).toBe(10); // +4 INT + 6 expertise
    expect(stats.skills.perception).toBe(4); // +1 WIS + 3 PB
    expect(stats.ac).toBe(12); // 10 + 2 DEX
    expect(stats.spellSaveDc).toBe(15); // 8 + 3 + 4
    expect(stats.spellAttackBonus).toBe(7); // 3 + 4
  });

  it('applies 2024 Exhaustion penalties (-2 * level d20 Tests, -5 * level ft Speed)', () => {
    const stats = resolveCharacterStats(makeCharacter({ exhaustion: 2 }));

    expect(stats.saves.int).toBe(3); // 7 - 4
    expect(stats.skills.arcana).toBe(6); // 10 - 4
    expect(stats.initiative).toBe(-2); // 2 - 4
    expect(stats.speed.walk).toBe(20); // 30 - 10
    expect(stats.breakdowns['speed.walk'].parts.some((p) => p.sourceId === 'exhaustion' && p.value === -10)).toBe(true);
  });

  it('applies equipped item modifiers and ignores unequipped item modifiers', () => {
    const stats = resolveCharacterStats(
      makeCharacter({
        inventory: [
          {
            id: 'cloak-1',
            name: 'Cloak of Protection',
            kind: 'wondrous',
            quantity: 1,
            weightLb: 1,
            equipped: true,
            requiresAttunement: true,
            attuned: true,
            modifiers: [
              { id: 'm1', sourceId: 'cloak-1', sourceLabel: 'Cloak of Protection', target: 'ac', value: 1, stacking: 'stack' },
            ],
          },
          {
            id: 'ring-unequipped',
            name: 'Ring of Protection',
            kind: 'wondrous',
            quantity: 1,
            weightLb: 0,
            equipped: false,
            requiresAttunement: true,
            attuned: false,
            modifiers: [
              { id: 'm2', sourceId: 'ring-unequipped', sourceLabel: 'Ring of Protection', target: 'ac', value: 1, stacking: 'stack' },
            ],
          },
        ],
      }),
    );

    expect(stats.ac).toBe(13); // 10 + 2 DEX + 1 Cloak
    expect(stats.breakdowns.ac.parts.find((p) => p.sourceId === 'ring-unequipped')?.applied).toBe(false);
  });

  it('resolves ability score, skill, speed, and advantage custom modifiers across all 5e targets', () => {
    const stats = resolveCharacterStats(
      makeCharacter({
        customModifiers: [
          { id: 'm-dex', sourceId: 'hb', sourceLabel: 'Grace', target: 'ability.dex', value: 2, stacking: 'stack' },
          { id: 'm-stealth', sourceId: 'hb', sourceLabel: 'Shadow', target: 'skill.stealth', value: 3, stacking: 'stack' },
          { id: 'm-fly', sourceId: 'hb', sourceLabel: 'Wings', target: 'speed.fly', value: 30, stacking: 'stack' },
          { id: 'm-adv', sourceId: 'hb', sourceLabel: 'Alert', target: 'initiative', value: 0, stacking: 'advantage' },
        ],
      }),
    );

    expect(stats.abilities.dex).toEqual({ score: 17, modifier: 3 });
    expect(stats.skills.stealth).toBe(6); // +3 DEX + 3 Shadow
    expect(stats.speed.fly).toBe(30);
    expect(stats.advantageStates.initiative).toBe('advantage');
  });
});
