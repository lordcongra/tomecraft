import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ROLLED_ASSIGNMENTS,
  POINT_BUY_BUDGET,
  applyRolledAssignments,
  assignRolledSlot,
  assignStandardArrayValue,
  computeLevel1MaxHp,
  createPointBuyBaseline,
  createStandardArrayAbilities,
  getPointBuySpent,
  hasUnappliedBackgroundAsi,
  roll4d6DropLowest,
  rollAbilityScoreSet,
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

  it('rolls 4d6 drop lowest deterministically and builds a sorted 6-score set', () => {
    const seq = [0.0, 0.5, 0.7, 0.99]; // rolls [1, 4, 5, 6] -> drop 1 -> 15
    let i = 0;
    const rng = () => seq[i++ % seq.length];
    expect(roll4d6DropLowest(rng)).toBe(15);

    const pool = rollAbilityScoreSet(rng);
    expect(pool).toHaveLength(6);
    for (let idx = 0; idx < pool.length; idx += 1) {
      expect(pool[idx]).toBeGreaterThanOrEqual(3);
      expect(pool[idx]).toBeLessThanOrEqual(18);
      if (idx > 0) expect(pool[idx - 1]).toBeGreaterThanOrEqual(pool[idx]);
    }
  });

  it('swap-assigns rolled pool slots 1-to-1 even when rolled values tie', () => {
    const pool = [16, 14, 14, 12, 10, 8];
    const swapped = assignRolledSlot(DEFAULT_ROLLED_ASSIGNMENTS, 'wis', 0);
    expect(swapped.wis).toBe(0);
    expect(swapped.str).toBe(4);
    const abilities = applyRolledAssignments(pool, swapped);
    expect(abilities).toEqual({
      str: 10,
      dex: 14,
      con: 14,
      int: 12,
      wis: 16,
      cha: 8,
    });
  });

  it('detects unapplied Background ASI changes accurately', () => {
    const blankBonuses = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
    expect(hasUnappliedBackgroundAsi(blankBonuses, '2-1', 'str', 'con', ['str', 'dex', 'con'])).toBe(true);

    const applied21 = { str: 2, dex: 0, con: 1, int: 0, wis: 0, cha: 0 };
    expect(hasUnappliedBackgroundAsi(applied21, '2-1', 'str', 'con', ['str', 'dex', 'con'])).toBe(false);
    expect(hasUnappliedBackgroundAsi(applied21, '2-1', 'dex', 'con', ['str', 'dex', 'con'])).toBe(true);

    const applied111 = { str: 1, dex: 1, con: 1, int: 0, wis: 0, cha: 0 };
    expect(hasUnappliedBackgroundAsi(applied111, '1-1-1', 'str', 'con', ['str', 'dex', 'con'])).toBe(false);
    expect(hasUnappliedBackgroundAsi(applied111, '1-1-1', 'str', 'con', ['str', 'str', 'con'])).toBe(true);
  });
});
