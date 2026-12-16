import { describe, expect, it } from 'vitest';
import {
  formatChoiceGrantPreview,
  formatGrantChoicePreview,
  formatSpellGrantPreview,
} from '@/features/homebrew/forms/grantChoicePreviewUtils';

describe('grantChoicePreviewUtils', () => {
  it('formats fixed and pool spell grants clearly', () => {
    expect(
      formatSpellGrantPreview({
        spellName: 'Misty Step',
        castFrequency: '1/Long Rest',
        abilityRule: 'choice',
        alwaysPrepared: true,
      }),
    ).toBe('Grant Misty Step (1/Long Rest, INT/WIS/CHA choice, Always Prepared)');

    expect(
      formatSpellGrantPreview({
        count: 2,
        spellLevel: 0,
        spellList: 'Wizard',
      }),
    ).toBe('Pick 2 cantrips from Wizard');
  });

  it('formats player choices with options and proficiency level', () => {
    expect(
      formatChoiceGrantPreview({
        kind: 'skill',
        count: 2,
        options: ['arcana', 'history'],
        proficiencyLevel: 'expertise',
      }),
    ).toBe('Choose 2 Skills (Expertise) from [arcana, history]');

    expect(
      formatChoiceGrantPreview({
        kind: 'ability',
        count: 1,
      }),
    ).toBe('Choose 1 Ability Score');
  });

  it('combines spell grants and choices into a unified preview list', () => {
    const lines = formatGrantChoicePreview(
      [{ count: 1, spellLevel: 1, spellList: 'Cleric' }],
      [{ kind: 'language', count: 1 }],
    );
    expect(lines).toEqual(['Pick 1 level 1 spell from Cleric', 'Choose 1 Language']);
  });
});
