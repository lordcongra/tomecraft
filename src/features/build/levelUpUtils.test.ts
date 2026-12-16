import { describe, expect, it } from 'vitest';
import {
  computeLevelUpHpGain,
  computeSpellSlotPools,
  getAsiLevelsUnlocked,
  shouldPromptSubclass,
  syncCharacterSpellSlots,
} from '@/features/build/levelUpUtils';
import type { ClassLevel, SpellSlotPool } from '@/types';
import { createBlankCharacter } from '@/utils/characterFactory';

const makeClass = (
  classId: string,
  level: number,
  subclassId?: string,
): ClassLevel => ({
  classId,
  className: classId.charAt(0).toUpperCase() + classId.slice(1),
  level,
  hitDie: 8,
  hitDiceUsed: 0,
  subclassId,
});

describe('computeSpellSlotPools', () => {
  it('computes 2024 full caster slots (Wizard 5)', () => {
    const slots = computeSpellSlotPools([makeClass('wizard', 5)]);
    expect(slots).toEqual([
      { level: 1, current: 4, max: 4, resetOn: 'long-rest' },
      { level: 2, current: 3, max: 3, resetOn: 'long-rest' },
      { level: 3, current: 2, max: 2, resetOn: 'long-rest' },
    ]);
  });

  it('computes 2024 half caster slots starting at Lv 1 (Paladin 1 and Paladin 5)', () => {
    expect(computeSpellSlotPools([makeClass('paladin', 1)])).toEqual([
      { level: 1, current: 2, max: 2, resetOn: 'long-rest' },
    ]);
    expect(computeSpellSlotPools([makeClass('paladin', 5)])).toEqual([
      { level: 1, current: 4, max: 4, resetOn: 'long-rest' },
      { level: 2, current: 2, max: 2, resetOn: 'long-rest' },
    ]);
  });

  it('computes 2024 third caster slots for Eldritch Knight / Arcane Trickster', () => {
    expect(computeSpellSlotPools([makeClass('fighter', 2)])).toEqual([]);
    expect(computeSpellSlotPools([makeClass('fighter', 3, 'eldritch-knight')])).toEqual([
      { level: 1, current: 2, max: 2, resetOn: 'long-rest' },
    ]);
    expect(computeSpellSlotPools([makeClass('rogue', 7, 'arcane-trickster')])).toEqual([
      { level: 1, current: 4, max: 4, resetOn: 'long-rest' },
      { level: 2, current: 2, max: 2, resetOn: 'long-rest' },
    ]);
  });

  it('computes Warlock Pact Magic separately from standard slots on multiclass', () => {
    const slots = computeSpellSlotPools([makeClass('bard', 3), makeClass('warlock', 5)]);
    expect(slots).toEqual([
      { level: 1, current: 4, max: 4, resetOn: 'long-rest' },
      { level: 2, current: 2, max: 2, resetOn: 'long-rest' },
      { level: 3, current: 2, max: 2, resetOn: 'short-rest', isPactMagic: true },
    ]);
  });

  it('preserves current slot usage where max >= current and clamps when max decreases', () => {
    const existing: SpellSlotPool[] = [
      { level: 1, current: 1, max: 3, resetOn: 'long-rest' },
      { level: 2, current: 2, max: 2, resetOn: 'long-rest' },
    ];
    const leveledUp = computeSpellSlotPools([makeClass('cleric', 3)], existing);
    expect(leveledUp).toEqual([
      { level: 1, current: 1, max: 4, resetOn: 'long-rest' },
      { level: 2, current: 2, max: 2, resetOn: 'long-rest' },
    ]);

    const leveledDown = computeSpellSlotPools([makeClass('cleric', 1)], [
      { level: 1, current: 4, max: 4, resetOn: 'long-rest' },
    ]);
    expect(leveledDown).toEqual([
      { level: 1, current: 2, max: 2, resetOn: 'long-rest' },
    ]);
  });
});

describe('syncCharacterSpellSlots', () => {
  it('skips syncing when spellSlotsManualOverride is true', () => {
    const base = {
      ...createBlankCharacter(),
      classes: [makeClass('wizard', 3)],
      spellSlots: [{ level: 1 as const, current: 1, max: 1, resetOn: 'long-rest' as const }],
      spellSlotsManualOverride: true,
    };
    const synced = syncCharacterSpellSlots(base);
    expect(synced.spellSlots).toEqual([{ level: 1, current: 1, max: 1, resetOn: 'long-rest' }]);
  });
});

describe('computeLevelUpHpGain', () => {
  it('computes fixed average with CON modifier and Tough feat', () => {
    const res = computeLevelUpHpGain({
      hitDie: 10,
      conMod: 3,
      mode: 'average',
      hasTough: true,
    });
    expect(res.basePerLevel).toBe(6);
    expect(res.toughBonusPerLevel).toBe(2);
    expect(res.perLevelGain).toBe(11);
    expect(res.totalGain).toBe(11);
  });

  it('clamps custom roll to [1, hitDie] and enforces minimum 1 HP per level', () => {
    const low = computeLevelUpHpGain({
      hitDie: 6,
      conMod: -4,
      mode: 'roll',
      rollValue: 1,
    });
    expect(low.totalGain).toBe(1);

    const high = computeLevelUpHpGain({
      hitDie: 8,
      conMod: 2,
      mode: 'roll',
      rollValue: 99,
      levelsGained: 2,
    });
    expect(high.basePerLevel).toBe(8);
    expect(high.totalGain).toBe(20);
  });
});

describe('level-up milestones', () => {
  it('detects standard, fighter, and rogue ASI levels', () => {
    expect(getAsiLevelsUnlocked(3, 4, 'wizard')).toEqual([4]);
    expect(getAsiLevelsUnlocked(5, 6, 'fighter')).toEqual([6]);
    expect(getAsiLevelsUnlocked(5, 6, 'wizard')).toEqual([]);
    expect(getAsiLevelsUnlocked(9, 10, 'rogue')).toEqual([10]);
  });

  it('prompts for subclass at Lv 3+ only when none is selected', () => {
    expect(shouldPromptSubclass(makeClass('wizard', 2), 3)).toBe(true);
    expect(shouldPromptSubclass(makeClass('wizard', 2, 'evoker'), 3)).toBe(false);
    expect(shouldPromptSubclass(makeClass('wizard', 1), 2)).toBe(false);
  });
});
