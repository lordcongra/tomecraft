import {
  SRD_BACKGROUNDS,
  SRD_CLASSES,
  SRD_EQUIPMENT,
  SRD_FEATS,
  SRD_SPECIES,
  SRD_SPELLS,
  SRD_SUBCLASSES,
  type SrdSpeciesTemplate,
  type SrdSubclassTemplate,
} from '@/data';
import type {
  AbilityKey,
  FeatCategory,
  HomebrewEntry,
  HomebrewPack,
  Item,
  LevelFeature,
  Modifier,
  ResourceTemplate,
  Spell,
  TraitChoiceGrant,
  TraitSpellGrant,
} from '@/types';

export type CatalogSource = 'srd' | 'homebrew';

export interface CatalogMeta {
  source: CatalogSource;
  packId?: string;
  packName?: string;
}

export interface CatalogSpecies extends SrdSpeciesTemplate, CatalogMeta {}

export interface CatalogBackground extends CatalogMeta {
  id: string;
  name: string;
  abilityOptions: AbilityKey[];
  originFeatId?: string;
  originFeatName: string;
  skillProficiencies: string[];
  toolProficiency?: string;
  description: string;
  modifiers: Modifier[];
  spellGrants?: TraitSpellGrant[];
  choices?: TraitChoiceGrant[];
}

export interface CatalogClass extends CatalogMeta {
  id: string;
  name: string;
  hitDie: 6 | 8 | 10 | 12;
  primaryAbilities: AbilityKey[];
  savingThrowProficiencies: [AbilityKey, AbilityKey];
  spellcastingAbility?: AbilityKey;
  weaponMasteryCount?: number;
  skillChoicesCount?: number;
  skillOptions?: string[];
  resourceTemplates: ResourceTemplate[];
  description?: string;
  featuresByLevel?: LevelFeature[];
}

export interface CatalogSubclass extends SrdSubclassTemplate, CatalogMeta {
  modifiers: Modifier[];
}

export interface CatalogFeat extends CatalogMeta {
  id: string;
  name: string;
  category: FeatCategory;
  description: string;
  actionEconomy?: import('@/types').ActionEconomy;
  modifiers: Modifier[];
  spellGrants?: TraitSpellGrant[];
  choices?: TraitChoiceGrant[];
}

export interface CatalogSpell extends Spell, CatalogMeta {}

export interface CatalogItem extends Item, CatalogMeta {}

function mergeCatalogById<T extends { id: string }>(
  srdItems: readonly T[],
  homebrewItems: T[],
): T[] {
  const result: T[] = [...srdItems];
  const indexById = new Map<string, number>();
  result.forEach((item, idx) => indexById.set(item.id, idx));

  for (const item of homebrewItems) {
    const existingIdx = indexById.get(item.id);
    if (existingIdx !== undefined) {
      result[existingIdx] = item;
    } else {
      indexById.set(item.id, result.length);
      result.push(item);
    }
  }

  return result;
}

function collectEntriesByKind<K extends HomebrewEntry['kind']>(
  packs: readonly HomebrewPack[],
  kind: K,
): Array<{ entry: Extract<HomebrewEntry, { kind: K }>; pack: HomebrewPack }> {
  const collected: Array<{ entry: Extract<HomebrewEntry, { kind: K }>; pack: HomebrewPack }> = [];
  for (const pack of packs) {
    for (const entry of pack.entries) {
      if (entry.kind === kind) {
        collected.push({
          entry: entry as Extract<HomebrewEntry, { kind: K }>,
          pack,
        });
      }
    }
  }
  return collected;
}

export function resolveSpeciesCatalog(packs: readonly HomebrewPack[]): CatalogSpecies[] {
  const srd: CatalogSpecies[] = SRD_SPECIES.map((s) => ({ ...s, source: 'srd' }));
  const homebrew: CatalogSpecies[] = collectEntriesByKind(packs, 'species').map(({ entry, pack }) => ({
    id: entry.id,
    name: entry.name,
    creatureType: entry.creatureType,
    speed: entry.speed,
    size: entry.size,
    darkvision: entry.darkvision,
    traits: entry.traits,
    traitDetails: entry.traitDetails,
    description: entry.description ?? '',
    modifiers: entry.modifiers,
    source: 'homebrew',
    packId: pack.id,
    packName: pack.name,
  }));
  return mergeCatalogById(srd, homebrew);
}

export function resolveBackgroundCatalog(packs: readonly HomebrewPack[]): CatalogBackground[] {
  const srd: CatalogBackground[] = SRD_BACKGROUNDS.map((b) => ({
    ...b,
    abilityOptions: [...b.abilityOptions],
    skillProficiencies: [...b.skillProficiencies],
    source: 'srd',
  }));
  const homebrew: CatalogBackground[] = collectEntriesByKind(packs, 'background').map(
    ({ entry, pack }) => ({
      id: entry.id,
      name: entry.name,
      abilityOptions: entry.abilityOptions,
      originFeatId: entry.originFeatId,
      originFeatName: entry.originFeatName,
      skillProficiencies: entry.skillProficiencies,
      toolProficiency: entry.toolProficiency,
      description: entry.description ?? '',
      modifiers: entry.modifiers,
      spellGrants: entry.spellGrants,
      choices: entry.choices,
      source: 'homebrew',
      packId: pack.id,
      packName: pack.name,
    }),
  );
  return mergeCatalogById(srd, homebrew);
}

export function resolveClassCatalog(packs: readonly HomebrewPack[]): CatalogClass[] {
  const srd: CatalogClass[] = SRD_CLASSES.map((c) => ({
    id: c.id,
    name: c.name,
    hitDie: c.hitDie,
    primaryAbilities: c.primaryAbilities,
    savingThrowProficiencies: c.savingThrowProficiencies,
    spellcastingAbility: c.spellcastingAbility,
    weaponMasteryCount: c.weaponMasteryCount,
    skillChoicesCount: c.skillChoicesCount,
    skillOptions: c.skillOptions ? [...c.skillOptions] : undefined,
    resourceTemplates: c.resourceTemplates,
    featuresByLevel: c.featuresByLevel,
    source: 'srd',
  }));
  const homebrew: CatalogClass[] = collectEntriesByKind(packs, 'class').map(({ entry, pack }) => ({
    id: entry.id,
    name: entry.name,
    hitDie: entry.hitDie,
    primaryAbilities: entry.primaryAbilities,
    savingThrowProficiencies: entry.savingThrows,
    spellcastingAbility: entry.spellcastingAbility,
    weaponMasteryCount: entry.weaponMasteryCount,
    resourceTemplates: entry.resourceTemplates,
    description: entry.description,
    featuresByLevel: entry.featuresByLevel,
    source: 'homebrew',
    packId: pack.id,
    packName: pack.name,
  }));
  return mergeCatalogById(srd, homebrew);
}

export function resolveSubclassCatalog(
  packs: readonly HomebrewPack[],
  parentClassId?: string,
): CatalogSubclass[] {
  const srd: CatalogSubclass[] = SRD_SUBCLASSES.map((sub) => ({
    ...sub,
    modifiers: [],
    source: 'srd',
  }));
  const homebrew: CatalogSubclass[] = collectEntriesByKind(packs, 'subclass').map(
    ({ entry, pack }) => ({
      id: entry.id,
      name: entry.name,
      parentClassId: entry.parentClassId,
      description: entry.description,
      modifiers: entry.modifiers,
      resourceTemplates: entry.resourceTemplates,
      featuresByLevel: entry.featuresByLevel,
      source: 'homebrew',
      packId: pack.id,
      packName: pack.name,
    }),
  );
  const merged = mergeCatalogById(srd, homebrew);
  return parentClassId ? merged.filter((sub) => sub.parentClassId === parentClassId) : merged;
}

export function resolveFeatCatalog(
  packs: readonly HomebrewPack[],
  category?: FeatCategory,
): CatalogFeat[] {
  const srd: CatalogFeat[] = SRD_FEATS.map((f) => ({ ...f, source: 'srd' }));
  const homebrew: CatalogFeat[] = collectEntriesByKind(packs, 'feat').map(({ entry, pack }) => ({
    id: entry.id,
    name: entry.name,
    category: entry.category ?? 'general',
    description: entry.description,
    modifiers: entry.modifiers,
    spellGrants: entry.spellGrants,
    choices: entry.choices,
    source: 'homebrew',
    packId: pack.id,
    packName: pack.name,
  }));
  const merged = mergeCatalogById(srd, homebrew);
  return category ? merged.filter((feat) => feat.category === category) : merged;
}

export function resolveSpellCatalog(packs: readonly HomebrewPack[]): CatalogSpell[] {
  const srd: CatalogSpell[] = SRD_SPELLS.map((spell) => ({ ...spell, source: 'srd' }));
  const homebrew: CatalogSpell[] = collectEntriesByKind(packs, 'spell').map(({ entry, pack }) => ({
    ...entry.spell,
    source: 'homebrew',
    packId: pack.id,
    packName: pack.name,
  }));
  return mergeCatalogById(srd, homebrew);
}

export function resolveItemCatalog(packs: readonly HomebrewPack[]): CatalogItem[] {
  const srd: CatalogItem[] = SRD_EQUIPMENT.map((item) => ({ ...item, source: 'srd' }));
  const homebrew: CatalogItem[] = collectEntriesByKind(packs, 'item').map(({ entry, pack }) => ({
    ...entry.item,
    source: 'homebrew',
    packId: pack.id,
    packName: pack.name,
  }));
  return mergeCatalogById(srd, homebrew);
}
