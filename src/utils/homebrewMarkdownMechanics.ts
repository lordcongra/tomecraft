import type { ActionEconomy } from '@/types';
import { SKILL_ABILITY_MAP } from '@/utils/statResolver';

const ABILITY_NAME_TO_KEY: Record<string, string> = {
  strength: 'str',
  str: 'str',
  dexterity: 'dex',
  dex: 'dex',
  constitution: 'con',
  con: 'con',
  intelligence: 'int',
  int: 'int',
  wisdom: 'wis',
  wis: 'wis',
  charisma: 'cha',
  cha: 'cha',
};

const DAMAGE_TYPES = new Set([
  'acid',
  'bludgeoning',
  'cold',
  'fire',
  'force',
  'lightning',
  'necrotic',
  'piercing',
  'poison',
  'psychic',
  'radiant',
  'slashing',
  'thunder',
]);

const KNOWN_SKILLS = Object.keys(SKILL_ABILITY_MAP);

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

function normalizeSkillSlug(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s+checks?$/i, '')
    .replace(/\s+skill$/i, '')
    .replace(/^the\s+/i, '')
    .replace(/\s+/g, '-');
  return KNOWN_SKILLS.includes(cleaned) ? cleaned : null;
}

function splitListItems(raw: string): string[] {
  return raw
    .split(/,|\band\b|\bor\b/i)
    .map((part) => part.trim())
    .filter(Boolean);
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
  if (cleaned === 'spell attack' || cleaned === 'spell attack rolls' || cleaned === 'spell attack bonus') {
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
}

export function detectActionEconomyFromProse(prose: string): ActionEconomy | undefined {
  const clean = stripMarkdownFormatting(prose);
  if (/\b(?:as\s+a|use\s+(?:a|your)|take\s+a)\s+bonus\s+action\b/i.test(clean)) {
    return 'bonus-action';
  }
  if (/\b(?:as\s+a|use\s+(?:a|your))\s+reaction\b/i.test(clean)) {
    return 'reaction';
  }
  if (/\b(?:as\s+an|use\s+an)\s+action\b|\btake\s+the\s+[A-Za-z]+\s+action\b/i.test(clean)) {
    return 'action';
  }
  return undefined;
}

export function extractGrantedSpellsFromProse(prose: string): string[] {
  const spells = new Set<string>();
  const parenSpellRegex = /\(\*([A-Z][A-Za-z'\s-]+?)\*\)/g;
  for (const match of prose.matchAll(parenSpellRegex)) {
    const spellName = match[1].trim();
    if (spellName) spells.add(spellName);
  }
  const castSpellRegex = /\bcast\s+(?:the\s+)?\*([A-Z][A-Za-z'\s-]+?)\*/g;
  for (const match of prose.matchAll(castSpellRegex)) {
    const spellName = match[1].trim();
    if (spellName) spells.add(spellName);
  }
  return [...spells];
}

/**
 * Scan prose rules text for D&D 5e mechanical keywords and emit modifier shorthand lines.
 */
export function detectMechanicsFromProse(prose: string): DetectedMechanics {
  const shorthandSet = new Set<string>();
  const summarySet = new Set<string>();
  let detectedDarkvision: number | undefined;

  const cleanProse = stripMarkdownFormatting(prose);

  const resistanceRegex = /\bresistan(?:ce|t)\s+to\s+([a-z,\s]+?)(?:\s+damage|\.|;|,|\band\b\s+(?:you|your)|$)/gi;
  for (const match of cleanProse.matchAll(resistanceRegex)) {
    for (const part of splitListItems(match[1])) {
      const dmg = part.toLowerCase();
      if (DAMAGE_TYPES.has(dmg)) {
        shorthandSet.add(`resistance ${dmg}`);
        summarySet.add(`Resistance to ${dmg} damage`);
      }
    }
  }

  const immunityRegex = /\bimmun(?:e|ity)\s+to\s+([a-z,\s]+?)(?:\s+damage|\.|;|,|\band\b\s+(?:you|your)|$)/gi;
  for (const match of cleanProse.matchAll(immunityRegex)) {
    for (const part of splitListItems(match[1])) {
      const dmg = part.toLowerCase();
      if (DAMAGE_TYPES.has(dmg)) {
        shorthandSet.add(`immunity ${dmg}`);
        summarySet.add(`Immunity to ${dmg} damage`);
      }
    }
  }

  const advRegex = /\badvantage\s+on\s+([^.;]+?)(?:\.|;|,|\bwhen\b|\bwhile\b|\bagainst\b|$)/gi;
  for (const match of cleanProse.matchAll(advRegex)) {
    const targetPhrase = match[1].trim();
    if (/saving\s+throws?/i.test(targetPhrase)) {
      const abilitySaveMatch = /\b(strength|dexterity|constitution|intelligence|wisdom|charisma|str|dex|con|int|wis|cha)\b/i.exec(
        targetPhrase,
      );
      if (abilitySaveMatch) {
        const ab = ABILITY_NAME_TO_KEY[abilitySaveMatch[1].toLowerCase()];
        if (ab) {
          shorthandSet.add(`advantage save.${ab}`);
          summarySet.add(`Advantage on ${ab.toUpperCase()} saving throws`);
        }
      } else {
        shorthandSet.add('advantage all saves');
        summarySet.add('Advantage on saving throws');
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

  const dvMatch = /\bdarkvision\b[^.;\d]*(\d+)\s*(?:feet|ft\.?)/i.exec(cleanProse);
  if (dvMatch) {
    const range = Number.parseInt(dvMatch[1], 10);
    if (!Number.isNaN(range) && range > 0) {
      detectedDarkvision = range;
      summarySet.add(`Darkvision ${range} ft.`);
    }
  }

  if (/\b(?:learn|know)\s+one\s+cantrip\b|\bchoose\s+one\s+cantrip\b/i.test(cleanProse)) {
    summarySet.add('Grants 1 Cantrip');
  }
  if (/\bcast\s+(?:it|this\s+spell|that\s+spell|[a-z\s]+?)\s+once\b[^.]*\blong\s+rest\b/i.test(cleanProse)) {
    summarySet.add('Innate Spellcasting (1/Long Rest)');
  }

  const profRegex = /\bproficiency\s+(?:in|with)\s+(?:the\s+)?([^.;]+?)(?:\s+skills?|\.|;|$)/gi;
  for (const match of cleanProse.matchAll(profRegex)) {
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
    for (const part of splitListItems(match[1])) {
      const slug = normalizeSkillSlug(part);
      if (slug) {
        shorthandSet.add(`expertise ${slug}`);
        summarySet.add(`Expertise in ${slug.replace(/-/g, ' ')}`);
      }
    }
  }

  const bonusRegex = /([+-]\d+)\s+(?:bonus\s+)?to\s+(?:your\s+)?([a-z\s]+?)(?:\.|;|,|\band\b|\bwhile\b|\bwhen\b|\buntil\b|\bfor\b|$)/gi;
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

  const grantedSpells = extractGrantedSpellsFromProse(prose);
  for (const spell of grantedSpells) {
    summarySet.add(`Granted Spell: ${spell}`);
  }

  return {
    suggestedShorthand: [...shorthandSet],
    mechanicsSummary: [...summarySet],
    detectedDarkvision,
    ...(actionEconomy ? { actionEconomy } : {}),
    ...(grantedSpells.length > 0 ? { grantedSpells } : {}),
  };
}
