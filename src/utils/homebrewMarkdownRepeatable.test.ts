import { describe, expect, it } from 'vitest';
import { parseHomebrewMarkdown } from '@/utils/homebrewMarkdownParser';

describe('homebrewMarkdownParser repeatable traits', () => {
  it('keeps repeat-gated sub-trait mechanics (unlockAtRank: 2) separate from Rank 1 grants', () => {
    const md = `
## Wechselkind
- **Creature Type:** Fey
- **Size:** Small or Medium
- **Speed:** 30 feet

### Combat Traits
#### Creature Cover
You can move through the space of any creature that is at least one size larger than you.

***Subtle Cover.*** If you take this trait twice, as a Bonus Action you gain a +1 bonus to AC until the start of your next turn.

### Exploration Traits
#### Intuitive Acrobat
You have proficiency in Acrobatics.

***Stunt Expert.*** If you take this trait multiple times, you gain expertise in Acrobatics and your speed increases by 10 feet.

### Roleplaying Traits
#### Magical Savvy
You learn one cantrip of your choice from the Wizard spell list.

***Magical Savant.*** If you take this trait twice, you can cast *Disguise Self* once per Long Rest and gain proficiency in one skill of your choice.
`;
    const parsed = parseHomebrewMarkdown(md);
    expect(parsed.traits).toHaveLength(3);

    const cover = parsed.traits[0];
    expect(cover.repeatable).toBe(true);
    expect(cover.suggestedShorthand).not.toContain('+1 ac');
    expect(cover.subTraits?.[0]).toMatchObject({
      name: 'Subtle Cover',
      unlockAtRank: 2,
      actionEconomy: 'bonus-action',
    });
    expect(cover.subTraits?.[0].modifiers.some((m) => m.target === 'ac' && m.value === 1)).toBe(true);

    const acrobat = parsed.traits[1];
    expect(acrobat.repeatable).toBe(true);
    expect(acrobat.suggestedShorthand).toContain('proficiency acrobatics');
    expect(acrobat.suggestedShorthand).not.toContain('expertise acrobatics');
    expect(acrobat.speeds).toBeUndefined();
    expect(acrobat.subTraits?.[0]).toMatchObject({
      name: 'Stunt Expert',
      unlockAtRank: 2,
      speeds: { walkDelta: 10 },
    });

    const savvy = parsed.traits[2];
    expect(savvy.repeatable).toBe(true);
    expect(savvy.grantedSpells ?? []).not.toContain('Disguise Self');
    expect(savvy.choices?.some((c) => c.kind === 'skill') ?? false).toBe(false);
    expect(savvy.spellGrants).toHaveLength(1);
    expect(savvy.subTraits?.[0]).toMatchObject({
      name: 'Magical Savant',
      unlockAtRank: 2,
    });
    expect(savvy.subTraits?.[0].grantedSpells).toContain('Disguise Self');
    expect(savvy.subTraits?.[0].choices).toEqual(
      expect.arrayContaining([expect.objectContaining({ kind: 'skill', count: 1 })]),
    );
  });
});
