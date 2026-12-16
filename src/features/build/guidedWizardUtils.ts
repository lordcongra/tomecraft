import type { AbilityKey, Character } from '@/types';
import { buildBackgroundAsiBonuses } from '@/utils/adapter2014';
import { rollDice, type RngFn } from '@/utils/dice';
import { ABILITY_KEYS } from '@/utils/statResolver';

export type AbilityMethod = 'standard' | 'point-buy' | 'roll' | 'manual';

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

export const DEFAULT_ROLLED_ASSIGNMENTS: Record<AbilityKey, number> = {
  str: 0,
  dex: 1,
  con: 2,
  int: 3,
  wis: 4,
  cha: 5,
};

/**
 * Roll 4d6 and drop the lowest die (4d6kh3).
 */
export function roll4d6DropLowest(rng?: RngFn): number {
  return rollDice('4d6kh3', { rng }).total;
}

/**
 * Roll a 6-score ability array using 4d6 drop lowest, sorted descending.
 */
export function rollAbilityScoreSet(rng?: RngFn): number[] {
  const scores: number[] = [];
  for (let i = 0; i < ABILITY_KEYS.length; i += 1) {
    scores.push(roll4d6DropLowest(rng));
  }
  return scores.sort((a, b) => b - a);
}

/**
 * Swap-assign a rolled pool slot index to `targetKey` so all 6 rolled dice remain 1-to-1.
 */
export function assignRolledSlot(
  assignments: Record<AbilityKey, number>,
  targetKey: AbilityKey,
  nextSlotIndex: number,
): Record<AbilityKey, number> {
  const prevSlotIndex = assignments[targetKey];
  if (prevSlotIndex === nextSlotIndex) return assignments;
  const swapKey = ABILITY_KEYS.find((k) => k !== targetKey && assignments[k] === nextSlotIndex);
  const next = { ...assignments, [targetKey]: nextSlotIndex };
  if (swapKey) {
    next[swapKey] = prevSlotIndex;
  }
  return next;
}

/**
 * Materialize a rolled 6-score pool + slot assignments into baseAbilities.
 */
export function applyRolledAssignments(
  pool: readonly number[],
  assignments: Record<AbilityKey, number>,
): Record<AbilityKey, number> {
  return {
    str: pool[assignments.str] ?? 10,
    dex: pool[assignments.dex] ?? 10,
    con: pool[assignments.con] ?? 10,
    int: pool[assignments.int] ?? 10,
    wis: pool[assignments.wis] ?? 10,
    cha: pool[assignments.cha] ?? 10,
  };
}

/**
 * Return true when the currently selected Background ASI dropdowns differ from
 * `character.abilityBonuses`, indicating the user has unapplied ASI changes.
 */
export function hasUnappliedBackgroundAsi(
  abilityBonuses: Record<AbilityKey, number>,
  asiMode: '2-1' | '1-1-1',
  plusTwo: AbilityKey,
  plusOne: AbilityKey,
  tripleAsi: readonly [AbilityKey, AbilityKey, AbilityKey],
): boolean {
  try {
    const expected = buildBackgroundAsiBonuses(
      asiMode === '2-1'
        ? { mode: '2-1', plusTwo, plusOne }
        : { mode: '1-1-1', abilities: [tripleAsi[0], tripleAsi[1], tripleAsi[2]] },
    );
    return ABILITY_KEYS.some((key) => (abilityBonuses[key] ?? 0) !== expected[key]);
  } catch {
    return true;
  }
}
