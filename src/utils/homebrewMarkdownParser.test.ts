import { describe, expect, it } from 'vitest';
import {
  detectMechanicsFromProse,
  parseHomebrewMarkdown,
  parseSingleTraitMarkdown,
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

  it('detects Wechselkind-style traits: Artificial Form, Magical Fortification, Helping Hand (repeatable), and Magical Savvy', () => {
    const md = `
## Wechselkind
- **Creature Type:** Fey
- **Size:** Small
- **Speed:** 30 feet

## Artificial Form
*Type: Heritage Trait/Combat*

You are a Construct rather than a Humanoid. Reduce your Speed by 5 feet. You gain blindsight out to 10 feet and tremorsense out to 30 feet.

## Magical Fortification
*Type: Heritage Trait/Combat*

You have advantage on saving throws against spells and other magical effects. You can use this trait a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest.

## Helping Hand
*Type: Heritage Trait/Roleplaying*

You know the *Mending* cantrip. If you take this trait twice, you also gain proficiency with artisan's tools of your choice.

## Magical Savvy
*Type: Heritage Trait/Roleplaying*

You learn one cantrip of your choice from the Wizard spell list and one level 1 Divination spell. Intelligence, Wisdom, or Charisma is your spellcasting ability for these spells.
`;
    const parsed = parseHomebrewMarkdown(md);
    expect(parsed.traits).toHaveLength(4);

    const artificial = parsed.traits[0];
    expect(artificial.creatureTypeOverride).toBe('Construct');
    expect(artificial.speeds?.walkDelta).toBe(-5);
    expect(artificial.suggestedShorthand).toContain('-5 speed.walk');
    expect(artificial.senses).toEqual({ blindsight: 10, tremorsense: 30 });

    const fortification = parsed.traits[1];
    expect(fortification.suggestedShorthand).toContain('advantage all saves');
    expect(fortification.mechanicsSummary).toContain(
      'Advantage on saving throws against spells and other magical effects',
    );
    expect(fortification.resource).toEqual({ usesFormula: 'pb', recharge: 'long' });

    const helping = parsed.traits[2];
    expect(helping.grantedSpells).toContain('Mending');
    expect(helping.spellGrants?.[0]).toMatchObject({ spellName: 'Mending', spellLevel: 0 });
    expect(helping.repeatable).toBe(true);
    expect(helping.choices).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'tool', count: 1 }),
      ]),
    );

    const savvy = parsed.traits[3];
    expect(savvy.spellGrants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ spellLevel: 0, spellList: 'Wizard', abilityRule: 'choice' }),
        expect.objectContaining({ spellLevel: 1, schools: ['divination'], abilityRule: 'choice' }),
      ]),
    );
  });

  it('detects 2024 level 1/3/5 spell progression, subclass/school pools, PB resources, and player choices', () => {
    const detected = detectMechanicsFromProse(
      [
        'You know the *Thaumaturgy* cantrip.',
        'Starting at 3rd level, you always have *Command* prepared, and you can cast it once per Long Rest without a spell slot.',
        'Starting at 5th level, you always have *Zone of Truth* prepared.',
        'You also learn one cantrip from the Illusion or Enchantment school from the Trickery Domain expanded spell list, using your class\'s spellcasting ability.',
        'Choose an ability score: Strength, Dexterity, or Constitution. You gain proficiency in two skills of your choice and choose a damage type.',
        'You can use this feature a number of times equal to twice your Proficiency Bonus, regaining expended uses when you finish a Short or Long Rest.',
      ].join(' '),
    );

    expect(detected.grantedSpells).toEqual(['Thaumaturgy', 'Command', 'Zone of Truth']);
    expect(detected.spellGrants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ spellName: 'Thaumaturgy', spellLevel: 0, abilityRule: 'class-tied' }),
        expect.objectContaining({
          spellName: 'Command',
          unlockLevel: 3,
          alwaysPrepared: true,
          castFrequency: '1/Long Rest',
        }),
        expect.objectContaining({
          spellName: 'Zone of Truth',
          unlockLevel: 5,
          alwaysPrepared: true,
        }),
        expect.objectContaining({
          spellLevel: 0,
          schools: ['illusion', 'enchantment'],
          spellList: 'Trickery Domain',
        }),
      ]),
    );
    expect(detected.choices).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'ability', count: 1, options: ['str', 'dex', 'con'] }),
        expect.objectContaining({ kind: 'skill', count: 2, proficiencyLevel: 'proficiency' }),
        expect.objectContaining({ kind: 'damage-type', count: 1 }),
      ]),
    );
    expect(detected.resource).toEqual({ usesFormula: '2x-pb', recharge: 'short' });
  });

  it('parses a single raw trait without a heading via parseSingleTraitMarkdown', () => {
    const rawTrait = `
*Type: Heritage Trait/Combat*

Your fey ward bolsters your defenses and grants darkvision out to 60 feet.

***Arcane Ward.*** As a Bonus Action, you gain a +1 bonus to AC until the start of your next turn. You can use this trait a number of times equal to your Proficiency Bonus per Long Rest.
`;
    const block = parseSingleTraitMarkdown(rawTrait, 'Creature Cover');
    expect(block.name).toBe('Creature Cover');
    expect(block.category).toBe('combat');
    expect(block.traitTypeLabel).toBe('Heritage Trait/Combat');
    expect(block.senses).toEqual({ darkvision: 60 });
    expect(block.subTraits).toHaveLength(1);
    expect(block.subTraits?.[0]).toMatchObject({
      name: 'Arcane Ward',
      actionEconomy: 'bonus-action',
    });
    expect(block.resource).toEqual({ usesFormula: 'pb', recharge: 'long' });
    expect(block.mechanicsSummary).toContain('Darkvision 60 ft.');
  });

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
    expect(savvy.choices?.some((c) => c.kind === 'skill')).toBe(false);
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
