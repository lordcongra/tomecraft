import { describe, expect, it } from 'vitest';
import {
  addClassToCharacter,
  applyBackgroundToCharacter,
  applySpeciesToCharacter,
  applySubclassToCharacter,
  createFeatEntry,
  removeClassFromCharacter,
  setSpeciesTraitRank,
} from '@/features/build/buildUtils';
import { collectCharacterGrantSources } from '@/features/build/grantResolverUtils';
import type { HomebrewPack } from '@/types';
import {
  resolveBackgroundCatalog,
  resolveClassCatalog,
  resolveFeatCatalog,
  resolveSpeciesCatalog,
  resolveSubclassCatalog,
} from '@/utils/catalogResolver';
import { createBlankCharacter } from '@/utils/characterFactory';
import { resolveCharacterStats } from '@/utils/statResolver';

const SAMPLE_PACK: HomebrewPack = {
  id: 'hb-test',
  name: 'Test Pack',
  author: 'Tester',
  version: '1.0.0',
  ruleset: '2024',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  entries: [
    {
      id: 'hb-species',
      kind: 'species',
      name: 'Skyfolk',
      creatureType: 'Elemental',
      speed: 40,
      size: 'Medium',
      traits: ['Windborne', 'Gale Reflexes'],
      traitDetails: [
        {
          id: 'trait-gale-reflexes',
          name: 'Gale Reflexes',
          category: 'combat',
          description: '+2 bonus to initiative.',
          modifiers: [
            {
              id: 'gale-init',
              sourceId: 'trait-gale-reflexes',
              sourceLabel: 'Gale Reflexes',
              target: 'initiative',
              value: 2,
              stacking: 'stack',
            },
          ],
        },
      ],
      modifiers: [],
    },
    {
      id: 'hb-class',
      kind: 'class',
      name: 'Tactician',
      hitDie: 8,
      primaryAbilities: ['int', 'cha'],
      savingThrows: ['int', 'wis'],
      resourceTemplates: [
        { id: 'tactics-dice', name: 'Tactics Dice', max: 3, resetOn: 'short-rest', sourceLabel: 'Tactician' },
      ],
    },
  ],
};

describe('buildUtils', () => {
  it('applies species speed delta and replaces previous species modifiers', () => {
    const base = createBlankCharacter();
    const speciesCatalog = resolveSpeciesCatalog([SAMPLE_PACK]);
    const skyfolk = speciesCatalog.find((s) => s.id === 'hb-species');
    const human = speciesCatalog.find((s) => s.id === 'human');
    expect(skyfolk).toBeDefined();
    expect(human).toBeDefined();

    const baseInit = resolveCharacterStats(base).initiative;
    const withSkyfolk = applySpeciesToCharacter(base, skyfolk!);
    expect(withSkyfolk.species).toBe('Skyfolk');
    expect(resolveCharacterStats(withSkyfolk).speed.walk).toBe(40);
    expect(resolveCharacterStats(withSkyfolk).initiative).toBe(baseInit + 2);

    const withHuman = applySpeciesToCharacter(withSkyfolk, human!);
    expect(withHuman.species).toBe('Human');
    expect(resolveCharacterStats(withHuman).speed.walk).toBe(30);
    expect(resolveCharacterStats(withHuman).initiative).toBe(baseInit);
  });

  it('applies background ASI routing and origin feat without duplicating on switch', () => {
    const base = createBlankCharacter();
    const bgCatalog = resolveBackgroundCatalog([]);
    const featCatalog = resolveFeatCatalog([]);
    const acolyte = bgCatalog.find((b) => b.id === 'acolyte')!;
    const criminal = bgCatalog.find((b) => b.id === 'criminal')!;

    const first = applyBackgroundToCharacter(base, acolyte, featCatalog);
    expect(first.character.background).toBe('Acolyte');
    expect(first.character.abilityBonuses.int).toBe(2);
    expect(first.character.abilityBonuses.wis).toBe(1);
    expect(first.character.feats.some((f) => f.name === 'Magic Initiate (Cleric)')).toBe(true);

    const second = applyBackgroundToCharacter(first.character, criminal, featCatalog);
    expect(second.character.background).toBe('Criminal');
    expect(second.character.feats.some((f) => f.name === 'Magic Initiate (Cleric)')).toBe(false);
    expect(second.character.feats.some((f) => f.name === 'Alert')).toBe(true);
  });

  it('adds homebrew class with primary saving throws and resource pools', () => {
    const base = { ...createBlankCharacter(), classes: [], savingThrowProficiencies: [], resources: [] };
    const classes = resolveClassCatalog([SAMPLE_PACK]);
    const tactician = classes.find((c) => c.id === 'hb-class')!;

    const updated = addClassToCharacter(base, tactician);
    expect(updated.classes).toHaveLength(1);
    expect(updated.savingThrowProficiencies).toEqual(['int', 'wis']);
    expect(updated.resources.some((r) => r.id === 'tactics-dice')).toBe(true);
  });

  it('applies subclass selection and creates feat entry with catalog modifiers', () => {
    const classCatalog = resolveClassCatalog([]);
    const fighter = classCatalog.find((c) => c.id === 'fighter')!;
    const base = addClassToCharacter(createBlankCharacter(), fighter);
    const subclasses = resolveSubclassCatalog([], 'fighter');
    const champion = subclasses.find((s) => s.id === 'champion')!;
    const withSub = applySubclassToCharacter(base, 'fighter', champion);
    expect(withSub.classes[0].subclassId).toBe('champion');
    expect(withSub.classes[0].subclassName).toBe('Champion');

    const feats = resolveFeatCatalog([]);
    const archery = feats.find((f) => f.id === 'fs-archery')!;
    const entry = createFeatEntry({
      catalogFeat: archery,
      customName: '',
      category: 'fighting-style',
      sourceLabel: '',
      shorthand: '',
    });
    expect(entry).not.toBeNull();
    expect(entry?.sourceLabel).toBe('PHB 2024');
    expect(entry?.modifiers).toHaveLength(1);
    expect(entry?.modifiers[0].target).toBe('attackBonus');
  });

  it('populates skill proficiencies, expertise, subTrait modifiers, and innate granted spells from species', () => {
    const base = { ...createBlankCharacter(), proficientSkills: ['perception'], expertiseSkills: [], spells: [] };
    const pack: HomebrewPack = {
      ...SAMPLE_PACK,
      entries: [
        {
          id: 'hb-wechselkind',
          kind: 'species',
          name: 'Wechselkind',
          creatureType: 'Fey',
          speed: 30,
          size: 'Small or Medium',
          traits: ['Intuitive Acrobat', 'Magical Savant'],
          traitDetails: [
            {
              id: 'trait-acrobat',
              name: 'Intuitive Acrobat',
              category: 'exploration',
              description: 'You have proficiency in Acrobatics and expertise in Stealth.',
              modifiers: [],
              subTraits: [
                {
                  id: 'sub-ward',
                  name: 'Arcane Ward',
                  description: '+1 bonus to AC.',
                  actionEconomy: 'bonus-action',
                  modifiers: [
                    {
                      id: 'ward-ac',
                      sourceId: 'sub-ward',
                      sourceLabel: 'Arcane Ward',
                      target: 'ac',
                      value: 1,
                      stacking: 'stack',
                    },
                  ],
                },
              ],
            },
            {
              id: 'trait-savant',
              name: 'Magical Savant',
              category: 'exploration',
              description: 'You can cast Guidance and Disguise Self.',
              modifiers: [],
              grantedSpells: ['Guidance', 'Disguise Self', 'Guidance'],
            },
          ],
          modifiers: [],
        },
      ],
    };

    const species = resolveSpeciesCatalog([pack]).find((s) => s.id === 'hb-wechselkind')!;
    const applied = applySpeciesToCharacter(base, species);

    expect(applied.proficientSkills).toContain('perception');
    expect(applied.proficientSkills).toContain('acrobatics');
    expect(applied.expertiseSkills).toContain('stealth');

    const baseAc = resolveCharacterStats(base).ac;
    expect(resolveCharacterStats(applied).ac).toBe(baseAc + 1);

    expect(applied.spells).toHaveLength(2);
    const guidance = applied.spells.find((s) => s.name === 'Guidance');
    const disguise = applied.spells.find((s) => s.name === 'Disguise Self');
    expect(guidance?.alwaysPrepared).toBe(true);
    expect(guidance?.school).toBe('divination');
    expect(disguise?.alwaysPrepared).toBe(true);

    const reapplied = applySpeciesToCharacter(applied, species);
    expect(reapplied.spells).toHaveLength(2);
    expect(reapplied.proficientSkills.filter((s) => s === 'acrobatics')).toHaveLength(1);
  });

  it('creates a blank level-0 character with neutral defaults and resolves stats cleanly', () => {
    const blank = createBlankCharacter();
    expect(blank.species).toBe('');
    expect(blank.background).toBe('');
    expect(blank.classes).toEqual([]);
    expect(blank.resources).toEqual([]);
    expect(blank.proficientSkills).toEqual([]);
    expect(blank.savingThrowProficiencies).toEqual([]);
    expect(blank.weaponMasteries).toEqual([]);
    expect(blank.baseAbilities).toEqual({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 });
    expect(blank.abilityBonuses).toEqual({ str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 });
    expect(blank.hp).toEqual({ current: 10, max: 10, temp: 0 });
    expect(blank.heroicInspiration).toBe(false);

    const stats = resolveCharacterStats(blank);
    expect(stats.totalLevel).toBe(0);
    expect(stats.proficiencyBonus).toBe(2);
    expect(Number.isNaN(stats.ac)).toBe(false);
    expect(stats.maxHp).toBe(10);
  });

  it('removes a class along with its resources, subclass modifiers, and saves', () => {
    const classCatalog = resolveClassCatalog([SAMPLE_PACK]);
    const subclassCatalog = resolveSubclassCatalog([SAMPLE_PACK], 'fighter');
    const fighter = classCatalog.find((c) => c.id === 'fighter')!;
    const champion = subclassCatalog.find((s) => s.id === 'champion')!;

    let char = addClassToCharacter(createBlankCharacter(), fighter);
    char = applySubclassToCharacter(char, 'fighter', champion);
    // Ensure a subclass-tagged modifier is present alongside class resource pools
    char = {
      ...char,
      customModifiers: [
        ...char.customModifiers,
        {
          id: 'subclass-test-mod',
          sourceId: 'subclass:fighter',
          sourceLabel: 'Champion',
          target: 'initiative',
          value: 2,
          stacking: 'stack',
        },
      ],
    };

    expect(char.resources.some((r) => r.id === 'second-wind')).toBe(true);
    expect(char.resources.some((r) => r.id === 'action-surge')).toBe(true);
    expect(char.savingThrowProficiencies).toEqual(['str', 'con']);

    const cleared = removeClassFromCharacter(char, 'fighter', classCatalog, subclassCatalog);
    expect(cleared.classes).toEqual([]);
    expect(cleared.resources.some((r) => r.id === 'second-wind')).toBe(false);
    expect(cleared.resources.some((r) => r.id === 'action-surge')).toBe(false);
    expect(cleared.customModifiers.some((m) => m.sourceId === 'subclass:fighter')).toBe(false);
    expect(cleared.savingThrowProficiencies).toEqual([]);
  });

  it('recomputes primary saving throws when removing the first class of a multiclass character', () => {
    const classCatalog = resolveClassCatalog([SAMPLE_PACK]);
    const subclassCatalog = resolveSubclassCatalog([SAMPLE_PACK]);
    const fighter = classCatalog.find((c) => c.id === 'fighter')!;
    const tactician = classCatalog.find((c) => c.id === 'hb-class')!;

    let char = addClassToCharacter(createBlankCharacter(), fighter);
    char = addClassToCharacter(char, tactician);
    expect(char.savingThrowProficiencies).toEqual(['str', 'con']);

    const afterRemove = removeClassFromCharacter(char, 'fighter', classCatalog, subclassCatalog);
    expect(afterRemove.classes.map((c) => c.classId)).toEqual(['hb-class']);
    expect(afterRemove.savingThrowProficiencies).toEqual(['int', 'wis']);
    expect(afterRemove.resources.some((r) => r.id === 'tactics-dice')).toBe(true);
    expect(afterRemove.resources.some((r) => r.id === 'second-wind')).toBe(false);
  });

  it('applies SRD species traitDetails modifiers and innate spells (Dwarf, Aasimar, Tiefling) and feat modifiers (Alert, Tough)', () => {
    const speciesCatalog = resolveSpeciesCatalog([]);
    const featCatalog = resolveFeatCatalog([]);

    const dwarf = speciesCatalog.find((s) => s.id === 'dwarf')!;
    const aasimar = speciesCatalog.find((s) => s.id === 'aasimar')!;
    const tiefling = speciesCatalog.find((s) => s.id === 'tiefling')!;

    const base = createBlankCharacter();
    const withDwarf = applySpeciesToCharacter(base, dwarf);
    expect(resolveCharacterStats(withDwarf).maxHp).toBe(11);

    const withAasimar = applySpeciesToCharacter(base, aasimar);
    expect(withAasimar.spells.some((s) => s.name === 'Light')).toBe(true);

    const withTiefling = applySpeciesToCharacter(base, tiefling);
    expect(withTiefling.spells.some((s) => s.name === 'Thaumaturgy')).toBe(true);

    const alertFeat = createFeatEntry({
      catalogFeat: featCatalog.find((f) => f.id === 'alert'),
      customName: '',
      category: 'origin',
      sourceLabel: '',
      shorthand: '',
    })!;
    const toughFeat = createFeatEntry({
      catalogFeat: featCatalog.find((f) => f.id === 'tough'),
      customName: '',
      category: 'origin',
      sourceLabel: '',
      shorthand: '',
    })!;
    const withFeats = { ...base, feats: [alertFeat, toughFeat] };
    const stats = resolveCharacterStats(withFeats);
    expect(stats.initiative).toBe(2);
    expect(stats.maxHp).toBe(12);
  });

  it('gates unlockAtRank: 2 sub-trait modifiers, skills, spells, and grant choices until rank >= 2', () => {
    const packWithRepeatable: HomebrewPack = {
      ...SAMPLE_PACK,
      entries: [
        {
          id: 'hb-wechselkind',
          kind: 'species',
          name: 'Wechselkind',
          creatureType: 'Fey',
          speed: 30,
          size: 'Small or Medium',
          traits: ['Intuitive Acrobat'],
          traitDetails: [
            {
              id: 'trait-intuitive-acrobat-0',
              name: 'Intuitive Acrobat',
              category: 'exploration',
              description: 'Proficiency in Acrobatics.',
              repeatable: true,
              modifiers: [],
              resource: { usesFormula: 'pb', recharge: 'long' },
              subTraits: [
                {
                  id: 'trait-intuitive-acrobat-0-sub-0',
                  name: 'Stunt Expert',
                  description: 'If you take this trait twice, gain +2 initiative and Disguise Self.',
                  unlockAtRank: 2,
                  modifiers: [{ id: 'stunt-init', sourceId: 'trait-intuitive-acrobat-0-sub-0', sourceLabel: 'Stunt Expert', target: 'initiative', value: 2, stacking: 'stack' }],
                  grantedSpells: ['Disguise Self'],
                  choices: [{ kind: 'skill', count: 1, proficiencyLevel: 'proficiency' }],
                  resource: { usesFormula: '1', recharge: 'long' },
                },
              ],
            },
          ],
          modifiers: [],
        },
      ],
    };

    const speciesCatalog = resolveSpeciesCatalog([packWithRepeatable]);
    const wechselkind = speciesCatalog.find((s) => s.id === 'hb-wechselkind')!;
    const base = createBlankCharacter();
    const baseInit = resolveCharacterStats(base).initiative;

    const atRank1 = applySpeciesToCharacter(base, wechselkind);
    expect(resolveCharacterStats(atRank1).initiative).toBe(baseInit);
    expect(atRank1.spells.some((s) => s.name === 'Disguise Self')).toBe(false);
    expect(collectCharacterGrantSources(atRank1, [], speciesCatalog)).toHaveLength(0);
    expect(atRank1.resources).toHaveLength(1);
    expect(atRank1.resources[0]).toMatchObject({ max: 2, resetOn: 'long-rest' });

    const atRank2 = setSpeciesTraitRank(atRank1, wechselkind, 'trait-intuitive-acrobat-0', 2);
    expect(resolveCharacterStats(atRank2).initiative).toBe(baseInit + 2);
    expect(atRank2.spells.some((s) => s.name === 'Disguise Self')).toBe(true);
    expect(atRank2.resources).toHaveLength(2);
    expect(atRank2.resources[1]).toMatchObject({ name: 'Stunt Expert', max: 1, resetOn: 'long-rest' });
    const sourcesAtRank2 = collectCharacterGrantSources(atRank2, [], speciesCatalog);
    expect(sourcesAtRank2).toHaveLength(1);
    expect(sourcesAtRank2[0].choices).toHaveLength(1);
  });
});
