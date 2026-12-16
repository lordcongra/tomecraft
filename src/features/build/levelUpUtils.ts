import type { Character, ClassLevel, SpellSlotPool } from '@/types';

const FULL_CASTER_SLOTS: ReadonlyArray<ReadonlyArray<number>> = [
  [],
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

const FULL_CASTER_IDS = new Set(['bard', 'cleric', 'druid', 'sorcerer', 'wizard']);
const HALF_CASTER_IDS = new Set(['paladin', 'ranger']);
const THIRD_CASTER_SUBCLASS_IDS = new Set(['eldritch-knight', 'arcane-trickster']);
const THIRD_CASTER_SUBCLASS_NAMES = new Set(['eldritch knight', 'arcane trickster']);

const STANDARD_ASI_LEVELS = [4, 8, 12, 16, 19] as const;
const FIGHTER_ASI_LEVELS = [4, 6, 8, 12, 14, 16, 19] as const;
const ROGUE_ASI_LEVELS = [4, 8, 10, 12, 16, 19] as const;

function isThirdCaster(cls: ClassLevel): boolean {
  if (cls.level < 3) return false;
  if (cls.subclassId && THIRD_CASTER_SUBCLASS_IDS.has(cls.subclassId.toLowerCase())) {
    return true;
  }
  if (cls.subclassName && THIRD_CASTER_SUBCLASS_NAMES.has(cls.subclassName.trim().toLowerCase())) {
    return true;
  }
  return false;
}

function getWarlockPactConfig(warlockLevel: number): {
  count: number;
  slotLevel: 1 | 2 | 3 | 4 | 5;
} | null {
  const lvl = Math.min(20, Math.max(0, Math.floor(warlockLevel)));
  if (lvl <= 0) return null;

  let count = 2;
  if (lvl === 1) count = 1;
  else if (lvl >= 17) count = 4;
  else if (lvl >= 11) count = 3;

  let slotLevel: 1 | 2 | 3 | 4 | 5 = 1;
  if (lvl >= 9) slotLevel = 5;
  else if (lvl >= 7) slotLevel = 4;
  else if (lvl >= 5) slotLevel = 3;
  else if (lvl >= 3) slotLevel = 2;

  return { count, slotLevel };
}

/**
 * Compute 2024 D&D 5e SpellSlotPool entries from character classes (full, half, third, and Warlock Pact Magic),
 * preserving existing `current` slot counts wherever `max >= current`.
 */
export function computeSpellSlotPools(
  classes: readonly ClassLevel[],
  existingSlots: readonly SpellSlotPool[] = [],
): SpellSlotPool[] {
  const standardCasters = classes.filter(
    (cls) =>
      FULL_CASTER_IDS.has(cls.classId.toLowerCase()) ||
      HALF_CASTER_IDS.has(cls.classId.toLowerCase()) ||
      isThirdCaster(cls),
  );
  const isMulticlassStandardCaster = standardCasters.length > 1;

  let effectiveCasterLevel = 0;
  let warlockLevel = 0;

  for (const cls of classes) {
    const id = cls.classId.toLowerCase();
    const lvl = Math.min(20, Math.max(0, Math.floor(cls.level)));
    if (lvl <= 0) continue;

    if (id === 'warlock') {
      warlockLevel += lvl;
    } else if (FULL_CASTER_IDS.has(id)) {
      effectiveCasterLevel += lvl;
    } else if (HALF_CASTER_IDS.has(id)) {
      effectiveCasterLevel += Math.ceil(lvl / 2);
    } else if (isThirdCaster(cls)) {
      effectiveCasterLevel += isMulticlassStandardCaster ? Math.floor(lvl / 3) : Math.ceil(lvl / 3);
    }
  }

  effectiveCasterLevel = Math.min(20, effectiveCasterLevel);
  const nextPools: SpellSlotPool[] = [];

  const findExisting = (level: number, isPactMagic: boolean): SpellSlotPool | undefined =>
    existingSlots.find((s) => s.level === level && Boolean(s.isPactMagic) === isPactMagic);

  const slotCounts = FULL_CASTER_SLOTS[effectiveCasterLevel] ?? [];
  for (let i = 0; i < slotCounts.length; i += 1) {
    const max = slotCounts[i];
    if (max <= 0) continue;
    const level = (i + 1) as SpellSlotPool['level'];
    const existing = findExisting(level, false);
    const current = existing ? Math.min(existing.current, max) : max;
    nextPools.push({
      level,
      current,
      max,
      resetOn: 'long-rest',
    });
  }

  const pact = getWarlockPactConfig(warlockLevel);
  if (pact) {
    const existingPact = findExisting(pact.slotLevel, true);
    const current = existingPact ? Math.min(existingPact.current, pact.count) : pact.count;
    nextPools.push({
      level: pact.slotLevel,
      current,
      max: pact.count,
      resetOn: 'short-rest',
      isPactMagic: true,
    });
  }

  return nextPools;
}

/**
 * Sync `character.spellSlots` from `character.classes` unless `spellSlotsManualOverride` is enabled.
 */
export function syncCharacterSpellSlots(character: Character): Character {
  if (character.spellSlotsManualOverride) {
    return character;
  }
  return {
    ...character,
    spellSlots: computeSpellSlotPools(character.classes, character.spellSlots),
  };
}

export interface LevelUpHpParams {
  hitDie: 6 | 8 | 10 | 12;
  conMod: number;
  mode: 'average' | 'roll';
  rollValue?: number;
  hasTough?: boolean;
  levelsGained?: number;
}

export interface LevelUpHpBreakdown {
  hitDie: 6 | 8 | 10 | 12;
  basePerLevel: number;
  conMod: number;
  toughBonusPerLevel: number;
  perLevelGain: number;
  levelsGained: number;
  totalGain: number;
}

/**
 * Compute HP gained on level-up using 2024 rules:
 * Fixed Average (`Math.floor(hitDie / 2) + 1 + CON mod`) or custom roll (`[1, hitDie] + CON mod`),
 * plus Tough (`+2` per level), minimum 1 HP gained per level.
 */
export function computeLevelUpHpGain(params: LevelUpHpParams): LevelUpHpBreakdown {
  const { hitDie, conMod, mode, rollValue, hasTough = false } = params;
  const levelsGained = Math.max(1, Math.floor(params.levelsGained ?? 1));
  const fixedAverage = Math.floor(hitDie / 2) + 1;

  const basePerLevel =
    mode === 'average'
      ? fixedAverage
      : Math.min(hitDie, Math.max(1, Math.round(rollValue ?? fixedAverage)));

  const toughBonusPerLevel = hasTough ? 2 : 0;
  const perLevelGain = Math.max(1, basePerLevel + conMod + toughBonusPerLevel);

  return {
    hitDie,
    basePerLevel,
    conMod,
    toughBonusPerLevel,
    perLevelGain,
    levelsGained,
    totalGain: perLevelGain * levelsGained,
  };
}

export function characterHasToughFeat(character: Character): boolean {
  return character.feats.some((f) => f.name.trim().toLowerCase() === 'tough');
}

/**
 * Return any ASI/Feat milestone levels crossed between `prevLevel` (exclusive) and `newLevel` (inclusive).
 */
export function getAsiLevelsUnlocked(
  prevLevel: number,
  newLevel: number,
  classId: string,
): number[] {
  const normalizedId = classId.toLowerCase();
  const table: readonly number[] =
    normalizedId === 'fighter'
      ? FIGHTER_ASI_LEVELS
      : normalizedId === 'rogue'
        ? ROGUE_ASI_LEVELS
        : STANDARD_ASI_LEVELS;

  return table.filter((lvl) => lvl > prevLevel && lvl <= newLevel);
}

/**
 * True when the class reaches Lv 3+ and does not yet have a subclass selected.
 */
export function shouldPromptSubclass(cls: ClassLevel, newLevel: number): boolean {
  return newLevel >= 3 && !cls.subclassId && !cls.subclassName?.trim();
}
