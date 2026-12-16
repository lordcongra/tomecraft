import { describe, expect, it } from 'vitest';
import {
  detectMechanicsFromProse,
  parseHomebrewMarkdown,
} from '@/utils/homebrewMarkdownParser';

const WECHSELKIND_MARKDOWN = `
## Wechselkind
*A changeling-touched fey heritage.*

- **Creature Type:** Fey
- **Size:** Medium or Small
- **Speed:** 35 feet
- **Age:** Changelings mature at the same rate as humans.
- **Darkvision:** 60 feet

### Combat Traits
- **Fey Resilience.** You have resistance to psychic damage and advantage on saving throws against being charmed.
- **Swift Reflexes.** You gain a +2 bonus to initiative.

### Exploration Traits
- **Keen Eyes.** You have proficiency in Perception and expertise in Stealth.

### Roleplaying Traits
- **Unsettling Glamour.** You learn one cantrip of your choice from the illusion school and can cast it once per Long Rest without expending a spell slot.
`;

const MAGICAL_SAVVY_MARKDOWN = `
## Magical Savvy
*Type: Heritage Trait/Roleplaying*

You have a +1 bonus to spell save DC and advantage on Arcana checks. You also have resistance to fire and cold damage, and immune to poison damage.
`;

describe('homebrewMarkdownParser', () => {
  it('parses a full Species/Heritage Markdown block with grouped traits and metadata', () => {
    const parsed = parseHomebrewMarkdown(WECHSELKIND_MARKDOWN);

    expect(parsed.detectedKind).toBe('species');
    expect(parsed.name).toBe('Wechselkind');
    expect(parsed.creatureType).toBe('Fey');
    expect(parsed.size).toBe('Small or Medium');
    expect(parsed.speed).toBe(35);
    expect(parsed.darkvision).toBe(60);
    expect(parsed.age).toContain('humans');

    expect(parsed.traits).toHaveLength(4);
    expect(parsed.traits[0]).toMatchObject({
      name: 'Fey Resilience',
      category: 'combat',
    });
    expect(parsed.traits[0].suggestedShorthand).toContain('resistance psychic');
    expect(parsed.traits[0].suggestedShorthand).toContain('advantage all saves');

    expect(parsed.traits[1]).toMatchObject({
      name: 'Swift Reflexes',
      category: 'combat',
    });
    expect(parsed.traits[1].suggestedShorthand).toContain('+2 initiative');

    expect(parsed.traits[2]).toMatchObject({
      name: 'Keen Eyes',
      category: 'exploration',
    });
    expect(parsed.traits[2].suggestedShorthand).toContain('proficiency perception');
    expect(parsed.traits[2].suggestedShorthand).toContain('expertise stealth');

    expect(parsed.traits[3]).toMatchObject({
      name: 'Unsettling Glamour',
      category: 'roleplaying',
    });
    expect(parsed.traits[3].mechanicsSummary).toContain('Grants 1 Cantrip');
    expect(parsed.traits[3].mechanicsSummary).toContain('Innate Spellcasting (1/Long Rest)');
  });

  it('parses a standalone Trait/Feat Markdown block', () => {
    const parsed = parseHomebrewMarkdown(MAGICAL_SAVVY_MARKDOWN);

    expect(parsed.detectedKind).toBe('feat');
    expect(parsed.name).toBe('Magical Savvy');
    expect(parsed.traitCategoryLabel).toBe('Heritage Trait/Roleplaying');
    expect(parsed.featCategory).toBe('general');

    expect(parsed.suggestedShorthand).toContain('+1 spellSaveDc');
    expect(parsed.suggestedShorthand).toContain('advantage skill.arcana');
    expect(parsed.suggestedShorthand).toContain('resistance fire');
    expect(parsed.suggestedShorthand).toContain('resistance cold');
    expect(parsed.suggestedShorthand).toContain('immunity poison');
    expect(parsed.modifiers.length).toBeGreaterThanOrEqual(2);
  });

  it('detects darkvision range from prose when not listed as a header stat', () => {
    const detected = detectMechanicsFromProse(
      'You have darkvision out to a range of 120 feet and +1 bonus to AC.',
    );

    expect(detected.detectedDarkvision).toBe(120);
    expect(detected.mechanicsSummary).toContain('Darkvision 120 ft.');
    expect(detected.suggestedShorthand).toContain('+1 ac');
  });

  it('parses blockquoted Traditional Wechselkind Traits, multi-paragraph traits, sub-traits, and merges stubs', () => {
    const md = `
## Wechselkind
*A fey-touched heritage.*

- **Creature Type:** Fey
- **Size:** Small or Medium
- **Speed:** 30 feet
- **Darkvision:** 60 feet

> ##### Traditional Wechselkind Traits
> ***Combat Traits:.***
> - Creature Cover
> - Magical Fortification
>
> ***Exploration Traits:.***
> - Intuitive Acrobat
> - Magical Savant (*Disguise Self*)
>
> ***Roleplaying Traits:.***
> - Helping Hand

## Creature Cover
*Type: Heritage Trait/Combat*

You can use larger allies for concealment.

***Blend Behind.*** You can take the Hide action when obscured by an ally.

## Magical Fortification
*Type: Heritage Trait/Combat*

Your fey ward bolsters your defenses.

You have resistance to psychic damage.

***Arcane Ward.*** As a Bonus Action, you gain a +1 bonus to AC until the start of your next turn.

## Intuitive Acrobat
*Type: Heritage Trait/Exploration*

You have proficiency in Acrobatics.

***Nimble Drop.*** Use your Reaction to reduce falling damage.

## Helping Hand
*Type: Heritage Trait/Roleplaying*

You can cast *Mending* as a cantrip.
`;

    const parsed = parseHomebrewMarkdown(md);
    expect(parsed.detectedKind).toBe('species');
    expect(parsed.name).toBe('Wechselkind');
    expect(parsed.traits).toHaveLength(5);

    const names = parsed.traits.map((t) => t.name);
    expect(names).toEqual([
      'Creature Cover',
      'Magical Fortification',
      'Intuitive Acrobat',
      'Magical Savant',
      'Helping Hand',
    ]);

    const creatureCover = parsed.traits[0];
    expect(creatureCover.category).toBe('combat');
    expect(creatureCover.traitTypeLabel).toBe('Heritage Trait/Combat');
    expect(creatureCover.subTraits).toHaveLength(1);
    expect(creatureCover.subTraits?.[0].name).toBe('Blend Behind');
    expect(creatureCover.subTraits?.[0].actionEconomy).toBe('action');

    const fortification = parsed.traits[1];
    expect(fortification.category).toBe('combat');
    expect(fortification.description).toContain('Your fey ward bolsters your defenses.');
    expect(fortification.description).toContain('You have resistance to psychic damage.');
    expect(fortification.suggestedShorthand).toContain('resistance psychic');
    expect(fortification.subTraits).toHaveLength(1);
    expect(fortification.subTraits?.[0].name).toBe('Arcane Ward');
    expect(fortification.subTraits?.[0].actionEconomy).toBe('bonus-action');
    expect(fortification.subTraits?.[0].modifiers.some((m) => m.target === 'ac' && m.value === 1)).toBe(true);

    const acrobat = parsed.traits[2];
    expect(acrobat.category).toBe('exploration');
    expect(acrobat.suggestedShorthand).toContain('proficiency acrobatics');
    expect(acrobat.subTraits?.[0].name).toBe('Nimble Drop');
    expect(acrobat.subTraits?.[0].actionEconomy).toBe('reaction');

    const savant = parsed.traits[3];
    expect(savant.category).toBe('exploration');
    expect(savant.grantedSpells).toEqual(['Disguise Self']);

    const helpingHand = parsed.traits[4];
    expect(helpingHand.category).toBe('roleplaying');
    expect(helpingHand.grantedSpells).toEqual(['Mending']);
  });
});
