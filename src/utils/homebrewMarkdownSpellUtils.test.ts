import { describe, expect, it } from 'vitest';
import { parseSingleTraitMarkdown } from '@/utils/homebrewMarkdownParser';
import {
  detectAbilitySpellListMap,
  detectSpellcastingAbilityRule,
  extractSpellGrantsFromProse,
} from '@/utils/homebrewMarkdownSpellUtils';

describe('homebrewMarkdownSpellUtils', () => {
  it('detects abilitySpellListMap and choice abilityRule from prose', () => {
    const prose =
      'Your spellcasting ability for it is Intelligence for Wizard spells, Wisdom for Cleric and Druid spells, and Charisma for Bard, Sorcerer, and Warlock spells.';

    expect(detectAbilitySpellListMap(prose)).toEqual({
      int: ['Wizard'],
      wis: ['Cleric', 'Druid'],
      cha: ['Bard', 'Sorcerer', 'Warlock'],
    });
    expect(detectSpellcastingAbilityRule(prose)).toBe('choice');
  });

  it('merges conditional follow-up castFrequency and alwaysPrepared onto the matching leveled spell grant without duplicating', () => {
    const prose =
      'You learn one level 1 spell of your choice. Your spellcasting ability for it is Intelligence for Wizard spells, Wisdom for Cleric and Druid spells, and Charisma for Bard, Sorcerer, and Warlock spells. If you select a level 1 spell, you always have it prepared, and you can cast it once per Long Rest without expending a spell slot.';

    const result = extractSpellGrantsFromProse(prose, prose);
    expect(result.spellGrants).toHaveLength(1);
    expect(result.spellGrants[0]).toEqual({
      count: 1,
      spellLevel: 1,
      castFrequency: '1/Long Rest',
      alwaysPrepared: true,
      abilityRule: 'choice',
      abilitySpellListMap: {
        int: ['Wizard'],
        wis: ['Cleric', 'Druid'],
        cha: ['Bard', 'Sorcerer', 'Warlock'],
      },
    });
    expect(result.summaries).toContain('Grants 1 Level 1 Spell');
    expect(result.summaries).toContain('Innate Spellcasting (1/Long Rest)');
  });

  it('parses Magical Savvy + Magical Savant with trailing Type metadata and no empty spell choice', () => {
    const md = `
## Magical Savvy
You have a natural affinity for magic.

***Magical Savant (Rank 2+).*** You learn one level 1 spell of your choice. Your spellcasting ability for it is Intelligence for Wizard spells, Wisdom for Cleric and Druid spells, and Charisma for Bard, Sorcerer, and Warlock spells. If you select a level 1 spell, you always have it prepared, and you can cast it once per Long Rest without expending a spell slot. If you have levels in the associated class, you can also cast the spell using any spell slots you have of the appropriate level.

*Type: Heritage Trait/Roleplaying*
`;
    const parsed = parseSingleTraitMarkdown(md);

    expect(parsed.name).toBe('Magical Savvy');
    expect(parsed.traitTypeLabel).toBe('Heritage Trait/Roleplaying');
    expect(parsed.category).toBe('roleplaying');
    expect(parsed.subTraits).toHaveLength(1);

    const savant = parsed.subTraits![0];
    expect(savant.name).toBe('Magical Savant (Rank 2+)');
    expect(savant.description).not.toContain('Heritage Trait/Roleplaying');
    expect(parsed.choices).toBeUndefined();
    expect(parsed.spellGrants).toHaveLength(1);
    expect(parsed.spellGrants![0]).toEqual({
      count: 1,
      spellLevel: 1,
      castFrequency: '1/Long Rest',
      alwaysPrepared: true,
      abilityRule: 'choice',
      abilitySpellListMap: {
        int: ['Wizard'],
        wis: ['Cleric', 'Druid'],
        cha: ['Bard', 'Sorcerer', 'Warlock'],
      },
    });
    expect(parsed.mechanicsSummary).toContain('Grants 1 Level 1 Spell');
    expect(parsed.mechanicsSummary).toContain('Innate Spellcasting (1/Long Rest)');
  });

  it('propagates parent abilityRule and abilitySpellListMap to repeat-gated Magical Savant sub-trait', () => {
    const md = `
## Magical Savvy
You learn one cantrip of your choice from any class's spell list. Your spellcasting ability for it is Intelligence for Wizard spells, Wisdom for Cleric and Druid spells, and Charisma for Bard, Sorcerer, and Warlock spells.

***Magical Savant.*** If you take this trait twice, you learn one level 1 spell of your choice. If you select a level 1 spell, you always have it prepared, and you can cast it once per Long Rest without expending a spell slot.

*Type: Heritage Trait/Roleplaying*
`;
    const parsed = parseSingleTraitMarkdown(md);
    const expectedMap = {
      int: ['Wizard'],
      wis: ['Cleric', 'Druid'],
      cha: ['Bard', 'Sorcerer', 'Warlock'],
    };

    expect(parsed.repeatable).toBe(true);
    expect(parsed.spellGrants).toHaveLength(1);
    expect(parsed.spellGrants![0]).toMatchObject({
      spellLevel: 0,
      spellList: 'any',
      abilityRule: 'choice',
      abilitySpellListMap: expectedMap,
    });

    expect(parsed.subTraits).toHaveLength(1);
    const savant = parsed.subTraits![0];
    expect(savant.name).toBe('Magical Savant');
    expect(savant.unlockAtRank).toBe(2);
    expect(savant.spellGrants).toHaveLength(1);
    expect(savant.spellGrants![0]).toMatchObject({
      spellLevel: 1,
      castFrequency: '1/Long Rest',
      alwaysPrepared: true,
      abilityRule: 'choice',
      abilitySpellListMap: expectedMap,
    });
  });
});
