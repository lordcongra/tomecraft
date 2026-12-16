import type {
  ActionEconomy,
  FeatCategory,
  Modifier,
  SpeciesSubTrait,
  SpeciesTraitCategory,
} from '@/types';
import {
  detectMechanicsFromProse,
  extractGrantedSpellsFromProse,
  stripMarkdownFormatting,
  type DetectedMechanics,
} from '@/utils/homebrewMarkdownMechanics';
import {
  detectTraitGroupCategory,
  inferCategoryFromTypeLabel,
  inferFeatCategory,
  mergeRawTrait,
  normalizeSize,
  slugifyId,
  type RawSubTrait,
  type RawTraitEntry,
} from '@/utils/homebrewMarkdownParserUtils';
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
  subTraits?: SpeciesSubTrait[];
  actionEconomy?: ActionEconomy;
  grantedSpells?: string[];
  traitTypeLabel?: string;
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
  let activeTrait: {
    name: string;
    category: SpeciesTraitCategory;
    fromHeading: boolean;
    lines: string[];
    rawLines: string[];
    subTraits: RawSubTrait[];
    traitTypeLabel?: string;
  } | null = null;
  const rawTraits: RawTraitEntry[] = [];
  const introLines: string[] = [];

  const pushOrMergeTrait = (incoming: RawTraitEntry) => {
    const match = rawTraits.find(
      (t) => t.name.toLowerCase() === incoming.name.toLowerCase(),
    );
    if (match) {
      mergeRawTrait(match, incoming);
    } else {
      rawTraits.push(incoming);
    }
  };

  const flushActiveTrait = () => {
    if (!activeTrait) return;
    const desc = activeTrait.lines.join(' ').trim();
    const rawDesc = activeTrait.rawLines.join('\n').trim();
    if (activeTrait.name) {
      pushOrMergeTrait({
        name: activeTrait.name,
        category: activeTrait.category,
        description: desc,
        rawDescription: rawDesc,
        subTraits: activeTrait.subTraits,
        grantedSpells: extractGrantedSpellsFromProse(rawDesc),
        traitTypeLabel: activeTrait.traitTypeLabel,
      });
    }
    activeTrait = null;
  };

  for (const rawLine of lines) {
    const unquoted = rawLine.replace(/^\s*(?:>\s*)+/, '');
    const trimmed = unquoted.trim();
    if (!trimmed) {
      if (activeTrait && !activeTrait.fromHeading && activeTrait.lines.length > 0) {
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
        activeTrait = {
          name: headingText,
          category: currentCategory,
          fromHeading: true,
          lines: [],
          rawLines: [],
          subTraits: [],
        };
        continue;
      }
    }

    const boldGroupMatch = /^\*{2,3}([^*]+?)\*{2,3}[.:]*$/.exec(trimmed);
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
      const key = metaMatch[1].toLowerCase();
      const val = metaMatch[2].trim();
      if (key === 'type' && activeTrait?.fromHeading) {
        activeTrait.traitTypeLabel = val;
        const inferredCat = inferCategoryFromTypeLabel(val);
        if (inferredCat) {
          activeTrait.category = inferredCat;
        }
        continue;
      }
      flushActiveTrait();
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
      const entryName = stripMarkdownFormatting(inlineTraitMatch[1]).replace(/[.:]+$/, '');
      const entryDesc = stripMarkdownFormatting(inlineTraitMatch[2]);
      if (activeTrait?.fromHeading) {
        activeTrait.subTraits.push({
          name: entryName,
          rawLines: [inlineTraitMatch[2].trim()],
        });
        continue;
      }
      flushActiveTrait();
      activeTrait = {
        name: entryName,
        category: currentCategory,
        fromHeading: false,
        lines: [entryDesc],
        rawLines: [inlineTraitMatch[2].trim()],
        subTraits: [],
      };
      continue;
    }

    const stubBulletMatch = /^[-*+]\s+(.+)$/.exec(trimmed);
    if (stubBulletMatch && !activeTrait && (hasTraitGroups || currentCategory !== 'general')) {
      const rawStub = stubBulletMatch[1].trim();
      const stubSpells = extractGrantedSpellsFromProse(rawStub);
      const stubName = stripMarkdownFormatting(rawStub.replace(/\s*\([^)]*\)\s*/g, ' ')).trim();
      if (stubName) {
        pushOrMergeTrait({
          name: stubName,
          category: currentCategory,
          description: '',
          rawDescription: '',
          subTraits: [],
          grantedSpells: stubSpells,
        });
        continue;
      }
    }

    if (activeTrait) {
      if (activeTrait.fromHeading && activeTrait.subTraits.length > 0) {
        const lastSub = activeTrait.subTraits[activeTrait.subTraits.length - 1];
        lastSub.rawLines.push(trimmed);
      } else {
        activeTrait.lines.push(stripMarkdownFormatting(trimmed));
        activeTrait.rawLines.push(trimmed);
      }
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
    const detected = detectMechanicsFromProse(t.rawDescription || t.description);
    if (detected.detectedDarkvision && !darkvision) {
      darkvision = detected.detectedDarkvision;
    }
    const parsed = parseModifierRules(detected.suggestedShorthand.join('\n'), {
      sourceId: id,
      sourceLabel: t.name,
    });
    const traitShorthand = new Set(detected.suggestedShorthand);
    const traitSummary = new Set(detected.mechanicsSummary);
    const traitSpells = new Set([...t.grantedSpells, ...(detected.grantedSpells ?? [])]);

    const subTraits: SpeciesSubTrait[] = t.subTraits.map((sub, subIdx) => {
      const subId = `${id}-sub-${subIdx}`;
      const subRaw = sub.rawLines.join('\n').trim();
      const subDesc = stripMarkdownFormatting(sub.rawLines.join(' ')).trim();
      const subDetected = detectMechanicsFromProse(subRaw);
      if (subDetected.detectedDarkvision && !darkvision) {
        darkvision = subDetected.detectedDarkvision;
      }
      const subParsed = parseModifierRules(subDetected.suggestedShorthand.join('\n'), {
        sourceId: subId,
        sourceLabel: `${t.name}: ${sub.name}`,
      });
      subDetected.suggestedShorthand.forEach((s) => traitShorthand.add(s));
      subDetected.mechanicsSummary.forEach((s) => traitSummary.add(s));
      subDetected.grantedSpells?.forEach((sp) => traitSpells.add(sp));
      return {
        id: subId,
        name: sub.name,
        description: subDesc,
        modifiers: subParsed.modifiers,
        ...(subDetected.actionEconomy ? { actionEconomy: subDetected.actionEconomy } : {}),
      };
    });

    traitShorthand.forEach((s) => allShorthandSet.add(s));
    traitSummary.forEach((s) => allSummarySet.add(s));

    return {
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
