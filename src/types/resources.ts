/**
 * Reset cadence for character resource pools and spell slots.
 */
export type ResetTrigger = 'short-rest' | 'long-rest' | 'dawn' | 'initiative' | 'manual';

/**
 * Tracked class, species, feat, or item resource pool (e.g. Second Wind, Ki/Focus).
 */
export interface ResourcePool {
  id: string;
  name: string;
  current: number;
  max: number;
  resetOn: ResetTrigger;
  sourceLabel?: string;
}

/**
 * Spell slot pool for a specific spell level (1-9), supporting standard or Pact Magic.
 */
export interface SpellSlotPool {
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  current: number;
  max: number;
  resetOn: 'short-rest' | 'long-rest';
  isPactMagic?: boolean;
}
