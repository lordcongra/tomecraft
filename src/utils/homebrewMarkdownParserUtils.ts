import type {
  ActionEconomy,
  FeatCategory,
  Modifier,
  SpeciesSubTrait,
  SpeciesTraitCategory,
  TraitChoiceGrant,
  TraitResourceGrant,
  TraitSenses,
  TraitSpeeds,
  TraitSpellGrant,
} from '@/types';
import {
  detectMechanicsFromProse,
  detectSubTraitUnlockRank,
  stripMarkdownFormatting,
} from '@/utils/homebrewMarkdownMechanics';
import { parseModifierRules } from '@/utils/modifierParser';

export interface ParsedTraitBlock {
  id: string;
  name: string;
  category: SpeciesTraitCategory;
  description: string;
  suggestedShorthand: string[];
  modifiers: Modifier[];
  mechanicsSummary: string[];
  subTraits?: SpeciesSubTrait[];
  actionEconomy?: ActionEconomy;
  grantedSpells?: string[];
  traitTypeLabel?: string;
  spellGrants?: TraitSpellGrant[];
  choices?: TraitChoiceGrant[];
  resource?: TraitResourceGrant;
  creatureTypeOverride?: string;
  senses?: TraitSenses;
  speeds?: TraitSpeeds;
  repeatable?: boolean;
}

export interface RawSubTrait {
  name: string;
  rawLines: string[];
}

export interface RawTraitEntry {
  name: string;
  category: SpeciesTraitCategory;
  description: string;
  rawDescription: string;
  subTraits: RawSubTrait[];
  grantedSpells: string[];
  traitTypeLabel?: string;
}

export function detectTraitGroupCategory(heading: string): SpeciesTraitCategory | null {
  const lower = stripMarkdownFormatting(heading).toLowerCase();
  if (/combat\s+traits?/.test(lower)) return 'combat';
  if (/exploration\s+traits?/.test(lower)) return 'exploration';
  if (/roleplaying\s+traits?|social\s+traits?/.test(lower)) return 'roleplaying';
  if (/^(?:general\s+)?traits?$/.test(lower) || /\btraditional\b.*\btraits?\b/.test(lower)) {
    return 'general';
  }
  return null;
}

export function normalizeSize(raw: string): 'Small' | 'Medium' | 'Small or Medium' | undefined {
  const lower = raw.toLowerCase();
  const hasSmall = lower.includes('small');
  const hasMedium = lower.includes('medium');
  if (hasSmall && hasMedium) return 'Small or Medium';
  if (hasSmall) return 'Small';
  if (hasMedium) return 'Medium';
  return undefined;
}

export function inferFeatCategory(typeLabel: string): FeatCategory {
  const lower = typeLabel.toLowerCase();
  if (lower.includes('origin')) return 'origin';
  if (lower.includes('fighting')) return 'fighting-style';
  if (lower.includes('epic')) return 'epic-boon';
  return 'general';
}

export function slugifyId(text: string, index: number): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug ? `trait-${slug}-${index}` : `trait-${index}`;
}

export function inferCategoryFromTypeLabel(val: string): SpeciesTraitCategory | null {
  const lower = val.toLowerCase();
  if (lower.includes('combat')) return 'combat';
  if (lower.includes('exploration')) return 'exploration';
  if (lower.includes('roleplaying') || lower.includes('social')) return 'roleplaying';
  return null;
}

export function mergeRawTrait(existing: RawTraitEntry, incoming: RawTraitEntry): void {
  if (existing.category === 'general' && incoming.category !== 'general') {
    existing.category = incoming.category;
  }
  if (incoming.description) {
    existing.description = existing.description
      ? `${existing.description}\n\n${incoming.description}`
      : incoming.description;
    existing.rawDescription = existing.rawDescription
      ? `${existing.rawDescription}\n\n${incoming.rawDescription}`
      : incoming.rawDescription;
  }
  if (incoming.subTraits.length > 0) {
    existing.subTraits = [...existing.subTraits, ...incoming.subTraits];
  }
  if (incoming.grantedSpells.length > 0) {
    const merged = new Set([...existing.grantedSpells, ...incoming.grantedSpells]);
    existing.grantedSpells = [...merged];
  }
  if (incoming.traitTypeLabel && !existing.traitTypeLabel) {
    existing.traitTypeLabel = incoming.traitTypeLabel;
  }
}

export function buildParsedTraitBlock(
  t: RawTraitEntry,
  idx: number,
): { block: ParsedTraitBlock; detectedDarkvision?: number } {
  const id = slugifyId(t.name, idx);
  const detected = detectMechanicsFromProse(t.rawDescription || t.description);
  let detectedDarkvision = detected.detectedDarkvision;

  const parsed = parseModifierRules(detected.suggestedShorthand.join('\n'), {
    sourceId: id,
    sourceLabel: t.name,
  });
  const traitShorthand = new Set(detected.suggestedShorthand);
  const traitSummary = new Set(detected.mechanicsSummary);
  const traitSpells = new Set([...t.grantedSpells, ...(detected.grantedSpells ?? [])]);
  const spellGrants: TraitSpellGrant[] = [...(detected.spellGrants ?? [])];
  const choices: TraitChoiceGrant[] = [...(detected.choices ?? [])];
  const parentAbilityRule = detected.spellGrants?.find((g) => g.abilityRule)?.abilityRule;
  const parentAbilitySpellListMap = detected.spellGrants?.find(
    (g) => g.abilitySpellListMap,
  )?.abilitySpellListMap;
  let resource = detected.resource;
  let creatureTypeOverride = detected.creatureTypeOverride;
  let senses = detected.senses ? { ...detected.senses } : undefined;
  let speeds = detected.speeds ? { ...detected.speeds } : undefined;
  let repeatable = detected.repeatable;

  const subTraits: SpeciesSubTrait[] = t.subTraits.map((sub, subIdx) => {
    const subId = `${id}-sub-${subIdx}`;
    const subRaw = sub.rawLines.join('\n').trim();
    const subDesc = stripMarkdownFormatting(sub.rawLines.join(' ')).trim();
    const subDetected = detectMechanicsFromProse(subRaw);
    const unlockAtRank = detectSubTraitUnlockRank(subDesc);
    const isRepeatGated = unlockAtRank !== undefined && unlockAtRank > 1;

    const subParsed = parseModifierRules(subDetected.suggestedShorthand.join('\n'), {
      sourceId: subId,
      sourceLabel: `${t.name}: ${sub.name}`,
    });

    if (isRepeatGated) {
      repeatable = true;
      traitSummary.add('Repeatable Trait');
    } else {
      if (subDetected.detectedDarkvision && !detectedDarkvision) {
        detectedDarkvision = subDetected.detectedDarkvision;
      }
      subDetected.suggestedShorthand.forEach((s) => traitShorthand.add(s));
      subDetected.mechanicsSummary.forEach((s) => traitSummary.add(s));
      subDetected.grantedSpells?.forEach((sp) => traitSpells.add(sp));
      if (subDetected.spellGrants?.length) spellGrants.push(...subDetected.spellGrants);
      if (subDetected.choices?.length) choices.push(...subDetected.choices);
      if (!resource && subDetected.resource) resource = subDetected.resource;
      if (!creatureTypeOverride && subDetected.creatureTypeOverride) {
        creatureTypeOverride = subDetected.creatureTypeOverride;
      }
      if (subDetected.senses) senses = { ...senses, ...subDetected.senses };
      if (subDetected.speeds) speeds = { ...speeds, ...subDetected.speeds };
      if (subDetected.repeatable) repeatable = true;
    }

    const inheritedSubSpellGrants =
      isRepeatGated && subDetected.spellGrants?.length
        ? subDetected.spellGrants.map((grant) => ({
            ...grant,
            ...(!grant.abilityRule && parentAbilityRule ? { abilityRule: parentAbilityRule } : {}),
            ...(!grant.abilitySpellListMap && parentAbilitySpellListMap
              ? { abilitySpellListMap: parentAbilitySpellListMap }
              : {}),
          }))
        : subDetected.spellGrants;

    return {
      id: subId,
      name: sub.name,
      description: subDesc,
      modifiers: subParsed.modifiers,
      ...(subDetected.actionEconomy ? { actionEconomy: subDetected.actionEconomy } : {}),
      ...(isRepeatGated
        ? {
            unlockAtRank,
            ...(subDetected.grantedSpells?.length ? { grantedSpells: subDetected.grantedSpells } : {}),
            ...(inheritedSubSpellGrants?.length ? { spellGrants: inheritedSubSpellGrants } : {}),
            ...(subDetected.choices?.length ? { choices: subDetected.choices } : {}),
            ...(subDetected.resource ? { resource: subDetected.resource } : {}),
            ...(subDetected.senses ? { senses: subDetected.senses } : {}),
            ...(subDetected.speeds ? { speeds: subDetected.speeds } : {}),
          }
        : {}),
    };
  });

  const block: ParsedTraitBlock = {
    id,
    name: t.name,
    category: t.category,
    description: t.description,
    suggestedShorthand: [...traitShorthand],
    modifiers: parsed.modifiers,
    mechanicsSummary: [...traitSummary],
    ...(subTraits.length > 0 ? { subTraits } : {}),
    ...(detected.actionEconomy ? { actionEconomy: detected.actionEconomy } : {}),
    ...(traitSpells.size > 0 ? { grantedSpells: [...traitSpells] } : {}),
    ...(t.traitTypeLabel ? { traitTypeLabel: t.traitTypeLabel } : {}),
    ...(spellGrants.length > 0 ? { spellGrants } : {}),
    ...(choices.length > 0 ? { choices } : {}),
    ...(resource ? { resource } : {}),
    ...(creatureTypeOverride ? { creatureTypeOverride } : {}),
    ...(senses ? { senses } : {}),
    ...(speeds ? { speeds } : {}),
    ...(repeatable ? { repeatable } : {}),
  };

  return { block, detectedDarkvision };
}
