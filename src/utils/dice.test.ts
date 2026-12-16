import { describe, expect, it } from 'vitest';
import { parseDiceFormula, rollDice } from '@/utils/dice';

function sequenceRng(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index % values.length];
    index += 1;
    return value;
  };
}

describe('parseDiceFormula', () => {
  it('parses standard expressions with bonuses and subtraction', () => {
    const parsed = parseDiceFormula('1d20 + 5');
    expect(parsed.terms).toEqual([{ count: 1, sides: 20, sign: 1, keepHighest: undefined, keepLowest: undefined }]);
    expect(parsed.flatBonus).toBe(5);

    const multi = parseDiceFormula('2d6 + 1d4 - 2');
    expect(multi.terms).toHaveLength(2);
    expect(multi.flatBonus).toBe(-2);
  });

  it('parses keep-highest and keep-lowest expressions', () => {
    const kh = parseDiceFormula('4d6kh3');
    expect(kh.terms[0]).toMatchObject({ count: 4, sides: 6, keepHighest: 3 });

    const kl = parseDiceFormula('2d20kl1');
    expect(kl.terms[0]).toMatchObject({ count: 2, sides: 20, keepLowest: 1 });
  });

  it('throws on invalid formulas', () => {
    expect(() => parseDiceFormula('')).toThrow();
    expect(() => parseDiceFormula('2d6kh5')).toThrow();
    expect(() => parseDiceFormula('abc')).toThrow();
  });
});

describe('rollDice', () => {
  it('rolls deterministically with an injectable RNG', () => {
    // 0.95 * 20 -> 19 + 1 = 20 (critical!)
    const crit = rollDice('1d20+5', { rng: sequenceRng([0.95]) });
    expect(crit.total).toBe(25);
    expect(crit.isCritical).toBe(true);
    expect(crit.isFumble).toBe(false);

    // 0.0 -> 1 (fumble!)
    const fumble = rollDice('1d20+3', { rng: sequenceRng([0.0]) });
    expect(fumble.total).toBe(4);
    expect(fumble.isFumble).toBe(true);
    expect(fumble.isCritical).toBe(false);
  });

  it('handles 4d6kh3 by dropping the lowest die', () => {
    // Rolls: 1 (0.0), 6 (0.9), 4 (0.55), 5 (0.75) -> keeps 6+4+5 = 15
    const result = rollDice('4d6kh3', { rng: sequenceRng([0.0, 0.9, 0.55, 0.75]) });
    expect(result.total).toBe(15);
    expect(result.terms[0].rolls.filter((r) => r.kept)).toHaveLength(3);
    expect(result.terms[0].rolls.find((r) => !r.kept)?.value).toBe(1);
  });

  it('handles advantage and disadvantage on d20 rolls', () => {
    // 0.1 -> 3, 0.85 -> 18
    const adv = rollDice('1d20+4', { mode: 'advantage', rng: sequenceRng([0.1, 0.85]) });
    expect(adv.advantageRolls).toEqual([3, 18]);
    expect(adv.total).toBe(22);

    const dis = rollDice('1d20+4', { mode: 'disadvantage', rng: sequenceRng([0.1, 0.85]) });
    expect(dis.advantageRolls).toEqual([3, 18]);
    expect(dis.total).toBe(7);
  });
});
