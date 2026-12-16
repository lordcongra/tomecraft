import { describe, expect, it } from 'vitest';
import type { Modifier } from '@/types';
import { evaluateCondition, resolveStatStacking, type EvaluationContext } from '@/utils/stackingEngine';

const baseContext: EvaluationContext = {
  totalLevel: 5,
  activeConditions: ['Raging'],
  concentratingOn: 'Bless',
  isArmored: false,
  hasShieldEquipped: true,
  equippedItemIds: new Set(['item-cloak']),
  attunedItemIds: new Set(['item-cloak']),
};

describe('evaluateCondition', () => {
  it('evaluates equipped, attuned, unarmored, condition-active, concentrating, and min-level', () => {
    expect(evaluateCondition({ kind: 'equipped' }, 'item-cloak', baseContext).active).toBe(true);
    expect(evaluateCondition({ kind: 'equipped' }, 'item-other', baseContext).active).toBe(false);
    expect(evaluateCondition({ kind: 'attuned' }, 'item-cloak', baseContext).active).toBe(true);
    expect(evaluateCondition({ kind: 'unarmored' }, 'feat-1', baseContext).active).toBe(true);
    expect(evaluateCondition({ kind: 'armored' }, 'feat-1', baseContext).active).toBe(false);
    expect(evaluateCondition({ kind: 'condition-active', value: 'raging' }, 'feat-1', baseContext).active).toBe(true);
    expect(evaluateCondition({ kind: 'concentrating', value: 'bless' }, 'spell-1', baseContext).active).toBe(true);
    expect(evaluateCondition({ kind: 'min-level', value: 5 }, 'feat-1', baseContext).active).toBe(true);
    expect(evaluateCondition({ kind: 'min-level', value: 6 }, 'feat-1', baseContext).active).toBe(false);
  });
});

describe('resolveStatStacking', () => {
  it('applies stack, highest, and override rules with provenance', () => {
    const modifiers: Modifier[] = [
      { id: 'm1', sourceId: 's1', sourceLabel: 'Ring of Protection', target: 'ac', value: 1, stacking: 'stack' },
      { id: 'm2', sourceId: 's2', sourceLabel: 'Shield of Faith', target: 'ac', value: 2, stacking: 'stack' },
      { id: 'm3', sourceId: 's3', sourceLabel: 'Mage Armor', target: 'ac', value: 13, stacking: 'override' },
      { id: 'm4', sourceId: 's4', sourceLabel: 'Barkskin', target: 'ac', value: 16, stacking: 'override' },
      { id: 'm5', sourceId: 's5', sourceLabel: 'Cover Half', target: 'ac', value: 2, stacking: 'highest' },
      { id: 'm6', sourceId: 's6', sourceLabel: 'Cover 3/4', target: 'ac', value: 5, stacking: 'highest' },
    ];

    const resolved = resolveStatStacking('ac', 10, modifiers, baseContext);
    // Winning override (16) + winning highest (5) + stack (1 + 2) = 24
    expect(resolved.total).toBe(24);
    expect(resolved.parts.find((p) => p.label === 'Mage Armor')?.applied).toBe(false);
    expect(resolved.parts.find((p) => p.label === 'Barkskin')?.applied).toBe(true);
    expect(resolved.parts.find((p) => p.label === 'Cover Half')?.applied).toBe(false);
    expect(resolved.parts.find((p) => p.label === 'Cover 3/4')?.applied).toBe(true);
  });

  it('cancels out advantage and disadvantage when both are active', () => {
    const modifiers: Modifier[] = [
      { id: 'a1', sourceId: 's1', sourceLabel: 'Foresight', target: 'save.wis', value: 0, stacking: 'advantage' },
      { id: 'd1', sourceId: 's2', sourceLabel: 'Hex', target: 'save.wis', value: 0, stacking: 'disadvantage' },
    ];

    const both = resolveStatStacking('save.wis', 2, modifiers, baseContext);
    expect(both.advantageState).toBe('normal');

    const advOnly = resolveStatStacking('save.wis', 2, [modifiers[0]], baseContext);
    expect(advOnly.advantageState).toBe('advantage');
  });
});
