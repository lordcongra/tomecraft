import type { Character, ExhaustionLevel, RestType } from '@/types';
import { abilityScoreToModifier } from '@/utils/statResolver';

export interface RestOptions {
  /** Number of Hit Dice to spend per classId during a Short Rest. */
  hitDiceToSpend?: Record<string, number>;
  /** Optional explicit die rolls per classId (defaults to fixed average roll). */
  hitDieRolls?: Record<string, number[]>;
  /** Condition/buff names to clear upon finishing the rest. */
  clearConditions?: string[];
}

export interface RestSummary {
  restType: RestType;
  hpBefore: number;
  hpAfter: number;
  hpRecovered: number;
  tempHpCleared: number;
  hitDiceSpent: number;
  hitDiceRecovered: number;
  resetResources: string[];
  resetSpellSlotLevels: number[];
  clearedConditions: string[];
}

export function getDefaultHitDieAverage(hitDie: 6 | 8 | 10 | 12): number {
  return hitDie / 2 + 1;
}

export function computeHitDieHeal(roll: number, conMod: number): number {
  return Math.max(1, roll + conMod);
}

/**
 * Apply a 2024 D&D 5e Short or Long Rest transition to a Character without mutating the input.
 */
export function applyRest(
  character: Character,
  restType: RestType,
  options: RestOptions = {},
): { character: Character; summary: RestSummary } {
  const hpBefore = character.hp.current;
  const resetResources: string[] = [];
  const resetSpellSlotLevels: number[] = [];
  const clearSet = new Set((options.clearConditions ?? []).map((c) => c.trim().toLowerCase()));
  const clearedConditions: string[] = [];

  const nextConditions = character.conditions.filter((cond) => {
    if (clearSet.has(cond.trim().toLowerCase())) {
      clearedConditions.push(cond);
      return false;
    }
    return true;
  });

  if (restType === 'short') {
    const conScore = (character.baseAbilities.con ?? 10) + (character.abilityBonuses.con ?? 0);
    const conMod = abilityScoreToModifier(conScore);

    let hpCurrent = character.hp.current;
    let hitDiceSpent = 0;

    const nextClasses = character.classes.map((cls) => {
      const requested = Math.max(0, options.hitDiceToSpend?.[cls.classId] ?? 0);
      const available = Math.max(0, cls.level - cls.hitDiceUsed);
      const toSpend = Math.min(requested, available);
      if (toSpend === 0) {
        return cls;
      }

      const providedRolls = options.hitDieRolls?.[cls.classId] ?? [];
      for (let i = 0; i < toSpend; i += 1) {
        const roll = providedRolls[i] ?? getDefaultHitDieAverage(cls.hitDie);
        const healed = computeHitDieHeal(roll, conMod);
        hpCurrent = Math.min(character.hp.max, hpCurrent + healed);
      }

      hitDiceSpent += toSpend;
      return { ...cls, hitDiceUsed: cls.hitDiceUsed + toSpend };
    });

    const nextResources = character.resources.map((pool) => {
      if (pool.resetOn === 'short-rest') {
        resetResources.push(pool.name);
        return { ...pool, current: pool.max };
      }
      return pool;
    });

    const nextSpellSlots = character.spellSlots.map((slot) => {
      if (slot.resetOn === 'short-rest') {
        resetSpellSlotLevels.push(slot.level);
        return { ...slot, current: slot.max };
      }
      return slot;
    });

    const nextCharacter: Character = {
      ...character,
      classes: nextClasses,
      hp: { ...character.hp, current: hpCurrent },
      resources: nextResources,
      spellSlots: nextSpellSlots,
      conditions: nextConditions,
    };

    return {
      character: nextCharacter,
      summary: {
        restType,
        hpBefore,
        hpAfter: hpCurrent,
        hpRecovered: hpCurrent - hpBefore,
        tempHpCleared: 0,
        hitDiceSpent,
        hitDiceRecovered: 0,
        resetResources,
        resetSpellSlotLevels,
        clearedConditions,
      },
    };
  }

  // Long Rest (2024 5e rules: full HP, clear temp HP, recover ALL spent Hit Dice, -1 Exhaustion)
  let hitDiceRecovered = 0;
  const nextClasses = character.classes.map((cls) => {
    if (cls.hitDiceUsed > 0) {
      hitDiceRecovered += cls.hitDiceUsed;
      return { ...cls, hitDiceUsed: 0 };
    }
    return cls;
  });

  const nextResources = character.resources.map((pool) => {
    if (pool.resetOn === 'short-rest' || pool.resetOn === 'long-rest' || pool.resetOn === 'dawn') {
      resetResources.push(pool.name);
      return { ...pool, current: pool.max };
    }
    return pool;
  });

  const nextSpellSlots = character.spellSlots.map((slot) => {
    resetSpellSlotLevels.push(slot.level);
    return { ...slot, current: slot.max };
  });

  const nextExhaustion = (
    character.exhaustion > 0 ? character.exhaustion - 1 : 0
  ) as ExhaustionLevel;

  const tempHpCleared = character.hp.temp;
  const hpAfter = character.hp.max;

  const nextCharacter: Character = {
    ...character,
    classes: nextClasses,
    hp: { current: hpAfter, max: character.hp.max, temp: 0 },
    deathSaves: { successes: 0, failures: 0 },
    exhaustion: nextExhaustion,
    concentratingOn: undefined,
    resources: nextResources,
    spellSlots: nextSpellSlots,
    conditions: nextConditions,
  };

  return {
    character: nextCharacter,
    summary: {
      restType,
      hpBefore,
      hpAfter,
      hpRecovered: Math.max(0, hpAfter - hpBefore),
      tempHpCleared,
      hitDiceSpent: 0,
      hitDiceRecovered,
      resetResources,
      resetSpellSlotLevels,
      clearedConditions,
    },
  };
}
