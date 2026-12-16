import type {
  BackgroundDraft,
  ClassDraft,
  SpeciesDraft,
} from '@/features/homebrew/forms/CharacterOptionAuthorFields';
import type { GrantChoiceValue } from '@/features/homebrew/forms/GrantChoiceEditor';
import type { ItemDraft, SpellDraft } from '@/features/homebrew/forms/SpellItemAuthorFields';
import type { TraitDraft } from '@/features/homebrew/forms/TraitAuthorFields';
import type {
  FeatCategory,
  HomebrewEntry,
  HomebrewEntryKind,
  LevelFeature,
  Modifier,
} from '@/types';

export interface BuildHomebrewEntryInput {
  existingId?: string;
  kind: HomebrewEntryKind;
  name: string;
  description: string;
  liveModifiers: Modifier[];
  spellDraft: SpellDraft;
  itemDraft: ItemDraft;
  featCategory: FeatCategory;
  featGrants: GrantChoiceValue;
  speciesDraft: SpeciesDraft;
  traitDraft?: TraitDraft;
  backgroundDraft: BackgroundDraft;
  classDraft: ClassDraft;
  parentClassId: string;
  subclassFeatures: LevelFeature[];
}

export function buildHomebrewEntry(input: BuildHomebrewEntryInput): HomebrewEntry | null {
  const trimmedName = input.name.trim();
  if (!trimmedName) return null;

  const id = input.existingId ?? `hb-${input.kind}-${Date.now().toString(36)}`;
  const desc = input.description.trim();

  switch (input.kind) {
    case 'spell':
      return {
        id,
        kind: 'spell',
        name: trimmedName,
        spell: {
          id,
          name: trimmedName,
          level: input.spellDraft.level,
          school: input.spellDraft.school,
          castingTime: input.spellDraft.castingTime.trim() || 'action',
          range: input.spellDraft.range.trim() || '60 feet',
          components: { verbal: true, somatic: true },
          duration: input.spellDraft.concentration
            ? 'Concentration, up to 1 minute'
            : 'Instantaneous',
          concentration: input.spellDraft.concentration,
          ritual: input.spellDraft.ritual,
          prepared: true,
          alwaysPrepared: input.spellDraft.alwaysPrepared || undefined,
          description: desc || 'Custom homebrew spell.',
          classes: input.spellDraft.classes.length > 0 ? input.spellDraft.classes : undefined,
        },
      };
    case 'item':
      return {
        id,
        kind: 'item',
        name: trimmedName,
        item: {
          id,
          name: trimmedName,
          kind: input.itemDraft.kind,
          quantity: 1,
          weightLb: Math.max(0, input.itemDraft.weightLb),
          equipped: false,
          requiresAttunement: input.itemDraft.requiresAttunement,
          attuned: false,
          weaponMastery:
            input.itemDraft.kind === 'weapon' && input.itemDraft.weaponMastery
              ? input.itemDraft.weaponMastery
              : undefined,
          damageDice:
            input.itemDraft.kind === 'weapon' && input.itemDraft.damageDice.trim()
              ? input.itemDraft.damageDice.trim()
              : undefined,
          armorClassBase:
            (input.itemDraft.kind === 'armor' || input.itemDraft.kind === 'shield') &&
            input.itemDraft.armorClassBase > 0
              ? input.itemDraft.armorClassBase
              : undefined,
          modifiers: input.liveModifiers,
          notes: desc || undefined,
        },
      };
    case 'feat':
      return {
        id,
        kind: 'feat',
        name: trimmedName,
        category: input.featCategory,
        description: desc || 'Custom homebrew feat.',
        modifiers: input.liveModifiers,
        spellGrants:
          input.featGrants.spellGrants.length > 0 ? input.featGrants.spellGrants : undefined,
        choices: input.featGrants.choices.length > 0 ? input.featGrants.choices : undefined,
      };
    case 'species': {
      const legacyTraits = input.speciesDraft.traitsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const detailNames = input.speciesDraft.traitDetails
        .map((t) => t.name.trim())
        .filter(Boolean);
      const mergedTraits = Array.from(new Set([...legacyTraits, ...detailNames]));
      return {
        id,
        kind: 'species',
        name: trimmedName,
        creatureType: input.speciesDraft.creatureType.trim() || undefined,
        speed: input.speciesDraft.speed,
        size: input.speciesDraft.size,
        darkvision: input.speciesDraft.darkvision > 0 ? input.speciesDraft.darkvision : undefined,
        traits: mergedTraits,
        traitDetails:
          input.speciesDraft.traitDetails.length > 0 ? input.speciesDraft.traitDetails : undefined,
        description: desc || undefined,
        modifiers: input.liveModifiers,
      };
    }
    case 'background':
      return {
        id,
        kind: 'background',
        name: trimmedName,
        abilityOptions:
          input.backgroundDraft.abilityOptions.length > 0
            ? input.backgroundDraft.abilityOptions
            : ['str', 'dex', 'con'],
        originFeatName: input.backgroundDraft.originFeatName.trim() || 'Tough',
        skillProficiencies: input.backgroundDraft.skillsText
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
        toolProficiency: input.backgroundDraft.toolProficiency.trim() || undefined,
        description: desc || undefined,
        modifiers: input.liveModifiers,
        spellGrants:
          input.backgroundDraft.spellGrants.length > 0
            ? input.backgroundDraft.spellGrants
            : undefined,
        choices:
          input.backgroundDraft.choices.length > 0 ? input.backgroundDraft.choices : undefined,
      };
    case 'class':
      return {
        id,
        kind: 'class',
        name: trimmedName,
        hitDie: input.classDraft.hitDie,
        savingThrows: [input.classDraft.savePrimary, input.classDraft.saveSecondary],
        primaryAbilities: [input.classDraft.primaryAbility],
        spellcastingAbility: input.classDraft.spellcastingAbility || undefined,
        weaponMasteryCount:
          input.classDraft.weaponMasteryCount > 0
            ? input.classDraft.weaponMasteryCount
            : undefined,
        resourceTemplates: [],
        description: desc || undefined,
        featuresByLevel:
          input.classDraft.featuresByLevel.length > 0
            ? input.classDraft.featuresByLevel
            : undefined,
      };
    case 'subclass':
      return {
        id,
        kind: 'subclass',
        name: trimmedName,
        parentClassId: input.parentClassId,
        description: desc || 'Custom homebrew subclass.',
        modifiers: input.liveModifiers,
        featuresByLevel: input.subclassFeatures.length > 0 ? input.subclassFeatures : undefined,
      };
    case 'trait': {
      const td = input.traitDraft;
      return {
        id,
        kind: 'trait',
        name: trimmedName,
        trait: {
          id,
          name: trimmedName,
          category: td?.category ?? 'general',
          description: desc || 'Custom homebrew trait.',
          modifiers: input.liveModifiers,
          ...(td?.actionEconomy ? { actionEconomy: td.actionEconomy } : {}),
          ...(td?.traitTypeLabel.trim() ? { traitTypeLabel: td.traitTypeLabel.trim() } : {}),
          ...(td?.repeatable ? { repeatable: true } : {}),
          ...(td?.spellGrants && td.spellGrants.length > 0 ? { spellGrants: td.spellGrants } : {}),
          ...(td?.choices && td.choices.length > 0 ? { choices: td.choices } : {}),
          ...(td?.resource ? { resource: td.resource } : {}),
          ...(td?.senses ? { senses: td.senses } : {}),
          ...(td?.speeds ? { speeds: td.speeds } : {}),
          ...(td?.creatureTypeOverride?.trim()
            ? { creatureTypeOverride: td.creatureTypeOverride.trim() }
            : {}),
          ...(td?.subTraits && td.subTraits.length > 0 ? { subTraits: td.subTraits } : {}),
          ...(td?.grantedSpells && td.grantedSpells.length > 0
            ? { grantedSpells: td.grantedSpells }
            : {}),
        },
      };
    }
  }
}
