import type {
  ConditionPredicate,
  Modifier,
  StatBreakdown,
  StatBreakdownPart,
  StatTarget,
} from '@/types';

/**
 * Runtime character state used to evaluate Modifier ConditionPredicates.
 */
export interface EvaluationContext {
  totalLevel: number;
  activeConditions: string[];
  concentratingOn?: string;
  isArmored: boolean;
  hasShieldEquipped: boolean;
  equippedItemIds: Set<string>;
  attunedItemIds: Set<string>;
}

export type AdvantageState = 'normal' | 'advantage' | 'disadvantage';

export interface ResolvedStat extends StatBreakdown {
  advantageState: AdvantageState;
}

export interface ConditionEvaluation {
  active: boolean;
  reason?: string;
}

/**
 * Evaluate whether a modifier's ConditionPredicate is satisfied in the current context.
 */
export function evaluateCondition(
  predicate: ConditionPredicate | undefined,
  sourceId: string,
  context: EvaluationContext,
): ConditionEvaluation {
  if (!predicate || predicate.kind === 'always') {
    return { active: true };
  }

  switch (predicate.kind) {
    case 'equipped': {
      const targetId = typeof predicate.value === 'string' ? predicate.value : sourceId;
      const active = context.equippedItemIds.has(targetId);
      return active ? { active: true } : { active: false, reason: 'Item not equipped' };
    }
    case 'attuned': {
      const targetId = typeof predicate.value === 'string' ? predicate.value : sourceId;
      const active = context.attunedItemIds.has(targetId);
      return active ? { active: true } : { active: false, reason: 'Item not attuned' };
    }
    case 'unarmored': {
      const active = !context.isArmored;
      return active ? { active: true } : { active: false, reason: 'Requires no armor' };
    }
    case 'armored': {
      const active = context.isArmored;
      return active ? { active: true } : { active: false, reason: 'Requires armor' };
    }
    case 'shield-equipped': {
      const active = context.hasShieldEquipped;
      return active ? { active: true } : { active: false, reason: 'Requires shield equipped' };
    }
    case 'condition-active': {
      const expected = String(predicate.value ?? '').trim().toLowerCase();
      if (!expected) {
        return { active: false, reason: 'Missing condition name' };
      }
      const active = context.activeConditions.some((c) => c.trim().toLowerCase() === expected);
      return active ? { active: true } : { active: false, reason: `Condition "${predicate.value}" inactive` };
    }
    case 'concentrating': {
      if (!context.concentratingOn) {
        return { active: false, reason: 'Not concentrating' };
      }
      if (typeof predicate.value === 'string' && predicate.value.trim().length > 0) {
        const expected = predicate.value.trim().toLowerCase();
        const active = context.concentratingOn.trim().toLowerCase() === expected;
        return active
          ? { active: true }
          : { active: false, reason: `Not concentrating on "${predicate.value}"` };
      }
      return { active: true };
    }
    case 'min-level': {
      const required = typeof predicate.value === 'number' ? predicate.value : Number(predicate.value ?? 1);
      const active = context.totalLevel >= required;
      return active ? { active: true } : { active: false, reason: `Requires level ${required}` };
    }
  }
}

/**
 * Determine net 5e advantage/disadvantage state from applied breakdown parts.
 */
export function summarizeAdvantage(parts: StatBreakdownPart[]): AdvantageState {
  const hasAdv = parts.some((p) => p.applied && p.stacking === 'advantage');
  const hasDis = parts.some((p) => p.applied && p.stacking === 'disadvantage');
  if (hasAdv && hasDis) {
    return 'normal';
  }
  if (hasAdv) {
    return 'advantage';
  }
  if (hasDis) {
    return 'disadvantage';
  }
  return 'normal';
}

/**
 * Resolve all modifiers targeting a single StatTarget into a transparent StatBreakdown.
 */
export function resolveStatStacking(
  target: StatTarget,
  base: number,
  modifiers: Modifier[],
  context: EvaluationContext,
): ResolvedStat {
  const relevant = modifiers.filter((m) => m.target === target);
  const parts: StatBreakdownPart[] = [];

  const activeOverrides: Modifier[] = [];
  const activeHighest: Modifier[] = [];
  const activeStack: Modifier[] = [];
  const activeAdvDis: Modifier[] = [];

  for (const mod of relevant) {
    const evalResult = evaluateCondition(mod.condition, mod.sourceId, context);
    if (!evalResult.active) {
      parts.push({
        sourceId: mod.sourceId,
        label: mod.sourceLabel,
        value: mod.value,
        stacking: mod.stacking,
        applied: false,
        reason: evalResult.reason,
      });
      continue;
    }

    switch (mod.stacking) {
      case 'override':
        activeOverrides.push(mod);
        break;
      case 'highest':
        activeHighest.push(mod);
        break;
      case 'stack':
        activeStack.push(mod);
        break;
      case 'advantage':
      case 'disadvantage':
        activeAdvDis.push(mod);
        break;
    }
  }

  let effectiveBase = base;
  if (activeOverrides.length > 0) {
    const winningOverride = activeOverrides.reduce((best, cur) => (cur.value > best.value ? cur : best));
    effectiveBase = winningOverride.value;
    for (const mod of activeOverrides) {
      const isWinner = mod.id === winningOverride.id;
      parts.push({
        sourceId: mod.sourceId,
        label: mod.sourceLabel,
        value: mod.value,
        stacking: mod.stacking,
        applied: isWinner,
        reason: isWinner ? undefined : 'Superseded by higher override',
      });
    }
  }

  let highestBonus = 0;
  if (activeHighest.length > 0) {
    const winningHighest = activeHighest.reduce((best, cur) => (cur.value > best.value ? cur : best));
    highestBonus = winningHighest.value;
    for (const mod of activeHighest) {
      const isWinner = mod.id === winningHighest.id;
      parts.push({
        sourceId: mod.sourceId,
        label: mod.sourceLabel,
        value: mod.value,
        stacking: mod.stacking,
        applied: isWinner,
        reason: isWinner ? undefined : 'Superseded by higher non-stacking bonus',
      });
    }
  }

  let stackSum = 0;
  for (const mod of activeStack) {
    stackSum += mod.value;
    parts.push({
      sourceId: mod.sourceId,
      label: mod.sourceLabel,
      value: mod.value,
      stacking: mod.stacking,
      applied: true,
    });
  }

  for (const mod of activeAdvDis) {
    parts.push({
      sourceId: mod.sourceId,
      label: mod.sourceLabel,
      value: mod.value,
      stacking: mod.stacking,
      applied: true,
    });
  }

  return {
    target,
    base,
    total: effectiveBase + highestBonus + stackSum,
    parts,
    advantageState: summarizeAdvantage(parts),
  };
}
