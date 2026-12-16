import type { BadgeTone } from '@/components/ui';
import type { SpeciesDraft } from '@/features/homebrew/forms/CharacterOptionAuthorFields';
import type { TraitDraft } from '@/features/homebrew/forms/TraitAuthorFields';
import type { HomebrewEntry, HomebrewEntryKind, HomebrewPack, SpeciesTraitCategory, SpeciesTraitDetail } from '@/types';
import type { ParsedHomebrewMarkdown, ParsedTraitBlock } from '@/utils/homebrewMarkdownParser';

export const WORKSHOP_CATEGORIES: ReadonlyArray<{ kind: HomebrewEntryKind; label: string }> = [
  { kind: 'spell', label: 'Spell' },
  { kind: 'feat', label: 'Feat' },
  { kind: 'item', label: 'Item' },
  { kind: 'species', label: 'Species' },
  { kind: 'trait', label: 'Trait' },
  { kind: 'background', label: 'Background' },
  { kind: 'class', label: 'Class' },
  { kind: 'subclass', label: 'Subclass' },
];

export function toTraitDraft(t: ParsedTraitBlock): TraitDraft {
  return {
    category: t.category,
    actionEconomy: t.actionEconomy,
    traitTypeLabel: t.traitTypeLabel ?? '',
    repeatable: Boolean(t.repeatable),
    spellGrants: t.spellGrants ?? [],
    choices: t.choices ?? [],
    resource: t.resource,
    senses: t.senses,
    speeds: t.speeds,
    creatureTypeOverride: t.creatureTypeOverride,
    subTraits: t.subTraits ?? [],
    grantedSpells: t.grantedSpells,
  };
}

export function toTraitDetail(t: ParsedTraitBlock): SpeciesTraitDetail {
  return {
    id: t.id,
    name: t.name,
    category: t.category,
    description: t.description,
    modifiers: t.modifiers,
    ...(t.subTraits ? { subTraits: t.subTraits } : {}),
    ...(t.actionEconomy ? { actionEconomy: t.actionEconomy } : {}),
    ...(t.grantedSpells ? { grantedSpells: t.grantedSpells } : {}),
    ...(t.traitTypeLabel ? { traitTypeLabel: t.traitTypeLabel } : {}),
    ...(t.spellGrants ? { spellGrants: t.spellGrants } : {}),
    ...(t.choices ? { choices: t.choices } : {}),
    ...(t.resource ? { resource: t.resource } : {}),
    ...(t.creatureTypeOverride ? { creatureTypeOverride: t.creatureTypeOverride } : {}),
    ...(t.senses ? { senses: t.senses } : {}),
    ...(t.speeds ? { speeds: t.speeds } : {}),
    ...(t.repeatable ? { repeatable: t.repeatable } : {}),
  };
}

export function mergeTraitDetails(
  existing: SpeciesTraitDetail[],
  incoming: SpeciesTraitDetail[],
): SpeciesTraitDetail[] {
  const next = [...existing];
  for (const item of incoming) {
    const idx = next.findIndex((t) => t.name.toLowerCase() === item.name.toLowerCase());
    if (idx >= 0) {
      const prev = next[idx];
      const mergedSpells = Array.from(
        new Set([...(prev.grantedSpells ?? []), ...(item.grantedSpells ?? [])]),
      );
      const mergedSpellGrants =
        item.spellGrants ?? prev.spellGrants
          ? [...(prev.spellGrants ?? []), ...(item.spellGrants ?? [])]
          : undefined;
      const mergedChoices =
        item.choices ?? prev.choices
          ? [...(prev.choices ?? []), ...(item.choices ?? [])]
          : undefined;
      const mergedSenses =
        prev.senses || item.senses ? { ...prev.senses, ...item.senses } : undefined;
      const mergedSpeeds =
        prev.speeds || item.speeds ? { ...prev.speeds, ...item.speeds } : undefined;
      next[idx] = {
        ...prev,
        category: prev.category === 'general' ? item.category : prev.category,
        description: item.description || prev.description,
        modifiers: item.modifiers.length > 0 ? item.modifiers : prev.modifiers,
        subTraits: item.subTraits ?? prev.subTraits,
        actionEconomy: item.actionEconomy ?? prev.actionEconomy,
        ...(mergedSpells.length > 0 ? { grantedSpells: mergedSpells } : {}),
        traitTypeLabel: item.traitTypeLabel ?? prev.traitTypeLabel,
        ...(mergedSpellGrants && mergedSpellGrants.length > 0
          ? { spellGrants: mergedSpellGrants }
          : {}),
        ...(mergedChoices && mergedChoices.length > 0 ? { choices: mergedChoices } : {}),
        ...(item.resource ?? prev.resource ? { resource: item.resource ?? prev.resource } : {}),
        ...(item.creatureTypeOverride ?? prev.creatureTypeOverride
          ? { creatureTypeOverride: item.creatureTypeOverride ?? prev.creatureTypeOverride }
          : {}),
        ...(mergedSenses ? { senses: mergedSenses } : {}),
        ...(mergedSpeeds ? { speeds: mergedSpeeds } : {}),
        ...(item.repeatable ?? prev.repeatable
          ? { repeatable: item.repeatable ?? prev.repeatable }
          : {}),
      };
    } else {
      next.push(item);
    }
  }
  return next;
}

export function inferCategoryFromLabel(label?: string): SpeciesTraitCategory {
  const lower = (label ?? '').toLowerCase();
  if (lower.includes('combat')) return 'combat';
  if (lower.includes('exploration')) return 'exploration';
  if (lower.includes('roleplaying') || lower.includes('social')) return 'roleplaying';
  return 'general';
}

export function isTraitEnriched(trait: SpeciesTraitDetail): boolean {
  return (
    trait.description.trim().length > 0 ||
    trait.modifiers.length > 0 ||
    (trait.subTraits?.length ?? 0) > 0 ||
    (trait.grantedSpells?.length ?? 0) > 0 ||
    (trait.spellGrants?.length ?? 0) > 0 ||
    (trait.choices?.length ?? 0) > 0 ||
    Boolean(trait.resource) ||
    Boolean(trait.senses) ||
    Boolean(trait.speeds) ||
    Boolean(trait.creatureTypeOverride)
  );
}

export interface TraitMetadataBadge {
  key: string;
  label: string;
  tone: BadgeTone;
}

const CHOICE_KIND_LABELS: Record<string, string> = {
  ability: 'Ability Score',
  skill: 'Skill',
  tool: 'Tool',
  language: 'Language',
  'damage-type': 'Damage Type',
  spell: 'Spell',
};

export function getTraitMetadataBadges(
  trait: Pick<
    SpeciesTraitDetail,
    | 'resource'
    | 'spellGrants'
    | 'choices'
    | 'repeatable'
    | 'senses'
    | 'speeds'
    | 'creatureTypeOverride'
  >,
): TraitMetadataBadge[] {
  const badges: TraitMetadataBadge[] = [];

  if (trait.resource) {
    const usesMap: Record<string, string> = {
      '1': '1',
      pb: 'PB',
      '2x-pb': '2x PB',
      'ability-mod': trait.resource.ability
        ? `${trait.resource.ability.toUpperCase()} Mod`
        : 'Ability Mod',
    };
    const uses = usesMap[trait.resource.usesFormula] ?? trait.resource.usesFormula;
    const recharge = trait.resource.recharge === 'short' ? 'Short Rest' : 'Long Rest';
    badges.push({
      key: 'resource',
      label: `Resource: ${uses} / ${recharge}`,
      tone: 'primary',
    });
  }

  for (const [idx, grant] of (trait.spellGrants ?? []).entries()) {
    if (grant.spellName) {
      const lv = grant.unlockLevel && grant.unlockLevel > 1 ? ` (Lv ${grant.unlockLevel})` : '';
      badges.push({
        key: `spell-grant-${idx}`,
        label: `Spell: ${grant.spellName}${lv}`,
        tone: 'primary',
      });
    } else {
      const countPrefix = grant.count && grant.count > 1 ? `${grant.count}x ` : '';
      const listPrefix =
        grant.spellList && grant.spellList.toLowerCase() !== 'any'
          ? `${grant.spellList} `
          : 'Any ';
      const levelLabel =
        grant.spellLevel === 0
          ? 'Cantrip'
          : grant.spellLevel
            ? `Lv ${grant.spellLevel} Spell`
            : 'Spell';
      badges.push({
        key: `spell-pool-${idx}`,
        label: `Spell Pool: ${countPrefix}${listPrefix}${levelLabel}`,
        tone: 'primary',
      });
    }
  }

  for (const [idx, choice] of (trait.choices ?? []).entries()) {
    const countPrefix = choice.count > 1 ? `${choice.count}x ` : '';
    const kindLabel = CHOICE_KIND_LABELS[choice.kind] ?? choice.kind;
    badges.push({
      key: `choice-${idx}`,
      label: `Choice: ${countPrefix}${kindLabel}`,
      tone: 'success',
    });
  }

  if (trait.repeatable) {
    badges.push({ key: 'repeatable', label: 'Repeatable', tone: 'warning' });
  }

  if (trait.creatureTypeOverride) {
    badges.push({
      key: 'creature-type',
      label: `Type: ${trait.creatureTypeOverride}`,
      tone: 'default',
    });
  }

  if (trait.senses?.darkvision) {
    badges.push({
      key: 'sense-dv',
      label: `Darkvision ${trait.senses.darkvision} ft.`,
      tone: 'default',
    });
  }
  if (trait.senses?.blindsight) {
    badges.push({
      key: 'sense-bs',
      label: `Blindsight ${trait.senses.blindsight} ft.`,
      tone: 'default',
    });
  }
  if (trait.senses?.tremorsense) {
    badges.push({
      key: 'sense-ts',
      label: `Tremorsense ${trait.senses.tremorsense} ft.`,
      tone: 'default',
    });
  }

  if (trait.speeds?.fly) {
    badges.push({ key: 'speed-fly', label: `Fly ${trait.speeds.fly} ft.`, tone: 'default' });
  }
  if (trait.speeds?.swim) {
    badges.push({ key: 'speed-swim', label: `Swim ${trait.speeds.swim} ft.`, tone: 'default' });
  }
  if (trait.speeds?.climb) {
    badges.push({ key: 'speed-climb', label: `Climb ${trait.speeds.climb} ft.`, tone: 'default' });
  }
  if (trait.speeds?.walkDelta) {
    badges.push({
      key: 'speed-walk',
      label: `Walk +${trait.speeds.walkDelta} ft.`,
      tone: 'default',
    });
  }

  return badges;
}

export function buildGuidedTraits(
  traitsText: string,
  traitDetails: SpeciesTraitDetail[],
): SpeciesTraitDetail[] {
  const names = traitsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const list: SpeciesTraitDetail[] = [];

  for (const rawName of names) {
    const key = rawName.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const existing = traitDetails.find((t) => t.name.toLowerCase() === key);
    list.push(
      existing ?? {
        id: `trait-stub-${key.replace(/[^a-z0-9]+/g, '-')}`,
        name: rawName,
        category: 'general',
        description: '',
        modifiers: [],
      },
    );
  }

  for (const detail of traitDetails) {
    const key = detail.name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      list.push(detail);
    }
  }

  return list;
}

export function collectSavedTraits(
  activePack: HomebrewPack | null,
  allPacks: HomebrewPack[],
): SpeciesTraitDetail[] {
  const orderedPacks: HomebrewPack[] = [];
  if (activePack) orderedPacks.push(activePack);
  for (const pack of allPacks) {
    if (pack.id !== activePack?.id) orderedPacks.push(pack);
  }

  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const result: SpeciesTraitDetail[] = [];

  for (const pack of orderedPacks) {
    for (const entry of pack.entries) {
      if (entry.kind !== 'trait') continue;
      const trait = (entry as Extract<HomebrewEntry, { kind: 'trait' }>).trait;
      const nameKey = trait.name.trim().toLowerCase();
      if (seenIds.has(trait.id) || (nameKey && seenNames.has(nameKey))) continue;
      seenIds.add(trait.id);
      if (nameKey) seenNames.add(nameKey);
      result.push(trait);
    }
  }

  return result;
}

export function hydrateTraitDetailsFromSaved(
  traitDetails: SpeciesTraitDetail[],
  savedTraits: SpeciesTraitDetail[],
): SpeciesTraitDetail[] {
  if (savedTraits.length === 0 || traitDetails.length === 0) return traitDetails;
  const savedByName = new Map<string, SpeciesTraitDetail>();
  for (const saved of savedTraits) {
    const key = saved.name.trim().toLowerCase();
    if (key && !savedByName.has(key)) {
      savedByName.set(key, saved);
    }
  }

  return traitDetails.map((detail) => {
    if (isTraitEnriched(detail)) return detail;
    const match = savedByName.get(detail.name.trim().toLowerCase());
    if (!match) return detail;
    return {
      ...match,
      id: detail.id,
      category: detail.category !== 'general' ? detail.category : match.category,
    };
  });
}

export function buildSpeciesDraftFromMarkdown(
  parsed: ParsedHomebrewMarkdown,
  prev: SpeciesDraft,
  isMerging: boolean,
  savedTraits: SpeciesTraitDetail[],
): SpeciesDraft {
  const mapped = parsed.traits.map(toTraitDetail);
  const mergedDetails = isMerging
    ? mergeTraitDetails(prev.traitDetails, mapped)
    : mapped;
  const nextDetails = hydrateTraitDetailsFromSaved(mergedDetails, savedTraits);
  return {
    creatureType: parsed.creatureType ?? prev.creatureType ?? 'Humanoid',
    speed: parsed.speed ?? (isMerging ? prev.speed : 30),
    size: parsed.size ?? (isMerging ? prev.size : 'Medium'),
    darkvision: parsed.darkvision ?? (isMerging ? prev.darkvision : 0),
    traitsText: nextDetails.map((t) => t.name).join(', '),
    traitDetails: nextDetails,
  };
}
