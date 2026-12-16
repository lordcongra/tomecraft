import type { HomebrewEntryKind, SpeciesTraitCategory, SpeciesTraitDetail } from '@/types';
import type { ParsedTraitBlock } from '@/utils/homebrewMarkdownParser';

export const WORKSHOP_CATEGORIES: ReadonlyArray<{ kind: HomebrewEntryKind; label: string }> = [
  { kind: 'spell', label: 'Spell' },
  { kind: 'feat', label: 'Feat' },
  { kind: 'item', label: 'Item' },
  { kind: 'species', label: 'Species' },
  { kind: 'background', label: 'Background' },
  { kind: 'class', label: 'Class' },
  { kind: 'subclass', label: 'Subclass' },
];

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
