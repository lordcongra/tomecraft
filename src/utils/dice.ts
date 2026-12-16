/**
 * Pure D&D 5e dice formula parser and deterministic/injectable-RNG roller.
 * Supports standard expressions (1d20+5, 2d6+3, d20-1), keep-highest/lowest
 * (4d6kh3, 2d20kl1), and advantage/disadvantage roll modes.
 */

export type RollMode = 'normal' | 'advantage' | 'disadvantage';

/** Returns a pseudo-random float in [0, 1). */
export type RngFn = () => number;

export interface DiceTerm {
  count: number;
  sides: number;
  sign: 1 | -1;
  keepHighest?: number;
  keepLowest?: number;
}

export interface ParsedDiceFormula {
  raw: string;
  terms: DiceTerm[];
  flatBonus: number;
}

export interface DieRollDetail {
  value: number;
  kept: boolean;
}

export interface TermRollResult {
  formula: string;
  sides: number;
  sign: 1 | -1;
  rolls: DieRollDetail[];
  subtotal: number;
}

export interface DiceRollResult {
  formula: string;
  mode: RollMode;
  total: number;
  terms: TermRollResult[];
  flatBonus: number;
  isCritical: boolean;
  isFumble: boolean;
  advantageRolls?: [number, number];
}

export interface RollDiceOptions {
  mode?: RollMode;
  rng?: RngFn;
}

const TOKEN_REGEX = /([+-]?)\s*(\d*d\d+(?:k[hl]\d+)?|\d+)/gi;
const DICE_PART_REGEX = /^(\d*)d(\d+)(?:k([hl])(\d+))?$/i;

/**
 * Parse a D&D dice formula such as `1d20+5`, `2d6 + 1d4 - 1`, or `4d6kh3`.
 */
export function parseDiceFormula(formula: string): ParsedDiceFormula {
  const trimmed = formula.trim();
  if (!trimmed) {
    throw new Error('Dice formula cannot be empty.');
  }

  const normalized = trimmed.replace(/\s+/g, '');
  const terms: DiceTerm[] = [];
  let flatBonus = 0;
  let consumedLength = 0;

  TOKEN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_REGEX.exec(normalized)) !== null) {
    if (match.index !== consumedLength) {
      throw new Error(`Invalid token in dice formula "${formula}" near "${normalized.slice(consumedLength)}".`);
    }
    consumedLength = TOKEN_REGEX.lastIndex;

    const signChar = match[1];
    const body = match[2];
    const sign: 1 | -1 = signChar === '-' ? -1 : 1;

    const diceMatch = DICE_PART_REGEX.exec(body);
    if (diceMatch) {
      const count = diceMatch[1] ? Number.parseInt(diceMatch[1], 10) : 1;
      const sides = Number.parseInt(diceMatch[2], 10);
      const keepKind = diceMatch[3]?.toLowerCase();
      const keepCount = diceMatch[4] ? Number.parseInt(diceMatch[4], 10) : undefined;

      if (count < 1 || count > 1000) {
        throw new Error(`Dice count out of range (1-1000) in "${formula}".`);
      }
      if (sides < 2 || sides > 1000) {
        throw new Error(`Dice sides out of range (2-1000) in "${formula}".`);
      }
      if (keepCount !== undefined && (keepCount < 1 || keepCount > count)) {
        throw new Error(`Keep count (${keepCount}) must be between 1 and ${count} in "${formula}".`);
      }

      terms.push({
        count,
        sides,
        sign,
        keepHighest: keepKind === 'h' ? keepCount : undefined,
        keepLowest: keepKind === 'l' ? keepCount : undefined,
      });
    } else {
      const value = Number.parseInt(body, 10);
      if (Number.isNaN(value)) {
        throw new Error(`Invalid constant "${body}" in dice formula "${formula}".`);
      }
      flatBonus += sign * value;
    }
  }

  if (consumedLength !== normalized.length || (terms.length === 0 && flatBonus === 0 && !/^[+-]?\d+$/.test(normalized))) {
    throw new Error(`Unrecognized dice formula "${formula}".`);
  }

  return { raw: trimmed, terms, flatBonus };
}

function rollSingleDie(sides: number, rng: RngFn): number {
  const sample = rng();
  const clamped = Math.min(Math.max(sample, 0), 0.999999999999);
  return Math.floor(clamped * sides) + 1;
}

function applyKeepFilter(values: number[], keepHighest?: number, keepLowest?: number): DieRollDetail[] {
  const details: DieRollDetail[] = values.map((value) => ({ value, kept: true }));
  if (keepHighest === undefined && keepLowest === undefined) {
    return details;
  }

  const indexed = values.map((value, index) => ({ value, index }));
  indexed.sort((a, b) => a.value - b.value);

  const keepSet = new Set<number>();
  if (keepHighest !== undefined) {
    for (const item of indexed.slice(-keepHighest)) {
      keepSet.add(item.index);
    }
  } else if (keepLowest !== undefined) {
    for (const item of indexed.slice(0, keepLowest)) {
      keepSet.add(item.index);
    }
  }

  return details.map((detail, idx) => ({
    value: detail.value,
    kept: keepSet.has(idx),
  }));
}

function formatTermLabel(term: DiceTerm): string {
  const keepSuffix =
    term.keepHighest !== undefined
      ? `kh${term.keepHighest}`
      : term.keepLowest !== undefined
        ? `kl${term.keepLowest}`
        : '';
  const prefix = term.sign === -1 ? '-' : '';
  return `${prefix}${term.count}d${term.sides}${keepSuffix}`;
}

/**
 * Roll a parsed or string D&D dice formula with optional advantage/disadvantage and injectable RNG.
 */
export function rollDice(formula: string, options: RollDiceOptions = {}): DiceRollResult {
  const mode: RollMode = options.mode ?? 'normal';
  const rng: RngFn = options.rng ?? Math.random;
  const parsed = parseDiceFormula(formula);

  const termResults: TermRollResult[] = [];
  let total = parsed.flatBonus;
  let isCritical = false;
  let isFumble = false;
  let advantageRolls: [number, number] | undefined;

  for (let i = 0; i < parsed.terms.length; i += 1) {
    const term = parsed.terms[i];
    const isPrimaryD20 = i === 0 && term.count === 1 && term.sides === 20 && term.sign === 1 && mode !== 'normal';

    if (isPrimaryD20) {
      const r1 = rollSingleDie(20, rng);
      const r2 = rollSingleDie(20, rng);
      advantageRolls = [r1, r2];
      const keptValue = mode === 'advantage' ? Math.max(r1, r2) : Math.min(r1, r2);
      const keptFirst = keptValue === r1;
      const rolls: DieRollDetail[] = [
        { value: r1, kept: keptFirst },
        { value: r2, kept: !keptFirst },
      ];
      total += keptValue;
      isCritical = keptValue === 20;
      isFumble = keptValue === 1;
      termResults.push({
        formula: formatTermLabel(term),
        sides: term.sides,
        sign: term.sign,
        rolls,
        subtotal: keptValue,
      });
      continue;
    }

    const rawValues: number[] = [];
    for (let d = 0; d < term.count; d += 1) {
      rawValues.push(rollSingleDie(term.sides, rng));
    }

    const rolls = applyKeepFilter(rawValues, term.keepHighest, term.keepLowest);
    const keptSum = rolls.reduce((sum, r) => (r.kept ? sum + r.value : sum), 0);
    const subtotal = term.sign * keptSum;
    total += subtotal;

    if (i === 0 && term.count === 1 && term.sides === 20 && term.sign === 1) {
      isCritical = keptSum === 20;
      isFumble = keptSum === 1;
    }

    termResults.push({
      formula: formatTermLabel(term),
      sides: term.sides,
      sign: term.sign,
      rolls,
      subtotal,
    });
  }

  return {
    formula: parsed.raw,
    mode,
    total,
    terms: termResults,
    flatBonus: parsed.flatBonus,
    isCritical,
    isFumble,
    advantageRolls,
  };
}
