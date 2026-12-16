import { describe, expect, it } from 'vitest';
import {
  applyGrantResolution,
  collectCharacterGrantSources,
  filterSpellsForGrant,
  getPendingGrantSources,
  isGrantSourceResolved,
  parseResolvedTokensToInput,
  pruneSpellsForAbility,
} from '@/features/build/grantResolverUtils';
import type { HomebrewPack } from '@/types';
import {
  resolveFeatCatalog,
  resolveSpeciesCatalog,
  resolveSpellCatalog,
} from '@/utils/catalogResolver';
import { createBlankCharacter } from '@/utils/characterFactory';

const emptyPacks: HomebrewPack[] = [];
const spellCatalog = resolveSpellCatalog(emptyPacks);
const featCatalog = resolveFeatCatalog(emptyPacks);
const speciesCatalog = resolveSpeciesCatalog(emptyPacks);

describe('grantResolverUtils', () => {
  it('filters spell catalog by spellList, spellLevel, and schools', () => {
    const wizardCantrips = filterSpellsForGrant(spellCatalog, {
      count: 2,
      spellLevel: 0,
      spellList: 'wizard',
    });
    expect(wizardCantrips.map((s) => s.id)).toEqual(
      expect.arrayContaining(['fire-bolt', 'mage-hand', 'prestidigitation']),
    );
    expect(wizardCantrips.every((s) => s.level === 0)).toBe(true);

    const feyTouchedPool = filterSpellsForGrant(spellCatalog, {
      count: 1,
      spellLevel: 1,
      spellList: 'any',
      schools: ['divination', 'enchantment'],
    });
    expect(feyTouchedPool.map((s) => s.id)).toEqual(
      expect.arrayContaining(['bless', 'detect-magic', 'command', 'charm-person']),
    );
    expect(feyTouchedPool.some((s) => s.id === 'shield')).toBe(false);
  });

  it('collects Magic Initiate (Wizard) and applies 2 cantrips, 1 level-1 spell, casting ability, and 1/Long Rest resource', () => {
    const base = createBlankCharacter();
    const charWithFeat = {
      ...base,
      feats: [
        {
          id: 'feat-mi-wiz',
          name: 'Magic Initiate (Wizard)',
          category: 'origin' as const,
          sourceLabel: 'PHB 2024',
          modifiers: [],
        },
      ],
    };

    const pending = getPendingGrantSources(charWithFeat, featCatalog, speciesCatalog);
    expect(pending).toHaveLength(1);
    const source = pending[0];

    const updated = applyGrantResolution(
      charWithFeat,
      source,
      {
        spellsByGrantIndex: {
          0: ['fire-bolt', 'mage-hand'],
          1: ['shield'],
        },
        spellcastingAbility: 'int',
        choicesByIndex: {},
      },
      spellCatalog,
    );

    expect(isGrantSourceResolved(updated, source)).toBe(true);
    expect(getPendingGrantSources(updated, featCatalog, speciesCatalog)).toHaveLength(0);
    expect(updated.spells.map((s) => s.id)).toEqual(['fire-bolt', 'mage-hand', 'shield']);
    expect(updated.spells.every((s) => s.alwaysPrepared === true)).toBe(true);
    expect(updated.resources).toHaveLength(1);
    expect(updated.resources[0].resetOn).toBe('long-rest');
    expect(updated.resources[0].max).toBe(1);
    expect(updated.resolvedChoices?.[source.sourceKey]).toContain('spellcastingAbility:int');
  });

  it('replaces prior picks when re-editing a resolved feat', () => {
    const base = createBlankCharacter();
    const charWithFeat = {
      ...base,
      feats: [
        {
          id: 'feat-mi-wiz',
          name: 'Magic Initiate (Wizard)',
          category: 'origin' as const,
          sourceLabel: 'PHB 2024',
          modifiers: [],
        },
      ],
    };
    const [source] = collectCharacterGrantSources(charWithFeat, featCatalog, speciesCatalog);

    const firstPass = applyGrantResolution(
      charWithFeat,
      source,
      {
        spellsByGrantIndex: { 0: ['fire-bolt', 'mage-hand'], 1: ['shield'] },
        spellcastingAbility: 'int',
        choicesByIndex: {},
      },
      spellCatalog,
    );

    const parsed = parseResolvedTokensToInput(source, firstPass.resolvedChoices?.[source.sourceKey]);
    expect(parsed.spellsByGrantIndex[0]).toEqual(['fire-bolt', 'mage-hand']);
    expect(parsed.spellsByGrantIndex[1]).toEqual(['shield']);
    expect(parsed.spellcastingAbility).toBe('int');

    const secondPass = applyGrantResolution(
      firstPass,
      source,
      {
        spellsByGrantIndex: { 0: ['mage-hand', 'prestidigitation'], 1: ['detect-magic'] },
        spellcastingAbility: 'wis',
        choicesByIndex: {},
      },
      spellCatalog,
    );

    expect(secondPass.spells.map((s) => s.id)).toEqual(['mage-hand', 'prestidigitation', 'detect-magic']);
    expect(secondPass.resources).toHaveLength(1);
    expect(secondPass.resources[0].name).toContain('Detect Magic');
    expect(secondPass.resolvedChoices?.[source.sourceKey]).toContain('spellcastingAbility:wis');
  });

  it('resolves Skill Expert (+1 ability, 1 skill proficiency, 1 skill expertise) and Resilient (+1 ability + save)', () => {
    const base = createBlankCharacter();
    const charWithFeats = {
      ...base,
      feats: [
        {
          id: 'feat-skill-exp',
          name: 'Skill Expert',
          category: 'general' as const,
          sourceLabel: 'PHB 2024',
          modifiers: [],
        },
        {
          id: 'feat-resilient',
          name: 'Resilient',
          category: 'general' as const,
          sourceLabel: 'PHB 2024',
          modifiers: [],
        },
      ],
    };

    const sources = collectCharacterGrantSources(charWithFeats, featCatalog, speciesCatalog);
    expect(sources).toHaveLength(2);

    const afterSkillExpert = applyGrantResolution(
      charWithFeats,
      sources[0],
      {
        spellsByGrantIndex: {},
        choicesByIndex: { 0: ['dex'], 1: ['stealth'], 2: ['perception'] },
      },
      spellCatalog,
    );

    expect(afterSkillExpert.proficientSkills).toContain('stealth');
    expect(afterSkillExpert.expertiseSkills).toContain('perception');
    expect(afterSkillExpert.customModifiers.some((m) => m.target === 'ability.dex' && m.value === 1)).toBe(true);

    const afterResilient = applyGrantResolution(
      afterSkillExpert,
      sources[1],
      {
        spellsByGrantIndex: {},
        choicesByIndex: { 0: ['con'] },
      },
      spellCatalog,
    );

    expect(afterResilient.savingThrowProficiencies).toContain('con');
    expect(afterResilient.customModifiers.some((m) => m.target === 'ability.con' && m.value === 1)).toBe(true);
  });

  it('collects homebrew species trait choices and spellGrants', () => {
    const pack: HomebrewPack = {
      id: 'hb-pack',
      name: 'Fey Pack',
      version: '1.0.0',
      author: 'DM',
      ruleset: '2024',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      entries: [
        {
          id: 'hb-elf',
          kind: 'species',
          name: 'Star Elf',
          speed: 30,
          size: 'Medium',
          traits: ['Starlight Magic'],
          traitDetails: [
            {
              id: 'starlight-magic',
              name: 'Starlight Magic',
              category: 'general',
              description: 'Choose 1 Wizard cantrip.',
              modifiers: [],
              spellGrants: [{ count: 1, spellLevel: 0, spellList: 'wizard', abilityRule: 'choice' }],
            },
          ],
          modifiers: [],
        },
      ],
    };

    const hbSpeciesCatalog = resolveSpeciesCatalog([pack]);
    const char = { ...createBlankCharacter(), species: 'Star Elf' };
    const sources = collectCharacterGrantSources(char, featCatalog, hbSpeciesCatalog);
    expect(sources).toHaveLength(1);
    expect(sources[0].kind).toBe('species-trait');
    expect(sources[0].label).toBe('Star Elf: Starlight Magic');
  });

  it('collects SRD species trait choices (Human Skillful, Elf Keen Senses + Elven Lineage) and General half-feat ability choices', () => {
    const human = { ...createBlankCharacter(), species: 'Human' };
    const humanSources = collectCharacterGrantSources(human, featCatalog, speciesCatalog);
    expect(humanSources.map((s) => s.sourceKey)).toContain('species:human:skillful');

    const elf = { ...createBlankCharacter(), species: 'Elf' };
    const elfSources = collectCharacterGrantSources(elf, featCatalog, speciesCatalog);
    expect(elfSources.map((s) => s.sourceKey)).toEqual(
      expect.arrayContaining(['species:elf:elven-lineage', 'species:elf:keen-senses']),
    );

    const withHalfFeat = {
      ...createBlankCharacter(),
      feats: [
        {
          id: 'feat-war-caster',
          name: 'War Caster',
          category: 'general' as const,
          sourceLabel: 'PHB 2024',
          modifiers: [],
        },
        {
          id: 'feat-boon-fate',
          name: 'Boon of Fate',
          category: 'epic-boon' as const,
          sourceLabel: 'PHB 2024',
          modifiers: [],
        },
      ],
    };
    const featSources = collectCharacterGrantSources(withHalfFeat, featCatalog, speciesCatalog);
    expect(featSources).toHaveLength(2);
    expect(featSources[0].choices[0].options).toEqual(['int', 'wis', 'cha']);
    expect(featSources[1].choices[0].options).toEqual(['str', 'dex', 'con', 'int', 'wis', 'cha']);
  });

  it('resolves save-advantage choices into save.<ability> advantage modifiers with notes', () => {
    const pack: HomebrewPack = {
      id: 'hb-fort-pack',
      name: 'Fortification Pack',
      version: '1.0.0',
      author: 'DM',
      ruleset: '2024',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      entries: [
        {
          id: 'hb-wechselkind',
          kind: 'species',
          name: 'Wechselkind',
          speed: 30,
          size: 'Small',
          traits: ['Magical Fortification'],
          traitDetails: [
            {
              id: 'mag-fort',
              name: 'Magical Fortification',
              category: 'combat',
              description: 'Choose INT, WIS, or CHA for save advantage against spells.',
              modifiers: [],
              choices: [
                {
                  kind: 'save-advantage',
                  count: 1,
                  options: ['int', 'wis', 'cha'],
                  notes: 'against spells and other magical effects',
                },
              ],
            },
          ],
          modifiers: [],
        },
      ],
    };

    const hbSpecies = resolveSpeciesCatalog([pack]);
    const char = { ...createBlankCharacter(), species: 'Wechselkind' };
    const [source] = collectCharacterGrantSources(char, featCatalog, hbSpecies);
    expect(isGrantSourceResolved(char, source)).toBe(false);

    const updated = applyGrantResolution(
      char,
      source,
      { spellsByGrantIndex: {}, choicesByIndex: { 0: ['wis'] } },
      spellCatalog,
    );
    expect(isGrantSourceResolved(updated, source)).toBe(true);
    expect(parseResolvedTokensToInput(source, updated.resolvedChoices?.[source.sourceKey]).choicesByIndex[0]).toEqual([
      'wis',
    ]);
    expect(updated.customModifiers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          target: 'save.wis',
          stacking: 'advantage',
          value: 0,
          notes: 'against spells and other magical effects',
        }),
      ]),
    );
  });

  it('filters spells by abilitySpellListMap for chosenAbility and prunes invalid picks on ability switch', () => {
    const grant = {
      count: 1,
      spellLevel: 1,
      abilityRule: 'choice' as const,
      abilitySpellListMap: {
        int: ['Wizard'],
        wis: ['Cleric', 'Druid'],
        cha: ['Bard', 'Sorcerer', 'Warlock'],
      },
    };

    const intSpells = filterSpellsForGrant(spellCatalog, grant, 'int');
    expect(intSpells.every((s) => s.level === 1 && s.classes?.some((c) => c.toLowerCase() === 'wizard'))).toBe(true);
    expect(intSpells.some((s) => s.id === 'shield')).toBe(true);
    expect(intSpells.some((s) => s.id === 'bless')).toBe(false);

    const wisSpells = filterSpellsForGrant(spellCatalog, grant, 'wis');
    expect(
      wisSpells.every(
        (s) =>
          s.level === 1 &&
          s.classes?.some((c) => ['cleric', 'druid'].includes(c.toLowerCase())),
      ),
    ).toBe(true);
    expect(wisSpells.some((s) => s.id === 'bless')).toBe(true);
    expect(wisSpells.some((s) => s.id === 'shield')).toBe(false);

    const source = {
      sourceKey: 'species:wechselkind:magical-savvy',
      label: 'Wechselkind: Magical Savvy',
      kind: 'species-trait' as const,
      spellGrants: [grant],
      choices: [],
    };
    const prunedOnWis = pruneSpellsForAbility(source, { 0: ['shield'] }, spellCatalog, 'wis');
    expect(prunedOnWis[0]).toBeUndefined();
    const keptOnInt = pruneSpellsForAbility(source, { 0: ['shield'] }, spellCatalog, 'int');
    expect(keptOnInt[0]).toEqual(['shield']);
  });
});
