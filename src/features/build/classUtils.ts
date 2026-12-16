import type {
  Character,
  Modifier,
  ResourcePool,
  ResourceTemplate,
} from '@/types';
import type { CatalogClass, CatalogSubclass } from '@/utils/catalogResolver';

export function mergeResourcePools(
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

export function replaceTaggedModifiers(
  modifiers: readonly Modifier[],
  sourceId: string,
  nextModifiers: readonly Modifier[],
): Modifier[] {
  return [...modifiers.filter((m) => m.sourceId !== sourceId), ...nextModifiers];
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
 * Remove a class from a Character, stripping its class/subclass resource pools,
 * subclass modifiers, and clearing or recomputing saving throw proficiencies.
 */
export function removeClassFromCharacter(
  character: Character,
  classId: string,
  classCatalog: readonly CatalogClass[],
  subclassCatalog: readonly CatalogSubclass[],
): Character {
  const removedEntry = character.classes.find((c) => c.classId === classId);
  const remainingClasses = character.classes.filter((c) => c.classId !== classId);

  const catalogClass = classCatalog.find((c) => c.id === classId);
  const catalogSubclass = removedEntry
    ? subclassCatalog.find(
        (s) =>
          s.parentClassId === classId &&
          (s.id === removedEntry.subclassId ||
            (removedEntry.subclassName &&
              s.name.toLowerCase() === removedEntry.subclassName.toLowerCase())),
      )
    : undefined;

  const resourceIdsToRemove = new Set<string>([
    ...(catalogClass?.resourceTemplates?.map((t) => t.id) ?? []),
    ...(catalogSubclass?.resourceTemplates?.map((t) => t.id) ?? []),
  ]);

  let nextSaves = character.savingThrowProficiencies;
  if (remainingClasses.length === 0) {
    nextSaves = [];
  } else if (character.classes[0]?.classId === classId) {
    const newPrimary = classCatalog.find((c) => c.id === remainingClasses[0].classId);
    if (newPrimary) {
      nextSaves = [...newPrimary.savingThrowProficiencies];
    }
  }

  return {
    ...character,
    classes: remainingClasses,
    savingThrowProficiencies: nextSaves,
    resources: character.resources.filter((r) => !resourceIdsToRemove.has(r.id)),
    customModifiers: character.customModifiers.filter((m) => m.sourceId !== `subclass:${classId}`),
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
