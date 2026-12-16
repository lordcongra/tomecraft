import { describe, expect, it } from 'vitest';
import {
  POINT_BUY_BUDGET,
  assignStandardArrayValue,
  computeLevel1MaxHp,
  createPointBuyBaseline,
  createStandardArrayAbilities,
  getPointBuySpent,
} from '@/features/build/guidedWizardUtils';
import { createBlankCharacter } from '@/utils/characterFactory';

describe('guidedWizardUtils', () => {
  it('computes 27-point-buy costs accurately', () => {
    expect(getPointBuySpent(createPointBuyBaseline())).toBe(0);
    expect(getPointBuySpent(createStandardArrayAbilities())).toBe(POINT_BUY_BUDGET);
    expect(
      getPointBuySpent({ str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 }),
    ).toBe(27);
  });

  it('swaps Standard Array values cleanly without duplicates', () => {
    const base = createStandardArrayAbilities();
    const updated = assignStandardArrayValue(base, 'dex', 15);
    expect(updated.dex).toBe(15);
    expect(updated.str).toBe(14);
  });

  it('calculates Level 1 Max HP with hitDie, CON mod, and Tough feat', () => {
    const char = createBlankCharacter();
    char.classes = [
      { classId: 'fighter', className: 'Fighter', level: 1, hitDie: 10, hitDiceUsed: 0 },
    ];
    expect(computeLevel1MaxHp(char, 2)).toEqual({
      hitDie: 10,
      conMod: 2,
      toughBonus: 0,
      total: 12,
    });

    char.feats = [
      { id: 'tough-1', name: 'Tough', category: 'origin', sourceLabel: 'Background: Farmer', modifiers: [] },
    ];
    expect(computeLevel1MaxHp(char, 2)).toEqual({
      hitDie: 10,
      conMod: 2,
      toughBonus: 2,
      total: 14,
    });
  });

  it('clamps Level 1 Max HP to at least 1 for very negative CON', () => {
    const char = createBlankCharacter();
    char.classes = [
      { classId: 'wizard', className: 'Wizard', level: 1, hitDie: 6, hitDiceUsed: 0 },
    ];
    expect(computeLevel1MaxHp(char, -8).total).toBe(1);
  });
});
