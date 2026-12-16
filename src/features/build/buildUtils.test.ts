import { describe, expect, it } from 'vitest';
import {
  addClassToCharacter,
  applyBackgroundToCharacter,
  applySpeciesToCharacter,
  applySubclassToCharacter,
  createFeatEntry,
} from '@/features/build/buildUtils';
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
    const base = createBlankCharacter();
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
});
