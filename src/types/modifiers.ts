import type { AbilityKey } from '@/types/rules2024';

/**
 * How multiple modifiers targeting the same stat combine.
 */
export type StackingRule = 'stack' | 'highest' | 'override' | 'advantage' | 'disadvantage';

/**
 * Canonical stat targets addressable by the modifier engine.
 */
export type StatTarget =
  | `ability.${AbilityKey}`
  | `save.${AbilityKey}`
  | `skill.${string}`
  | 'ac'
  | 'maxHp'
  | 'initiative'
  | 'speed.walk'
  | 'speed.fly'
  | 'speed.swim'
  | 'speed.climb'
  | 'proficiencyBonus'
  | 'spellSaveDc'
  | 'spellAttackBonus'
  | 'attackBonus'
  | 'damageBonus';

/**
 * Declarative predicate controlling when a modifier is active.
 */
export interface ConditionPredicate {
  kind:
    | 'always'
    | 'equipped'
    | 'attuned'
    | 'unarmored'
    | 'armored'
    | 'shield-equipped'
    | 'condition-active'
    | 'concentrating'
    | 'min-level';
  value?: string | number | boolean;
}

/**
 * A single ruleset or homebrew modifier contributing to character stats.
 */
export interface Modifier {
  id: string;
  sourceId: string;
  sourceLabel: string;
  target: StatTarget;
  value: number;
  stacking: StackingRule;
  condition?: ConditionPredicate;
  notes?: string;
}

/**
 * A single evaluated line item in a stat's provenance breakdown.
 */
export interface StatBreakdownPart {
  sourceId: string;
  label: string;
  value: number;
  stacking: StackingRule;
  applied: boolean;
  reason?: string;
}

/**
 * Full evaluated stat value with transparent provenance parts.
 */
export interface StatBreakdown {
  target: StatTarget;
  base: number;
  total: number;
  parts: StatBreakdownPart[];
}
