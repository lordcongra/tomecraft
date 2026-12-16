import type { FeatCategory, Modifier, SpeciesTraitCategory } from '@/types';
import {
  detectMechanicsFromProse,
  stripMarkdownFormatting,
  type DetectedMechanics,
} from '@/utils/homebrewMarkdownMechanics';
import { parseModifierRules } from '@/utils/modifierParser';

export { detectMechanicsFromProse, type DetectedMechanics };

export interface ParsedTraitBlock {
  id: string;
  name: string;
  category: SpeciesTraitCategory;
  description: string;
  suggestedShorthand: string[];
  modifiers: Modifier[];
  mechanicsSummary: string[];
}

export interface ParsedHomebrewMarkdown {
  detectedKind: 'species' | 'feat';
  name: string;
  creatureType?: string;
  size?: 'Small' | 'Medium' | 'Small or Medium';
  speed?: number;
  age?: string;
  darkvision?: number;
  traitCategoryLabel?: string;
  featCategory?: FeatCategory;
  traits: ParsedTraitBlock[];
  description: string;
  suggestedShorthand: string[];
  modifiers: Modifier[];
  mechanicsSummary: string[];
}

function detectTraitGroupCategory(heading: string): SpeciesTraitCategory | null {
  const lower = stripMarkdownFormatting(heading).toLowerCase();
  if (/combat\s+traits?/.test(lower)) return 'combat';
  if (/exploration\s+traits?/.test(lower)) return 'exploration';
  if (/roleplaying\s+traits?|social\s+traits?/.test(lower)) return 'roleplaying';
  if (/^(?:general\s+)?traits?$/.test(lower)) return 'general';
  return null;
}

function normalizeSize(raw: string): 'Small' | 'Medium' | 'Small or Medium' | undefined {
  const lower = raw.toLowerCase();
  const hasSmall = lower.includes('small');
  const hasMedium = lower.includes('medium');
  if (hasSmall && hasMedium) return 'Small or Medium';
  if (hasSmall) return 'Small';
  if (hasMedium) return 'Medium';
  return undefined;
}

function inferFeatCategory(typeLabel: string): FeatCategory {
  const lower = typeLabel.toLowerCase();
  if (lower.includes('origin')) return 'origin';
  if (lower.includes('fighting')) return 'fighting-style';
  if (lower.includes('epic')) return 'epic-boon';
  return 'general';
}

function slugifyId(text: string, index: number): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug ? `trait-${slug}-${index}` : `trait-${index}`;
}

/**
 * Parse raw Markdown for a Species/Heritage or standalone Trait/Feat into structured metadata,
 * grouped traits, and suggested modifier shorthand rules.
 */
export function parseHomebrewMarkdown(markdown: string): ParsedHomebrewMarkdown {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');

  let name = '';
  let creatureType: string | undefined;
  let size: 'Small' | 'Medium' | 'Small or Medium' | undefined;
  let speed: number | undefined;
  let age: string | undefined;
  let darkvision: number | undefined;
  let traitCategoryLabel: string | undefined;
  let hasSpeciesMeta = false;
  let hasTraitGroups = false;

  let currentCategory: SpeciesTraitCategory = 'general';
  let activeTrait: { name: string; category: SpeciesTraitCategory; lines: string[] } | null = null;
  const rawTraits: Array<{ name: string; category: SpeciesTraitCategory; description: string }> = [];
  const introLines: string[] = [];

  const flushActiveTrait = () => {
    if (!activeTrait) return;
    const desc = activeTrait.lines.join(' ').trim();
    if (activeTrait.name) {
      rawTraits.push({
        name: activeTrait.name,
        category: activeTrait.category,
        description: desc,
      });
    }
    activeTrait = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (activeTrait && activeTrait.lines.length > 0) {
        flushActiveTrait();
      }
      continue;
    }

    const h12Match = /^#{1,2}\s+(.+)$/.exec(trimmed);
    if (h12Match && !name) {
      name = stripMarkdownFormatting(h12Match[1]);
      continue;
    }

    const headingMatch = /^#{1,6}\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const headingText = stripMarkdownFormatting(headingMatch[1]);
      const groupCat = detectTraitGroupCategory(headingText);
      if (groupCat) {
        flushActiveTrait();
        currentCategory = groupCat;
        hasTraitGroups = true;
        continue;
      }
      if (name) {
        flushActiveTrait();
        activeTrait = { name: headingText, category: currentCategory, lines: [] };
        continue;
      }
    }

    const boldGroupMatch = /^\*{2,3}([^*]+?)\*{2,3}:?$/.exec(trimmed);
    if (boldGroupMatch) {
      const groupCat = detectTraitGroupCategory(boldGroupMatch[1]);
      if (groupCat) {
        flushActiveTrait();
        currentCategory = groupCat;
        hasTraitGroups = true;
        continue;
      }
    }

    const cleanLine = stripMarkdownFormatting(trimmed.replace(/^[-*+]\s+/, ''));
    const metaMatch = /^(Type|Creature Type|Size|Speed|Age|Darkvision)\s*:\s*(.+)$/i.exec(cleanLine);
    if (metaMatch) {
      flushActiveTrait();
      const key = metaMatch[1].toLowerCase();
      const val = metaMatch[2].trim();
      if (key === 'type') {
        traitCategoryLabel = val;
      } else if (key === 'creature type') {
        creatureType = val.replace(/\.$/, '');
        hasSpeciesMeta = true;
      } else if (key === 'size') {
        size = normalizeSize(val) ?? size;
        hasSpeciesMeta = true;
      } else if (key === 'speed') {
        const spMatch = /(\d+)/.exec(val);
        if (spMatch) speed = Number.parseInt(spMatch[1], 10);
        hasSpeciesMeta = true;
      } else if (key === 'age') {
        age = val;
        hasSpeciesMeta = true;
      } else if (key === 'darkvision') {
        const dvMatch = /(\d+)/.exec(val);
        if (dvMatch) darkvision = Number.parseInt(dvMatch[1], 10);
        hasSpeciesMeta = true;
      }
      continue;
    }

    const inlineTraitMatch =
      /^(?:[-*+]\s+)?\*{2,3}([^*]+?)[.:]?\*{2,3}[.:]?\s+(.+)$/.exec(trimmed);
    if (inlineTraitMatch) {
      flushActiveTrait();
      const traitName = stripMarkdownFormatting(inlineTraitMatch[1]).replace(/[.:]+$/, '');
      const traitDesc = stripMarkdownFormatting(inlineTraitMatch[2]);
      activeTrait = {
        name: traitName,
        category: currentCategory,
        lines: [traitDesc],
      };
      continue;
    }

    if (activeTrait) {
      activeTrait.lines.push(stripMarkdownFormatting(trimmed));
    } else {
      introLines.push(stripMarkdownFormatting(trimmed));
    }
  }

  flushActiveTrait();

  if (!name) {
    name = introLines.shift() || 'Untitled Homebrew';
  }

  const detectedKind: 'species' | 'feat' =
    traitCategoryLabel && !hasSpeciesMeta && !hasTraitGroups ? 'feat' : 'species';

  const allShorthandSet = new Set<string>();
  const allSummarySet = new Set<string>();

  const traits: ParsedTraitBlock[] = rawTraits.map((t, idx) => {
    const id = slugifyId(t.name, idx);
    const detected = detectMechanicsFromProse(t.description);
    if (detected.detectedDarkvision && !darkvision) {
      darkvision = detected.detectedDarkvision;
    }
    const parsed = parseModifierRules(detected.suggestedShorthand.join('\n'), {
      sourceId: id,
      sourceLabel: t.name,
    });
    detected.suggestedShorthand.forEach((s) => allShorthandSet.add(s));
    detected.mechanicsSummary.forEach((s) => allSummarySet.add(s));
    return {
      id,
      name: t.name,
      category: t.category,
      description: t.description,
      suggestedShorthand: detected.suggestedShorthand,
      modifiers: parsed.modifiers,
      mechanicsSummary: detected.mechanicsSummary,
    };
  });

  const introText = introLines.join('\n').trim();
  if (introText) {
    const introDetected = detectMechanicsFromProse(introText);
    if (introDetected.detectedDarkvision && !darkvision) {
      darkvision = introDetected.detectedDarkvision;
    }
    introDetected.suggestedShorthand.forEach((s) => allShorthandSet.add(s));
    introDetected.mechanicsSummary.forEach((s) => allSummarySet.add(s));
  }

  const suggestedShorthand = [...allShorthandSet];
  const parsedCombined = parseModifierRules(suggestedShorthand.join('\n'), {
    sourceId: `hb-${name.toLowerCase().replace(/\s+/g, '-')}`,
    sourceLabel: name,
  });

  const descriptionParts: string[] = [];
  if (introText) descriptionParts.push(introText);
  if (age) descriptionParts.push(`Age: ${age}`);
  if (detectedKind === 'feat' && traits.length > 0) {
    for (const t of traits) {
      descriptionParts.push(`${t.name}: ${t.description}`);
    }
  }

  return {
    detectedKind,
    name,
    creatureType,
    size,
    speed,
    age,
    darkvision,
    traitCategoryLabel,
    featCategory: traitCategoryLabel ? inferFeatCategory(traitCategoryLabel) : undefined,
    traits,
    description: descriptionParts.join('\n\n').trim(),
    suggestedShorthand,
    modifiers: parsedCombined.modifiers,
    mechanicsSummary: [...allSummarySet],
  };
}
