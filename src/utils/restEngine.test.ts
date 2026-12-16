import { describe, expect, it } from 'vitest';
import type { Character } from '@/types';
import { applyRest, computeHitDieHeal, getDefaultHitDieAverage } from '@/utils/restEngine';

function makeRestingCharacter(): Character {
  return {
    id: 'char-rest',
    name: 'Wyll',
    species: 'Human',
    background: 'Noble',
    classes: [{ classId: 'warlock', className: 'Warlock', level: 4, hitDie: 8, hitDiceUsed: 1 }],
    baseAbilities: { str: 8, dex: 14, con: 14, int: 10, wis: 12, cha: 16 },
    abilityBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 2 },
    hp: { current: 15, max: 31, temp: 7 },
    deathSaves: { successes: 1, failures: 1 },
    heroicInspiration: false,
    exhaustion: 2,
    conditions: ['Hexblade Curse', 'Poisoned'],
    concentratingOn: 'Hex',
    proficientSkills: [],
    expertiseSkills: [],
    savingThrowProficiencies: [],
    weaponMasteries: [],
    feats: [],
    resources: [
      { id: 'r1', name: 'Second Wind', current: 0, max: 2, resetOn: 'short-rest' },
      { id: 'r2', name: 'Arcane Recovery', current: 0, max: 1, resetOn: 'long-rest' },
      { id: 'r3', name: 'Lucky', current: 1, max: 3, resetOn: 'manual' },
    ],
    spellSlots: [
      { level: 2, current: 0, max: 2, resetOn: 'short-rest', isPactMagic: true },
      { level: 1, current: 1, max: 4, resetOn: 'long-rest', isPactMagic: false },
    ],
    spells: [],
    inventory: [],
    currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    customModifiers: [],
    notes: '',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('applyRest', () => {
  it('handles Short Rest: spends Hit Dice, resets short-rest pools and Pact slots only', () => {
    const { character, summary } = applyRest(makeRestingCharacter(), 'short', {
      hitDiceToSpend: { warlock: 2 },
      hitDieRolls: { warlock: [6, 4] },
      clearConditions: ['Hexblade Curse'],
    });

    // +2 CON mod: (6+2) + (4+2) = 14 HP healed -> 15 + 14 = 29
    expect(character.hp.current).toBe(29);
    expect(character.hp.temp).toBe(7); // Temp HP preserved on short rest
    expect(character.classes[0].hitDiceUsed).toBe(3);
    expect(summary.hitDiceSpent).toBe(2);
    expect(character.resources[0].current).toBe(2); // Second Wind reset
    expect(character.resources[1].current).toBe(0); // Arcane Recovery untouched
    expect(character.spellSlots[0].current).toBe(2); // Pact Magic reset
    expect(character.spellSlots[1].current).toBe(1); // Standard slots untouched
    expect(character.conditions).toEqual(['Poisoned']);
  });

  it('handles Long Rest: restores full HP, clears temp HP, recovers all Hit Dice, reduces exhaustion', () => {
    const { character, summary } = applyRest(makeRestingCharacter(), 'long');

    expect(character.hp).toEqual({ current: 31, max: 31, temp: 0 });
    expect(summary.tempHpCleared).toBe(7);
    expect(character.classes[0].hitDiceUsed).toBe(0);
    expect(summary.hitDiceRecovered).toBe(1);
    expect(character.exhaustion).toBe(1);
    expect(character.concentratingOn).toBeUndefined();
    expect(character.deathSaves).toEqual({ successes: 0, failures: 0 });
    expect(character.resources[0].current).toBe(2);
    expect(character.resources[1].current).toBe(1);
    expect(character.resources[2].current).toBe(1); // manual untouched
    expect(character.spellSlots.every((s) => s.current === s.max)).toBe(true);
  });

  it('computes Hit Die averages and enforces minimum 1 HP heal per die', () => {
    expect(getDefaultHitDieAverage(6)).toBe(4);
    expect(getDefaultHitDieAverage(10)).toBe(6);
    expect(computeHitDieHeal(1, -3)).toBe(1);
    expect(computeHitDieHeal(6, 2)).toBe(8);
  });
});
