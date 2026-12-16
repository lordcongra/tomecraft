import { describe, expect, it } from 'vitest';
import { parseModifierRules } from '@/utils/modifierParser';

describe('parseModifierRules', () => {
  it('parses bonuses with conditions, overrides, advantage, and damage traits', () => {
    const input = [
      '+2 AC while raging',
      'override speed 40',
      'resistance fire',
      'advantage save:wis',
    ].join('\n');

    const result = parseModifierRules(input, { sourceId: 'barb', sourceLabel: 'Rage' });

    expect(result.unrecognized).toEqual([]);
    expect(result.modifiers).toHaveLength(3);
    expect(result.modifiers[0]).toMatchObject({
      target: 'ac',
      value: 2,
      stacking: 'stack',
      condition: { kind: 'condition-active', value: 'raging' },
    });
    expect(result.modifiers[1]).toMatchObject({
      target: 'speed.walk',
      value: 40,
      stacking: 'override',
    });
    expect(result.modifiers[2]).toMatchObject({
      target: 'save.wis',
      value: 0,
      stacking: 'advantage',
    });
    expect(result.damageTraits).toEqual([{ kind: 'resistance', damageType: 'fire' }]);
    expect(result.summary).toEqual([
      '+2 to AC while raging',
      'Override Walk Speed to 40',
      'Resistance to fire damage',
      'Advantage on WIS Save',
    ]);
  });

  it('supports highest stacking, level gates, and reports unrecognized clauses', () => {
    const result = parseModifierRules('highest +3 initiative at level 5; gibberish rule');
    expect(result.modifiers).toHaveLength(1);
    expect(result.modifiers[0]).toMatchObject({
      target: 'initiative',
      value: 3,
      stacking: 'highest',
      condition: { kind: 'min-level', value: 5 },
    });
    expect(result.unrecognized).toEqual(['gibberish rule']);
  });
});
