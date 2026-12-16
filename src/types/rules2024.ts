/**
 * Core 2024 D&D 5e ruleset primitive unions and constants.
 */

export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export type WeaponMastery =
  | 'cleave'
  | 'graze'
  | 'nick'
  | 'push'
  | 'sap'
  | 'slow'
  | 'topple'
  | 'vex';

export type FeatCategory = 'origin' | 'general' | 'fighting-style' | 'epic-boon';

export type ActionEconomy =
  | 'action'
  | 'bonus-action'
  | 'reaction'
  | 'free'
  | 'minute'
  | 'hour';

/**
 * 2024 Exhaustion levels range from 0 (none) to 6 (death),
 * imposing -2 per level to d20 Tests and -5 ft speed per level.
 */
export type ExhaustionLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type RestType = 'short' | 'long';
