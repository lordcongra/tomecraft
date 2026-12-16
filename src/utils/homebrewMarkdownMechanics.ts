import type {
  ActionEconomy,
  TraitChoiceGrant,
  TraitResourceGrant,
  TraitSenses,
  TraitSpeeds,
  TraitSpellGrant,
} from '@/types';
import {
  ABILITY_NAME_TO_KEY,
  DAMAGE_TYPES,
  extractChoicesFromProse,
  extractResourceFromProse,
  extractSensesSpeedsAndType,
  normalizeSkillSlug,
  parseWordCount,
  splitListItems,
} from '@/utils/homebrewMarkdownMechanicsUtils';
import { extractSpellGrantsFromProse } from '@/utils/homebrewMarkdownSpellUtils';

export function stripMarkdownFormatting(text: string): string {
  return text
    .replace(/\*\*\*(.+?)\*\*\*/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/_(.+?)_/g, '$1')
    .replace(/`(.+?)`/g, '$1')
    .trim();
}

function resolveStatTargetFromProse(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase().replace(/\.$/, '');
  if (cleaned === 'ac' || cleaned === 'armor class') return 'ac';
  if (cleaned === 'initiative' || cleaned === 'initiative rolls') return 'initiative';
  if (cleaned === 'speed' || cleaned === 'walking speed' || cleaned === 'walk speed') {
    return 'speed.walk';
  }
  if (cleaned === 'flying speed' || cleaned === 'fly speed') return 'speed.fly';
  if (cleaned === 'swimming speed' || cleaned === 'swim speed') return 'speed.swim';
  if (cleaned === 'climbing speed' || cleaned === 'climb speed') return 'speed.climb';
  if (cleaned === 'hp' || cleaned === 'max hp' || cleaned === 'hit points') return 'maxHp';
  if (cleaned === 'spell save dc') return 'spellSaveDc';
  if (
    cleaned === 'spell attack' ||
    cleaned === 'spell attack rolls' ||
    cleaned === 'spell attack bonus'
  ) {
    return 'spellAttackBonus';
  }
  if (cleaned === 'attack' || cleaned === 'attack rolls' || cleaned === 'attack bonus') {
    return 'attackBonus';
  }
  if (cleaned === 'damage' || cleaned === 'damage rolls' || cleaned === 'damage bonus') {
    return 'damageBonus';
  }
  if (cleaned === 'saving throws' || cleaned === 'all saving throws' || cleaned === 'saves') {
    return 'all saves';
  }

  const saveMatch = /^([a-z]+)\s+saving\s+throws?$|^([a-z]+)\s+saves?$/i.exec(cleaned);
  if (saveMatch) {
    const ab = ABILITY_NAME_TO_KEY[(saveMatch[1] ?? saveMatch[2]).toLowerCase()];
    if (ab) return `save.${ab}`;
  }

  const skillSlug = normalizeSkillSlug(cleaned);
  if (skillSlug) return `skill.${skillSlug}`;

  const abilityKey = ABILITY_NAME_TO_KEY[cleaned];
  if (abilityKey) return `ability.${abilityKey}`;

  return null;
}

export interface DetectedMechanics {
  suggestedShorthand: string[];
  mechanicsSummary: string[];
  detectedDarkvision?: number;
  actionEconomy?: ActionEconomy;
  grantedSpells?: string[];
  spellGrants?: TraitSpellGrant[];
  choices?: TraitChoiceGrant[];
  resource?: TraitResourceGrant;
  creatureTypeOverride?: string;
  senses?: TraitSenses;
  speeds?: TraitSpeeds;
  repeatable?: boolean;
}

export function detectActionEconomyFromProse(prose: string): ActionEconomy | undefined {
  const clean = stripMarkdownFormatting(prose);
  if (/\b(?:as\s+a|use\s+(?:a|your)|take\s+a)\s+bonus\s+action\b/i.test(clean)) {
    return 'bonus-action';
  }
  if (/\b(?:as\s+a|use\s+(?:a|your))\s+reaction\b/i.test(clean)) {
    return 'reaction';
  }
  if (/\b(?:as\s+an|use\s+an)\s+action\b/i.test(clean)) {
    return 'action';
  }
  if (
    /\btake\s+the\s+[A-Za-z]+\s+action\b/i.test(clean) &&
    !/\btake\s+the\s+[A-Za-z]+\s+action\s+(?:even\s+(?:when|if|while)|when\s+you\s+have|while\s+you\s+have)\b/i.test(
      clean,
    )
  ) {
    return 'action';
  }
  return undefined;
}

export function extractGrantedSpellsFromProse(prose: string): string[] {
  const cleanProse = stripMarkdownFormatting(prose);
  return extractSpellGrantsFromProse(prose, cleanProse).grantedSpells;
}

/**
 * Scan prose rules text for D&D 5e mechanical keywords and emit modifier shorthand lines
 * along with structured 2024 mechanics (spell grants, choices, resources, senses, speeds).
 */
export function detectMechanicsFromProse(prose: string): DetectedMechanics {
  const shorthandSet = new Set<string>();
  const summarySet = new Set<string>();
  const cleanProse = stripMarkdownFormatting(prose);

  const resistanceRegex =
    /\bresistan(?:ce|t)\s+to\s+([a-z,\s]+?)(?:\s+damage|\.|;|,|\band\b\s+(?:you|your)|$)/gi;
  for (const match of cleanProse.matchAll(resistanceRegex)) {
    for (const part of splitListItems(match[1])) {
      const dmg = part.toLowerCase();
      if (DAMAGE_TYPES.has(dmg)) {
        shorthandSet.add(`resistance ${dmg}`);
        summarySet.add(`Resistance to ${dmg} damage`);
      }
    }
  }

  const immunityRegex =
    /\bimmun(?:e|ity)\s+to\s+([a-z,\s]+?)(?:\s+damage|\.|;|,|\band\b\s+(?:you|your)|$)/gi;
  for (const match of cleanProse.matchAll(immunityRegex)) {
    for (const part of splitListItems(match[1])) {
      const dmg = part.toLowerCase();
      if (DAMAGE_TYPES.has(dmg)) {
        shorthandSet.add(`immunity ${dmg}`);
        summarySet.add(`Immunity to ${dmg} damage`);
      }
    }
  }

  const advRegex =
    /\badvantage\s+on\s+([^.;]+?)(?:\s+(against\s+[^.;,]+))?(?:\.|;|,|\bwhen\b|\bwhile\b|$)/gi;
  for (const match of cleanProse.matchAll(advRegex)) {
    const rawTarget = match[1].trim();
    const againstSplit = /^(.*?)\s+(against\s+.+)$/i.exec(rawTarget);
    const targetPhrase = againstSplit ? againstSplit[1].trim() : rawTarget;
    const againstClause = (match[2] ?? againstSplit?.[2])?.trim();

    if (/saving\s+throws?/i.test(targetPhrase)) {
      if (/\b(?:using|with|made\s+with)\s+(?:that|the\s+chosen)\s+ability\b/i.test(targetPhrase)) {
        continue;
      }
      const abilitySaveMatch =
        /\b(strength|dexterity|constitution|intelligence|wisdom|charisma|str|dex|con|int|wis|cha)\b/i.exec(
          targetPhrase,
        );
      if (abilitySaveMatch) {
        const ab = ABILITY_NAME_TO_KEY[abilitySaveMatch[1].toLowerCase()];
        if (ab) {
          shorthandSet.add(`advantage save.${ab}`);
          summarySet.add(
            againstClause
              ? `Advantage on ${ab.toUpperCase()} saving throws ${againstClause}`
              : `Advantage on ${ab.toUpperCase()} saving throws`,
          );
        }
      } else {
        shorthandSet.add('advantage all saves');
        summarySet.add(
          againstClause
            ? `Advantage on saving throws ${againstClause}`
            : 'Advantage on saving throws',
        );
      }
      continue;
    }

    if (/\binitiative\b/i.test(targetPhrase)) {
      shorthandSet.add('advantage initiative');
      summarySet.add('Advantage on Initiative');
      continue;
    }

    for (const part of splitListItems(targetPhrase)) {
      const skillSlug = normalizeSkillSlug(part);
      if (skillSlug) {
        shorthandSet.add(`advantage skill.${skillSlug}`);
        summarySet.add(`Advantage on ${skillSlug.replace(/-/g, ' ')}`);
      }
    }
  }

  const profRegex = /\bproficiency\s+(?:in|with)\s+(?:the\s+)?([^.;]+?)(?:\s+skills?|\.|;|$)/gi;
  for (const match of cleanProse.matchAll(profRegex)) {
    if (/\bof\s+your\s+choice\b|\bfollowing\s+skills?\b/i.test(match[1])) continue;
    for (const part of splitListItems(match[1])) {
      const slug = normalizeSkillSlug(part);
      if (slug) {
        shorthandSet.add(`proficiency ${slug}`);
        summarySet.add(`Proficiency in ${slug.replace(/-/g, ' ')}`);
      }
    }
  }

  const expRegex = /\bexpertise\s+(?:in|with)\s+(?:the\s+)?([^.;]+?)(?:\s+skills?|\.|;|$)/gi;
  for (const match of cleanProse.matchAll(expRegex)) {
    if (/\bof\s+your\s+choice\b|\bfollowing\s+skills?\b/i.test(match[1])) continue;
    for (const part of splitListItems(match[1])) {
      const slug = normalizeSkillSlug(part);
      if (slug) {
        shorthandSet.add(`expertise ${slug}`);
        summarySet.add(`Expertise in ${slug.replace(/-/g, ' ')}`);
      }
    }
  }

  const bonusRegex =
    /([+-]\d+)\s+(?:bonus\s+)?to\s+(?:your\s+)?([a-z\s]+?)(?:\.|;|,|\band\b|\bwhile\b|\bwhen\b|\buntil\b|\bfor\b|$)/gi;
  for (const match of cleanProse.matchAll(bonusRegex)) {
    const val = Number.parseInt(match[1], 10);
    const target = resolveStatTargetFromProse(match[2]);
    if (!Number.isNaN(val) && target) {
      const signed = val >= 0 ? `+${val}` : `${val}`;
      shorthandSet.add(`${signed} ${target}`);
      summarySet.add(`${signed} to ${target}`);
    }
  }

  const actionEconomy = detectActionEconomyFromProse(prose);
  if (actionEconomy === 'bonus-action') {
    summarySet.add('Action Economy: Bonus Action');
  } else if (actionEconomy === 'reaction') {
    summarySet.add('Action Economy: Reaction');
  } else if (actionEconomy === 'action') {
    summarySet.add('Action Economy: Action');
  }

  const spellResult = extractSpellGrantsFromProse(prose, cleanProse);
  for (const spell of spellResult.grantedSpells) {
    summarySet.add(`Granted Spell: ${spell}`);
  }
  for (const sum of spellResult.summaries) {
    summarySet.add(sum);
  }

  const choiceResult = extractChoicesFromProse(cleanProse);
  for (const sum of choiceResult.summaries) {
    summarySet.add(sum);
  }

  const resourceResult = extractResourceFromProse(cleanProse);
  if (resourceResult.summary) {
    summarySet.add(resourceResult.summary);
  }

  const envResult = extractSensesSpeedsAndType(cleanProse);
  for (const sh of envResult.shorthand) {
    shorthandSet.add(sh);
  }
  for (const sum of envResult.summaries) {
    summarySet.add(sum);
  }

  const detectedDarkvision = envResult.senses?.darkvision;

  return {
    suggestedShorthand: [...shorthandSet],
    mechanicsSummary: [...summarySet],
    detectedDarkvision,
    ...(actionEconomy ? { actionEconomy } : {}),
    ...(spellResult.grantedSpells.length > 0
      ? { grantedSpells: spellResult.grantedSpells }
      : {}),
    ...(spellResult.spellGrants.length > 0 ? { spellGrants: spellResult.spellGrants } : {}),
    ...(choiceResult.choices.length > 0 ? { choices: choiceResult.choices } : {}),
    ...(resourceResult.resource ? { resource: resourceResult.resource } : {}),
    ...(envResult.creatureTypeOverride
      ? { creatureTypeOverride: envResult.creatureTypeOverride }
      : {}),
    ...(envResult.senses ? { senses: envResult.senses } : {}),
    ...(envResult.speeds ? { speeds: envResult.speeds } : {}),
    ...(envResult.repeatable ? { repeatable: envResult.repeatable } : {}),
  };
}

/**
 * Detect whether a sub-trait's prose gates its mechanics behind taking the parent trait
 * multiple times (e.g. "If you take this trait twice..." -> 2).
 */
export function detectSubTraitUnlockRank(cleanProse: string): number | undefined {
  if (/\b(?:if\s+you\s+)?(?:take|choose)\s+this\s+trait\s+(?:twice|a\s+second\s+time)\b/i.test(cleanProse)) {
    return 2;
  }
  const timesMatch =
    /\b(?:if\s+you\s+)?(?:take|choose)\s+this\s+trait\s+(two|three|four|five|six|\d+)\s+times\b/i.exec(cleanProse);
  if (timesMatch) {
    const count = parseWordCount(timesMatch[1]);
    return count >= 2 ? count : undefined;
  }
  if (/\b(?:if\s+you\s+)?(?:take|choose)\s+this\s+trait\s+(?:multiple\s+times|more\s+than\s+once)\b/i.test(cleanProse)) {
    return 2;
  }
  return undefined;
}
