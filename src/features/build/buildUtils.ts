import type {
  AbilityKey,
  Character,
  FeatCategory,
  FeatEntry,
  Modifier,
  ResourcePool,
  ResourceTemplate,
} from '@/types';
import {
  collectSkillGrantsFromModifiers,
  collectSkillGrantsFromProse,
  resolveInnateSpell,
} from '@/features/build/speciesApplyUtils';
import { buildBackgroundAsiBonuses, type BackgroundAsiChoice } from '@/utils/adapter2014';
import type {
  CatalogBackground,
  CatalogClass,
  CatalogFeat,
  CatalogMeta,
  CatalogSpecies,
  CatalogSubclass,
} from '@/utils/catalogResolver';
import { parseModifierRules } from '@/utils/modifierParser';

export const CUSTOM_OPTION_VALUE = '__custom__';

export const FEAT_CATEGORIES: ReadonlyArray<{ value: FeatCategory; label: string }> = [
  { value: 'origin', label: 'Origin' },
  { value: 'general', label: 'General' },
  { value: 'fighting-style', label: 'Fighting Style' },
  { value: 'epic-boon', label: 'Epic Boon' },
];

export function splitCatalogBySource<T extends CatalogMeta>(items: readonly T[]): {
  srd: T[];
  homebrew: T[];
} {
  const srd: T[] = [];
  const homebrew: T[] = [];
  for (const item of items) {
    if (item.source === 'homebrew') {
      homebrew.push(item);
    } else {
      srd.push(item);
    }
  }
  return { srd, homebrew };
}

export function formatCatalogSourceLabel(meta: CatalogMeta): string {
  if (meta.source === 'homebrew') {
    return meta.packName ? `Homebrew: ${meta.packName}` : 'Homebrew';
  }
  return 'PHB 2024';
}

function mergeResourcePools(
  existing: readonly ResourcePool[],
  templates: readonly ResourceTemplate[] | undefined,
): ResourcePool[] {
  if (!templates || templates.length === 0) {
    return [...existing];
  }
  const existingIds = new Set(existing.map((r) => r.id));
  const added: ResourcePool[] = templates
    .filter((tpl) => !existingIds.has(tpl.id))
    .map((tpl) => ({ ...tpl, current: tpl.max }));
  return [...existing, ...added];
}

function replaceTaggedModifiers(
  modifiers: readonly Modifier[],
  sourceId: string,
  nextModifiers: readonly Modifier[],
): Modifier[] {
  return [...modifiers.filter((m) => m.sourceId !== sourceId), ...nextModifiers];
}

/**
 * Apply a catalog Species to a Character, updating species name, speed delta, species modifiers,
 * skill proficiencies/expertise, and innate granted spells.
 */
export function applySpeciesToCharacter(character: Character, species: CatalogSpecies): Character {
  const speciesMods: Modifier[] = [];
  const proficientSet = new Set(character.proficientSkills);
  const expertiseSet = new Set(character.expertiseSkills);
  const grantedSpellNames: string[] = [];

  if (species.speed !== 30) {
    speciesMods.push({
      id: `species-speed-${species.id}`,
      sourceId: 'species',
      sourceLabel: `${species.name} Speed`,
      target: 'speed.walk',
      value: species.speed - 30,
      stacking: 'stack',
    });
  }
  for (let i = 0; i < species.modifiers.length; i += 1) {
    const mod = species.modifiers[i];
    speciesMods.push({
      ...mod,
      id: `species-mod-${species.id}-${i}-${mod.id}`,
      sourceId: 'species',
      sourceLabel: mod.sourceLabel || species.name,
    });
  }
  collectSkillGrantsFromModifiers(species.modifiers, proficientSet, expertiseSet);
  collectSkillGrantsFromProse(species.description, proficientSet, expertiseSet);

  if (species.traitDetails) {
    for (const trait of species.traitDetails) {
      for (let j = 0; j < trait.modifiers.length; j += 1) {
        const mod = trait.modifiers[j];
        speciesMods.push({
          ...mod,
          id: `species-trait-${species.id}-${trait.id}-${j}-${mod.id}`,
          sourceId: 'species',
          sourceLabel: mod.sourceLabel || `${species.name}: ${trait.name}`,
        });
      }
      collectSkillGrantsFromModifiers(trait.modifiers, proficientSet, expertiseSet);
      collectSkillGrantsFromProse(trait.description, proficientSet, expertiseSet);

      if (trait.grantedSpells) {
        grantedSpellNames.push(...trait.grantedSpells);
      }

      if (trait.subTraits) {
        for (const sub of trait.subTraits) {
          for (let k = 0; k < sub.modifiers.length; k += 1) {
            const mod = sub.modifiers[k];
            speciesMods.push({
              ...mod,
              id: `species-subtrait-${species.id}-${sub.id}-${k}-${mod.id}`,
              sourceId: 'species',
              sourceLabel: mod.sourceLabel || `${species.name}: ${sub.name}`,
            });
          }
          collectSkillGrantsFromModifiers(sub.modifiers, proficientSet, expertiseSet);
          collectSkillGrantsFromProse(sub.description, proficientSet, expertiseSet);
        }
      }
    }
  }

  const nextSpells = [...character.spells];
  const existingSpellKeys = new Set(
    nextSpells.flatMap((s) => [s.id.toLowerCase(), s.name.toLowerCase()]),
  );
  for (const spellName of grantedSpellNames) {
    const trimmed = spellName.trim();
    if (!trimmed) continue;
    const resolved = resolveInnateSpell(trimmed);
    if (
      !existingSpellKeys.has(resolved.id.toLowerCase()) &&
      !existingSpellKeys.has(resolved.name.toLowerCase())
    ) {
      nextSpells.push(resolved);
      existingSpellKeys.add(resolved.id.toLowerCase());
      existingSpellKeys.add(resolved.name.toLowerCase());
    }
  }

  return {
    ...character,
    species: species.name,
    proficientSkills: [...proficientSet],
    expertiseSkills: [...expertiseSet],
    spells: nextSpells,
    customModifiers: replaceTaggedModifiers(character.customModifiers, 'species', speciesMods),
  };
}

/**
 * Clear auto-applied species modifiers when switching to a custom species name.
 */
export function applyCustomSpeciesToCharacter(character: Character, speciesName: string): Character {
  return {
    ...character,
    species: speciesName,
    customModifiers: replaceTaggedModifiers(character.customModifiers, 'species', []),
  };
}

export interface ApplyBackgroundResult {
  character: Character;
  asiChoice?: BackgroundAsiChoice;
}

/**
 * Apply a catalog Background to a Character, routing its 2024 Origin Feat, ASI suggestion, and modifiers.
 */
export function applyBackgroundToCharacter(
  character: Character,
  background: CatalogBackground,
  featCatalog: readonly CatalogFeat[],
): ApplyBackgroundResult {
  const bgMods: Modifier[] = background.modifiers.map((mod, idx) => ({
    ...mod,
    id: `background-mod-${background.id}-${idx}-${mod.id}`,
    sourceId: 'background',
    sourceLabel: mod.sourceLabel || background.name,
  }));

  const matchedOriginFeat =
    featCatalog.find((f) => background.originFeatId && f.id === background.originFeatId) ??
    featCatalog.find((f) => f.name.toLowerCase() === background.originFeatName.toLowerCase());

  const retainedFeats = character.feats.filter((f) => !f.sourceLabel.startsWith('Background:'));
  const originFeatName = matchedOriginFeat?.name ?? background.originFeatName;
  const alreadyHasFeat = retainedFeats.some(
    (f) => f.name.toLowerCase() === originFeatName.toLowerCase(),
  );

  const nextFeats: FeatEntry[] = alreadyHasFeat
    ? retainedFeats
    : [
        ...retainedFeats,
        {
          id: `bg-feat-${background.id}-${Date.now().toString(36)}`,
          name: originFeatName,
          category: matchedOriginFeat?.category ?? 'origin',
          sourceLabel: `Background: ${background.name}`,
          modifiers: matchedOriginFeat?.modifiers.map((m) => ({ ...m })) ?? [],
          notes: matchedOriginFeat?.description,
        },
      ];

  let nextAbilityBonuses = character.abilityBonuses;
  let asiChoice: BackgroundAsiChoice | undefined;
  if (background.abilityOptions.length >= 2) {
    const plusTwo: AbilityKey = background.abilityOptions[0];
    const plusOne: AbilityKey = background.abilityOptions[1];
    if (plusTwo !== plusOne) {
      asiChoice = { mode: '2-1', plusTwo, plusOne };
      nextAbilityBonuses = buildBackgroundAsiBonuses(asiChoice);
    }
  }

  return {
    character: {
      ...character,
      background: background.name,
      feats: nextFeats,
      abilityBonuses: nextAbilityBonuses,
      customModifiers: replaceTaggedModifiers(character.customModifiers, 'background', bgMods),
    },
    asiChoice,
  };
}

/**
 * Add a catalog Class to a Character, merging resource pools and primary saving throw proficiencies.
 */
export function addClassToCharacter(character: Character, cls: CatalogClass): Character {
  if (character.classes.some((c) => c.classId === cls.id)) {
    return character;
  }

  const isPrimaryClass = character.classes.length === 0;
  const nextSaves =
    isPrimaryClass || character.savingThrowProficiencies.length === 0
      ? [...cls.savingThrowProficiencies]
      : character.savingThrowProficiencies;

  return {
    ...character,
    classes: [
      ...character.classes,
      {
        classId: cls.id,
        className: cls.name,
        level: 1,
        hitDie: cls.hitDie,
        hitDiceUsed: 0,
      },
    ],
    savingThrowProficiencies: nextSaves,
    resources: mergeResourcePools(character.resources, cls.resourceTemplates),
  };
}

/**
 * Apply a catalog Subclass to an existing class entry on a Character.
 */
export function applySubclassToCharacter(
  character: Character,
  classId: string,
  subclass: CatalogSubclass | null,
  customSubclassName?: string,
): Character {
  const tag = `subclass:${classId}`;
  const nextMods: Modifier[] = subclass
    ? subclass.modifiers.map((mod, idx) => ({
        ...mod,
        id: `subclass-mod-${subclass.id}-${idx}-${mod.id}`,
        sourceId: tag,
        sourceLabel: mod.sourceLabel || subclass.name,
      }))
    : [];

  return {
    ...character,
    classes: character.classes.map((cls) =>
      cls.classId === classId
        ? {
            ...cls,
            subclassId: subclass?.id,
            subclassName: subclass ? subclass.name : customSubclassName || undefined,
          }
        : cls,
    ),
    resources: mergeResourcePools(character.resources, subclass?.resourceTemplates),
    customModifiers: replaceTaggedModifiers(character.customModifiers, tag, nextMods),
  };
}

/**
 * Build a FeatEntry from a catalog feat or custom inputs.
 */
export function createFeatEntry(params: {
  catalogFeat?: CatalogFeat;
  customName: string;
  category: FeatCategory;
  sourceLabel: string;
  shorthand: string;
}): FeatEntry | null {
  const name = params.catalogFeat?.name ?? params.customName.trim();
  if (!name) return null;

  const id = `feat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  const catalogMods = params.catalogFeat?.modifiers.map((m, idx) => ({
    ...m,
    id: `${id}-mod-${idx}`,
    sourceId: id,
    sourceLabel: m.sourceLabel || name,
  })) ?? [];

  const parsed = params.shorthand.trim()
    ? parseModifierRules(params.shorthand, { sourceId: id, sourceLabel: name })
    : { modifiers: [] };

  const sourceLabel = params.catalogFeat
    ? params.sourceLabel.trim() || formatCatalogSourceLabel(params.catalogFeat)
    : params.sourceLabel.trim() || '2024 Feat';

  return {
    id,
    name,
    category: params.catalogFeat?.category ?? params.category,
    sourceLabel,
    modifiers: [...catalogMods, ...parsed.modifiers],
    notes: params.catalogFeat?.description,
  };
}
