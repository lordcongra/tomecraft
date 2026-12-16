import { describe, expect, it } from 'vitest';
import { buildHomebrewEntry } from '@/features/homebrew/workshopEntryBuilderUtils';
import {
  DEFAULT_BACKGROUND_DRAFT,
  DEFAULT_ITEM_DRAFT,
  DEFAULT_SPECIES_DRAFT,
  DEFAULT_SPELL_DRAFT,
  DEFAULT_TRAIT_DRAFT,
  cloneEntryWithNewId,
  createDefaultClassDraft,
  extractEntryFormState,
} from '@/features/homebrew/workshopEntryLoaderUtils';
import type { HomebrewPack } from '@/types';
import { deserializeHomebrewPack, serializeHomebrewPack } from '@/utils/exportImport';

describe('workshopEntryBuilderUtils & trait entries', () => {
  it('builds a standalone trait entry and preserves existingId when updating', () => {
    const entry = buildHomebrewEntry({
      existingId: 'trait-existing-1',
      kind: 'trait',
      name: 'Fey Resilience',
      description: 'Advantage on saving throws against being charmed.',
      liveModifiers: [
        {
          id: 'mod-1',
          source: 'trait',
          sourceLabel: 'Fey Resilience',
          target: 'initiative',
          mode: 'add',
          value: 2,
          stacking: 'stack',
        },
      ],
      spellDraft: DEFAULT_SPELL_DRAFT,
      itemDraft: DEFAULT_ITEM_DRAFT,
      featCategory: 'general',
      featGrants: { spellGrants: [], choices: [] },
      speciesDraft: DEFAULT_SPECIES_DRAFT,
      traitDraft: {
        ...DEFAULT_TRAIT_DRAFT,
        category: 'combat',
        actionEconomy: 'reaction',
        repeatable: true,
        spellGrants: [{ spellName: 'Misty Step', castFrequency: '1/Long Rest' }],
      },
      backgroundDraft: DEFAULT_BACKGROUND_DRAFT,
      classDraft: createDefaultClassDraft(),
      parentClassId: 'fighter',
      subclassFeatures: [],
    });

    expect(entry).not.toBeNull();
    expect(entry?.id).toBe('trait-existing-1');
    expect(entry?.kind).toBe('trait');
    if (entry?.kind === 'trait') {
      expect(entry.trait.id).toBe('trait-existing-1');
      expect(entry.trait.category).toBe('combat');
      expect(entry.trait.actionEconomy).toBe('reaction');
      expect(entry.trait.repeatable).toBe(true);
      expect(entry.trait.modifiers).toHaveLength(1);
      expect(entry.trait.spellGrants).toHaveLength(1);
    }
  });

  it('validates a HomebrewPack containing a trait entry via Zod schema', () => {
    const entry = buildHomebrewEntry({
      kind: 'trait',
      name: 'Stonecunning',
      description: 'Gain Tremorsense 60 ft as a bonus action.',
      liveModifiers: [],
      spellDraft: DEFAULT_SPELL_DRAFT,
      itemDraft: DEFAULT_ITEM_DRAFT,
      featCategory: 'general',
      featGrants: { spellGrants: [], choices: [] },
      speciesDraft: DEFAULT_SPECIES_DRAFT,
      traitDraft: {
        ...DEFAULT_TRAIT_DRAFT,
        category: 'exploration',
        actionEconomy: 'bonus-action',
        senses: { tremorsense: 60 },
      },
      backgroundDraft: DEFAULT_BACKGROUND_DRAFT,
      classDraft: createDefaultClassDraft(),
      parentClassId: 'fighter',
      subclassFeatures: [],
    });

    expect(entry).not.toBeNull();
    const pack: HomebrewPack = {
      id: 'pack-trait-test',
      name: 'Trait Test Pack',
      version: '1.0.0',
      author: 'Tester',
      ruleset: '2024',
      entries: entry ? [entry] : [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };

    const json = serializeHomebrewPack(pack);
    const parsed = deserializeHomebrewPack(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.entries).toHaveLength(1);
      expect(parsed.data.entries[0]?.kind).toBe('trait');
    }
  });

  it('clones an entry with a fresh ID and extracts form state for editing', () => {
    const entry = buildHomebrewEntry({
      existingId: 'trait-orig',
      kind: 'trait',
      name: 'Breath Weapon',
      description: 'Exhale elemental energy.',
      liveModifiers: [],
      spellDraft: DEFAULT_SPELL_DRAFT,
      itemDraft: DEFAULT_ITEM_DRAFT,
      featCategory: 'general',
      featGrants: { spellGrants: [], choices: [] },
      speciesDraft: DEFAULT_SPECIES_DRAFT,
      traitDraft: { ...DEFAULT_TRAIT_DRAFT, category: 'combat', actionEconomy: 'action' },
      backgroundDraft: DEFAULT_BACKGROUND_DRAFT,
      classDraft: createDefaultClassDraft(),
      parentClassId: 'fighter',
      subclassFeatures: [],
    });

    expect(entry).not.toBeNull();
    if (!entry) return;

    const cloned = cloneEntryWithNewId(entry);
    expect(cloned.id).not.toBe(entry.id);
    expect(cloned.name).toBe('Breath Weapon (Copy)');
    if (cloned.kind === 'trait') {
      expect(cloned.trait.id).toBe(cloned.id);
      expect(cloned.trait.name).toBe('Breath Weapon (Copy)');
    }

    const loaded = extractEntryFormState(entry);
    expect(loaded.name).toBe('Breath Weapon');
    expect(loaded.traitDraft?.category).toBe('combat');
    expect(loaded.traitDraft?.actionEconomy).toBe('action');
  });
});
