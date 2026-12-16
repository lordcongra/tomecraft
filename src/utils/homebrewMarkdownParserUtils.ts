import type { FeatCategory, SpeciesTraitCategory } from '@/types';
import { stripMarkdownFormatting } from '@/utils/homebrewMarkdownMechanics';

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
