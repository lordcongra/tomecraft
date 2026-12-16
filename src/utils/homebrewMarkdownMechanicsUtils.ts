import type {
  AbilityKey,
  TraitChoiceGrant,
  TraitResourceGrant,
  TraitSenses,
  TraitSpeeds,
} from '@/types';
import { SKILL_ABILITY_MAP } from '@/utils/statResolver';

export const ABILITY_NAME_TO_KEY: Record<string, AbilityKey> = {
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

export const DAMAGE_TYPES = new Set([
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

const CREATURE_TYPES = [
  'Aberration',
  'Beast',
  'Celestial',
  'Construct',
  'Dragon',
  'Elemental',
  'Fey',
  'Fiend',
  'Giant',
  'Humanoid',
  'Monstrosity',
  'Ooze',
  'Plant',
  'Undead',
];

const WORD_COUNTS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
};

const KNOWN_SKILLS = Object.keys(SKILL_ABILITY_MAP);

export function parseWordCount(raw?: string): number {
  if (!raw) return 1;
  const lower = raw.trim().toLowerCase();
  if (lower in WORD_COUNTS) return WORD_COUNTS[lower];
  const parsed = Number.parseInt(lower, 10);
  return Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
}

export function normalizeSkillSlug(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s+checks?$/i, '')
    .replace(/\s+skill$/i, '')
    .replace(/^the\s+/i, '')
    .replace(/\s+/g, '-');
  return KNOWN_SKILLS.includes(cleaned) ? cleaned : null;
}

export function splitListItems(raw: string): string[] {
  return raw
    .split(/,|\band\b|\bor\b/i)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function extractChoicesFromProse(cleanProse: string): {
  choices: TraitChoiceGrant[];
  summaries: string[];
} {
  const choices: TraitChoiceGrant[] = [];
  const summaries = new Set<string>();

  const saveAdvMatch =
    /\badvantage\s+on\s+saving\s+throws?\s+(?:using|with|made\s+with)\s+(?:that|the\s+chosen)\s+ability(?:\s+score)?(?:\s+(against\s+[^.;,]+))?/i.exec(
      cleanProse,
    );
  const saveAdvNotes = saveAdvMatch?.[1]?.trim();

  const abilityColonMatch = /\bchoose\s+an\s+ability\s+score\s*:\s*([^.;]+)/i.exec(cleanProse);
  if (abilityColonMatch) {
    const options = splitListItems(abilityColonMatch[1])
      .map((item) => ABILITY_NAME_TO_KEY[item.toLowerCase()])
      .filter((k): k is AbilityKey => Boolean(k));
    choices.push({
      kind: saveAdvMatch ? 'save-advantage' : 'ability',
      count: 1,
      ...(options.length > 0 ? { options } : {}),
      ...(saveAdvNotes ? { notes: saveAdvNotes } : {}),
    });
    summaries.add(saveAdvMatch ? 'Choice: 1 Save Advantage' : 'Choice: 1 Ability Score');
  } else if (saveAdvMatch && /\bchoose\s+(?:one|an)\s+ability\s+score\b/i.test(cleanProse)) {
    choices.push({
      kind: 'save-advantage',
      count: 1,
      ...(saveAdvNotes ? { notes: saveAdvNotes } : {}),
    });
    summaries.add('Choice: 1 Save Advantage');
  } else if (
    /\b(?:increase|choose)\s+(?:one|an)\s+ability\s+score\s+of\s+your\s+choice\b/i.test(cleanProse)
  ) {
    choices.push({ kind: 'ability', count: 1 });
    summaries.add('Choice: 1 Ability Score');
  }

  const skillChoiceRegex =
    /\b(proficiency|expertise)\s+in\s+(one|two|three|\d+)\s+(?:additional\s+)?skills?\s+of\s+your\s+choice\b/gi;
  for (const m of cleanProse.matchAll(skillChoiceRegex)) {
    const tier = m[1].toLowerCase() === 'expertise' ? 'expertise' : 'proficiency';
    const count = parseWordCount(m[2]);
    choices.push({ kind: 'skill', count, proficiencyLevel: tier });
    summaries.add(`Choice: ${count} Skill${count > 1 ? 's' : ''} (${tier})`);
  }

  const skillListChoice =
    /\b(proficiency|expertise)\s+in\s+(one|two|three|\d+)\s+of\s+the\s+following\s+skills?\s*:\s*([^.;]+)/gi;
  for (const m of cleanProse.matchAll(skillListChoice)) {
    const tier = m[1].toLowerCase() === 'expertise' ? 'expertise' : 'proficiency';
    const count = parseWordCount(m[2]);
    const options = splitListItems(m[3])
      .map((s) => normalizeSkillSlug(s))
      .filter((s): s is string => Boolean(s));
    choices.push({
      kind: 'skill',
      count,
      proficiencyLevel: tier,
      ...(options.length > 0 ? { options } : {}),
    });
    summaries.add(`Choice: ${count} Skill${count > 1 ? 's' : ''} (${tier})`);
  }

  const toolMatch =
    /\bproficiency\s+with\s+(one|two|three|\d+|a|an)?\s*(?:type\s+of\s+)?(?:artisan's\s+)?tools?\s+of\s+your\s+choice\b/i.exec(
      cleanProse,
    );
  if (toolMatch) {
    const count = parseWordCount(toolMatch[1]);
    choices.push({ kind: 'tool', count, proficiencyLevel: 'proficiency' });
    summaries.add(`Choice: ${count} Tool${count > 1 ? 's' : ''}`);
  }

  const langMatch =
    /\b(?:learn|know|speak)\s+(one|two|three|\d+)\s+(?:additional\s+)?languages?\s+of\s+your\s+choice\b/i.exec(
      cleanProse,
    );
  if (langMatch) {
    const count = parseWordCount(langMatch[1]);
    choices.push({ kind: 'language', count });
    summaries.add(`Choice: ${count} Language${count > 1 ? 's' : ''}`);
  }

  const dmgListMatch =
    /\bchoose\s+(?:one|a)\s+of\s+the\s+following\s+damage\s+types?\s*:\s*([^.;]+)/i.exec(cleanProse);
  if (dmgListMatch) {
    const options = splitListItems(dmgListMatch[1])
      .map((d) => d.toLowerCase())
      .filter((d) => DAMAGE_TYPES.has(d));
    choices.push({
      kind: 'damage-type',
      count: 1,
      ...(options.length > 0 ? { options } : {}),
    });
    summaries.add('Choice: 1 Damage Type');
  } else if (/\bchoose\s+(?:a|one)\s+damage\s+type\b/i.test(cleanProse)) {
    choices.push({ kind: 'damage-type', count: 1 });
    summaries.add('Choice: 1 Damage Type');
  }

  const spellChoiceMatch =
    /\b(?:learn|know|choose)\s+(one|two|three|\d+|a)\s+(?:[A-Za-z]+\s+)?(?:cantrip|(?:\d+(?:st|nd|rd|th)-level\s+)?spell)s?\s+of\s+your\s+choice\b/i.exec(
      cleanProse,
    );
  if (spellChoiceMatch) {
    const count = parseWordCount(spellChoiceMatch[1]);
    choices.push({ kind: 'spell', count });
    summaries.add(`Choice: ${count} Spell${count > 1 ? 's' : ''}`);
  }

  return { choices, summaries: [...summaries] };
}

export function extractResourceFromProse(cleanProse: string): {
  resource?: TraitResourceGrant;
  summary?: string;
} {
  const recharge: 'short' | 'long' | undefined =
    /\bshort\s+or\s+long\s+rest\b|\bshort\s+rest\b/i.test(cleanProse)
      ? 'short'
      : /\blong\s+rest\b/i.test(cleanProse)
        ? 'long'
        : undefined;

  if (!recharge) return {};

  let usesFormula: TraitResourceGrant['usesFormula'] | undefined;
  let ability: AbilityKey | undefined;

  if (/\btwice\s+your\s+proficiency\s+bonus\b/i.test(cleanProse)) {
    usesFormula = '2x-pb';
  } else if (/\bequal\s+to\s+your\s+proficiency\s+bonus\b/i.test(cleanProse)) {
    usesFormula = 'pb';
  } else {
    const abModMatch =
      /\bequal\s+to\s+your\s+(strength|dexterity|constitution|intelligence|wisdom|charisma)\s+modifier\b/i.exec(
        cleanProse,
      );
    if (abModMatch) {
      usesFormula = 'ability-mod';
      ability = ABILITY_NAME_TO_KEY[abModMatch[1].toLowerCase()];
    } else if (
      /\buse\s+(?:this\s+trait|this\s+feature|it)\s+once\b/i.test(cleanProse) ||
      /\bregain\s+(?:the\s+)?use\s+of\s+(?:this\s+trait|this\s+feature|it)\b/i.test(cleanProse)
    ) {
      usesFormula = '1';
    }
  }

  if (!usesFormula) return {};

  const resource: TraitResourceGrant = {
    usesFormula,
    recharge,
    ...(ability ? { ability } : {}),
  };
  const label =
    usesFormula === '2x-pb'
      ? '2x PB uses'
      : usesFormula === 'pb'
        ? 'PB uses'
        : usesFormula === 'ability-mod'
          ? `${(ability ?? 'MOD').toUpperCase()} mod uses`
          : '1 use';
  const restLabel = recharge === 'short' ? 'Short or Long Rest' : 'Long Rest';
  return { resource, summary: `Resource: ${label} / ${restLabel}` };
}

export function extractSensesSpeedsAndType(cleanProse: string): {
  creatureTypeOverride?: string;
  senses?: TraitSenses;
  speeds?: TraitSpeeds;
  repeatable?: boolean;
  shorthand: string[];
  summaries: string[];
} {
  let creatureTypeOverride: string | undefined;
  const senses: TraitSenses = {};
  const speeds: TraitSpeeds = {};
  let repeatable: boolean | undefined;
  const shorthand: string[] = [];
  const summaries: string[] = [];

  const typeRegex = new RegExp(
    `\\b(?:you\\s+are\\s+(?:a|an)\\s+|your\\s+creature\\s+type\\s+is\\s+|counted\\s+as\\s+(?:a|an)\\s+)(${CREATURE_TYPES.join('|')})\\b`,
    'i',
  );
  const typeMatch = typeRegex.exec(cleanProse);
  if (typeMatch) {
    const matched = typeMatch[1];
    creatureTypeOverride = matched.charAt(0).toUpperCase() + matched.slice(1).toLowerCase();
    summaries.push(`Creature Type: ${creatureTypeOverride}`);
  }

  const dvMatch = /\bdarkvision\b[^.;\d]*(\d+)\s*(?:feet|ft\.?)/i.exec(cleanProse);
  if (dvMatch) {
    const range = Number.parseInt(dvMatch[1], 10);
    if (!Number.isNaN(range) && range > 0) {
      senses.darkvision = range;
      summaries.push(`Darkvision ${range} ft.`);
    }
  }
  const bsMatch = /\bblindsight\b[^.;\d]*(\d+)\s*(?:feet|ft\.?)/i.exec(cleanProse);
  if (bsMatch) {
    const range = Number.parseInt(bsMatch[1], 10);
    if (!Number.isNaN(range) && range > 0) {
      senses.blindsight = range;
      summaries.push(`Blindsight ${range} ft.`);
    }
  }
  const tsMatch = /\btremorsense\b[^.;\d]*(\d+)\s*(?:feet|ft\.?)/i.exec(cleanProse);
  if (tsMatch) {
    const range = Number.parseInt(tsMatch[1], 10);
    if (!Number.isNaN(range) && range > 0) {
      senses.tremorsense = range;
      summaries.push(`Tremorsense ${range} ft.`);
    }
  }

  const flyMatch = /\bfly(?:ing)?\s+speed\s+of\s+(\d+)\s*(?:feet|ft\.?)/i.exec(cleanProse);
  if (flyMatch) {
    const val = Number.parseInt(flyMatch[1], 10);
    if (!Number.isNaN(val) && val > 0) {
      speeds.fly = val;
      summaries.push(`Fly Speed: ${val} ft.`);
    }
  }
  const swimMatch = /\bswim(?:ming)?\s+speed\s+of\s+(\d+)\s*(?:feet|ft\.?)/i.exec(cleanProse);
  if (swimMatch) {
    const val = Number.parseInt(swimMatch[1], 10);
    if (!Number.isNaN(val) && val > 0) {
      speeds.swim = val;
      summaries.push(`Swim Speed: ${val} ft.`);
    }
  }
  const climbMatch = /\bclimb(?:ing)?\s+speed\s+of\s+(\d+)\s*(?:feet|ft\.?)/i.exec(cleanProse);
  if (climbMatch) {
    const val = Number.parseInt(climbMatch[1], 10);
    if (!Number.isNaN(val) && val > 0) {
      speeds.climb = val;
      summaries.push(`Climb Speed: ${val} ft.`);
    }
  }

  const speedReduceMatch =
    /\b(?:reduce\s+your\s+speed\s+by|your\s+speed\s+(?:is\s+reduced|decreases)\s+by)\s+(\d+)\s*(?:feet|ft\.?)/i.exec(
      cleanProse,
    );
  if (speedReduceMatch) {
    const delta = Number.parseInt(speedReduceMatch[1], 10);
    if (!Number.isNaN(delta) && delta > 0) {
      speeds.walkDelta = -delta;
      shorthand.push(`-${delta} speed.walk`);
      summaries.push(`-${delta} ft. Walking Speed`);
    }
  } else {
    const speedIncMatch =
      /\b(?:increase\s+your\s+speed\s+by|your\s+speed\s+increases\s+by)\s+(\d+)\s*(?:feet|ft\.?)/i.exec(
        cleanProse,
      );
    if (speedIncMatch) {
      const delta = Number.parseInt(speedIncMatch[1], 10);
      if (!Number.isNaN(delta) && delta > 0) {
        speeds.walkDelta = delta;
        shorthand.push(`+${delta} speed.walk`);
        summaries.push(`+${delta} ft. Walking Speed`);
      }
    }
  }

  if (
    /\b(?:take|choose)\s+this\s+trait\s+(?:twice|more\s+than\s+once|multiple\s+times)\b|\bcan\s+be\s+taken\s+multiple\s+times\b/i.test(
      cleanProse,
    )
  ) {
    repeatable = true;
    summaries.push('Repeatable Trait');
  }

  return {
    ...(creatureTypeOverride ? { creatureTypeOverride } : {}),
    ...(Object.keys(senses).length > 0 ? { senses } : {}),
    ...(Object.keys(speeds).length > 0 ? { speeds } : {}),
    ...(repeatable ? { repeatable } : {}),
    shorthand,
    summaries,
  };
}
