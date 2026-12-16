import type { AbilityKey, Character } from '@/types';
import { ABILITY_KEYS } from '@/utils/statResolver';

export const STANDARD_ARRAY: readonly number[] = [15, 14, 13, 12, 10, 8];
export const POINT_BUY_BUDGET = 27;

export const POINT_BUY_COSTS: Readonly<Record<number, number>> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

/**
 * Compute total 27-point-buy points spent for a base ability score record.
 */
export function getPointBuySpent(baseAbilities: Record<AbilityKey, number>): number {
  let total = 0;
  for (const key of ABILITY_KEYS) {
    const score = Math.min(15, Math.max(8, baseAbilities[key] ?? 8));
    total += POINT_BUY_COSTS[score] ?? 0;
  }
  return total;
}

/**
 * Create a default Standard Array assignment [15, 14, 13, 12, 10, 8].
 */
export function createStandardArrayAbilities(): Record<AbilityKey, number> {
  return {
    str: 15,
    dex: 14,
    con: 13,
    int: 12,
    wis: 10,
    cha: 8,
  };
}

/**
 * Create a baseline 8-across-the-board ability record for 27-point buy.
 */
export function createPointBuyBaseline(): Record<AbilityKey, number> {
  return { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 };
}

/**
 * Assign a Standard Array value to `targetKey`, swapping with whichever other ability
 * currently holds `nextValue` so all 6 array values remain unique when possible.
 */
export function assignStandardArrayValue(
  current: Record<AbilityKey, number>,
  targetKey: AbilityKey,
  nextValue: number,
): Record<AbilityKey, number> {
  const prevValue = current[targetKey];
  if (prevValue === nextValue) return current;
  const swapKey = ABILITY_KEYS.find((k) => k !== targetKey && current[k] === nextValue);
  const next = { ...current, [targetKey]: nextValue };
  if (swapKey) {
    next[swapKey] = prevValue;
  }
  return next;
}

export interface Level1HpBreakdown {
  hitDie: number;
  conMod: number;
  toughBonus: number;
  total: number;
}

/**
 * Compute Level 1 Max HP: hitDie + CON modifier + Tough (+2 if present), minimum 1.
 */
export function computeLevel1MaxHp(character: Character, conMod: number): Level1HpBreakdown {
  const hitDie = character.classes[0]?.hitDie ?? 8;
  const hasTough = character.feats.some((f) => f.name.trim().toLowerCase() === 'tough');
  const toughBonus = hasTough ? 2 : 0;
  const total = Math.max(1, hitDie + conMod + toughBonus);
  return { hitDie, conMod, toughBonus, total };
}
