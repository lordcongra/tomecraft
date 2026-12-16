import { describe, expect, it } from 'vitest';
import type { HomebrewPack } from '@/types';
import {
  resolveBackgroundCatalog,
  resolveClassCatalog,
  resolveFeatCatalog,
  resolveItemCatalog,
  resolveSpeciesCatalog,
  resolveSpellCatalog,
  resolveSubclassCatalog,
} from '@/utils/catalogResolver';

const customPack: HomebrewPack = {
  id: 'pack-custom-1',
  name: 'Astral Expansion',
  version: '1.0.0',
  author: 'DM',
  ruleset: '2024',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  entries: [
    {
      id: 'star-elf',
      kind: 'species',
      name: 'Star Elf',
      speed: 35,
      size: 'Medium',
      darkvision: 120,
      traits: ['Astral Step', 'Trance'],
      modifiers: [],
    },
    {
      id: 'astral-drifter',
      kind: 'background',
      name: 'Astral Drifter',
      abilityOptions: ['int', 'wis', 'cha'],
      originFeatName: 'Magic Initiate (Cleric)',
      skillProficiencies: ['insight', 'religion'],
      modifiers: [],
    },
    {
      id: 'psion',
      kind: 'class',
      name: 'Psion',
      hitDie: 8,
      savingThrows: ['int', 'wis'],
      primaryAbilities: ['int', 'con'],
      spellcastingAbility: 'int',
      resourceTemplates: [{ id: 'psi-points', name: 'Psi Points', max: 4, resetOn: 'short-rest' }],
    },
    {
      id: 'chronurgist',
      kind: 'subclass',
      name: 'Chronurgist',
      parentClassId: 'wizard',
      description: 'Bend temporal threads.',
      modifiers: [],
    },
    {
      id: 'alert',
      kind: 'feat',
      name: 'Alert (Homebrew Tweaked)',
      category: 'origin',
      description: 'Custom override of Alert.',
      modifiers: [],
    },
    {
      id: 'void-bolt',
      kind: 'spell',
      name: 'Void Bolt',
      spell: {
        id: 'void-bolt',
        name: 'Void Bolt',
        level: 1,
        school: 'evocation',
        castingTime: 'action',
        range: '60 ft',
        components: { verbal: true, somatic: true },
        duration: 'Instantaneous',
        concentration: false,
        ritual: false,
        prepared: false,
        description: 'Deal 2d8 necrotic damage.',
      },
    },
    {
      id: 'starlight-blade',
      kind: 'item',
      name: 'Starlight Blade',
      item: {
        id: 'starlight-blade',
        name: 'Starlight Blade',
        kind: 'weapon',
        quantity: 1,
        weightLb: 3,
        equipped: false,
        requiresAttunement: true,
        attuned: false,
        damageDice: '1d8',
        damageType: 'radiant',
        modifiers: [],
      },
    },
  ],
};

describe('catalogResolver', () => {
  it('merges SRD and homebrew species, backgrounds, classes, and subclasses', () => {
    const species = resolveSpeciesCatalog([customPack]);
    expect(species.some((s) => s.id === 'elf' && s.source === 'srd')).toBe(true);
    expect(species.find((s) => s.id === 'star-elf')).toMatchObject({
      source: 'homebrew',
      packId: 'pack-custom-1',
      speed: 35,
    });

    const backgrounds = resolveBackgroundCatalog([customPack]);
    expect(backgrounds.some((b) => b.id === 'sage' && b.source === 'srd')).toBe(true);
    expect(backgrounds.some((b) => b.id === 'astral-drifter' && b.source === 'homebrew')).toBe(true);

    const classes = resolveClassCatalog([customPack]);
    expect(classes.some((c) => c.id === 'wizard' && c.source === 'srd')).toBe(true);
    expect(classes.some((c) => c.id === 'psion' && c.hitDie === 8)).toBe(true);
    expect(classes.find((c) => c.id === 'rogue')).toMatchObject({
      skillChoicesCount: 4,
      skillOptions: expect.arrayContaining(['sleight-of-hand', 'stealth']),
    });
    expect(classes.find((c) => c.id === 'wizard')).toMatchObject({
      skillChoicesCount: 2,
      skillOptions: expect.arrayContaining(['arcana', 'nature']),
    });

    const wizardSubclasses = resolveSubclassCatalog([customPack], 'wizard');
    expect(wizardSubclasses.some((sub) => sub.id === 'evoker' && sub.source === 'srd')).toBe(true);
    expect(wizardSubclasses.some((sub) => sub.id === 'chronurgist' && sub.source === 'homebrew')).toBe(true);
    expect(wizardSubclasses.every((sub) => sub.parentClassId === 'wizard')).toBe(true);
  });

  it('allows homebrew entries to override SRD entries with the same ID and filters feats by category', () => {
    const originFeats = resolveFeatCatalog([customPack], 'origin');
    const overriddenAlert = originFeats.find((f) => f.id === 'alert');
    expect(overriddenAlert).toMatchObject({
      name: 'Alert (Homebrew Tweaked)',
      source: 'homebrew',
      packName: 'Astral Expansion',
    });
    expect(originFeats.every((f) => f.category === 'origin')).toBe(true);

    const spells = resolveSpellCatalog([customPack]);
    expect(spells.some((s) => s.id === 'void-bolt' && s.source === 'homebrew')).toBe(true);

    const items = resolveItemCatalog([customPack]);
    expect(items.some((i) => i.id === 'starlight-blade' && i.source === 'homebrew')).toBe(true);
  });

  it('preserves spellGrants and choices on feats, backgrounds, classes, and subclasses', () => {
    const grantPack: HomebrewPack = {
      ...customPack,
      id: 'pack-grants',
      entries: [
        {
          id: 'hb-feat-grant',
          kind: 'feat',
          name: 'Fey Scholar',
          category: 'origin',
          description: 'Grants a cantrip and a language.',
          modifiers: [],
          spellGrants: [{ count: 1, spellLevel: 0, spellList: 'Wizard' }],
          choices: [{ kind: 'language', count: 1 }],
        },
        {
          id: 'hb-bg-grant',
          kind: 'background',
          name: 'Planar Envoy',
          abilityOptions: ['cha', 'wis', 'int'],
          originFeatName: 'Skilled',
          skillProficiencies: ['persuasion'],
          modifiers: [],
          spellGrants: [{ spellName: 'Comprehend Languages', castFrequency: '1/Long Rest' }],
          choices: [{ kind: 'tool', count: 1 }],
        },
        {
          id: 'hb-class-grant',
          kind: 'class',
          name: 'Runesmith',
          hitDie: 8,
          savingThrows: ['con', 'int'],
          primaryAbilities: ['int'],
          resourceTemplates: [],
          featuresByLevel: [
            {
              level: 1,
              name: 'Rune Lore',
              description: 'Pick a skill.',
              choices: [{ kind: 'skill', count: 1, options: ['arcana', 'history'] }],
            },
          ],
        },
        {
          id: 'hb-sub-grant',
          kind: 'subclass',
          name: 'Oath of Stars',
          parentClassId: 'paladin',
          description: 'Starlit oath.',
          modifiers: [],
          featuresByLevel: [
            {
              level: 3,
              name: 'Starlight Guiding',
              description: 'Always prepared Guiding Bolt.',
              spellGrants: [{ spellName: 'Guiding Bolt', alwaysPrepared: true }],
            },
          ],
        },
      ],
    };

    const feat = resolveFeatCatalog([grantPack]).find((f) => f.id === 'hb-feat-grant');
    expect(feat?.spellGrants).toHaveLength(1);
    expect(feat?.choices).toHaveLength(1);

    const bg = resolveBackgroundCatalog([grantPack]).find((b) => b.id === 'hb-bg-grant');
    expect(bg?.spellGrants).toHaveLength(1);
    expect(bg?.choices).toHaveLength(1);

    const cls = resolveClassCatalog([grantPack]).find((c) => c.id === 'hb-class-grant');
    expect(cls?.featuresByLevel?.[0]?.choices).toHaveLength(1);

    const sub = resolveSubclassCatalog([grantPack], 'paladin').find((s) => s.id === 'hb-sub-grant');
    expect(sub?.featuresByLevel?.[0]?.spellGrants).toHaveLength(1);
  });
});
