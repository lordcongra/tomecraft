import type { SpellcastingAbilityRule, TraitSpellGrant } from '@/types';
import {
  ABILITY_NAME_TO_KEY,
  parseWordCount,
  splitListItems,
} from '@/utils/homebrewMarkdownMechanicsUtils';

const SPELL_SCHOOLS = new Set([
  'abjuration',
  'conjuration',
  'divination',
  'enchantment',
  'evocation',
  'illusion',
  'necromancy',
  'transmutation',
]);

const CLASS_SPELL_LISTS = [
  'Wizard',
  'Cleric',
  'Druid',
  'Bard',
  'Sorcerer',
  'Warlock',
  'Paladin',
  'Ranger',
];

export function detectAbilitySpellListMap(
  cleanProse: string,
): Partial<Record<'int' | 'wis' | 'cha', string[]>> | undefined {
  const map: Partial<Record<'int' | 'wis' | 'cha', string[]>> = {};
  const clauseRegex = /\b(intelligence|wisdom|charisma)\s+for\s+([A-Za-z,\s]+?)\s+spells?\b/gi;

  for (const match of cleanProse.matchAll(clauseRegex)) {
    const abilityKey = ABILITY_NAME_TO_KEY[match[1].toLowerCase()];
    if (abilityKey !== 'int' && abilityKey !== 'wis' && abilityKey !== 'cha') continue;

    const lists = splitListItems(match[2])
      .map((item) =>
        CLASS_SPELL_LISTS.find((cls) => cls.toLowerCase() === item.trim().toLowerCase()),
      )
      .filter((cls): cls is string => Boolean(cls));

    if (lists.length > 0) {
      map[abilityKey] = [...new Set([...(map[abilityKey] ?? []), ...lists])];
    }
  }

  return Object.keys(map).length > 0 ? map : undefined;
}

export function detectSpellcastingAbilityRule(
  cleanProse: string,
): SpellcastingAbilityRule | undefined {
  const abilitySpellListMap = detectAbilitySpellListMap(cleanProse);
  if (abilitySpellListMap) {
    const keys = Object.keys(abilitySpellListMap) as Array<'int' | 'wis' | 'cha'>;
    if (keys.length >= 2) return 'choice';
    if (keys.length === 1) return keys[0];
  }
  if (
    /\bintelligence,\s*wisdom,\s*or\s*charisma\b/i.test(cleanProse) ||
    /\bchoose\s+(?:intelligence,\s*wisdom,\s*or\s*charisma)\b/i.test(cleanProse)
  ) {
    return 'choice';
  }
  if (
    /\bsame\s+spellcasting\s+ability\s+as\s+that\s+class\b/i.test(cleanProse) ||
    /\bclass(?:'s|s)?\s+spellcasting\s+ability\b/i.test(cleanProse)
  ) {
    return 'class-tied';
  }
  const singleAbilityMatch =
    /\b(intelligence|wisdom|charisma)\s+is\s+your\s+spellcasting\s+ability\b/i.exec(cleanProse) ??
    /\bspellcasting\s+ability\s+(?:for\s+(?:it|these\s+spells|this\s+spell)\s+)?is\s+(intelligence|wisdom|charisma)\b/i.exec(
      cleanProse,
    );
  if (singleAbilityMatch) {
    const key = ABILITY_NAME_TO_KEY[singleAbilityMatch[1].toLowerCase()];
    if (key === 'int' || key === 'wis' || key === 'cha') return key;
  }
  return undefined;
}

function detectSentenceUnlockLevel(sentence: string): number | undefined {
  const lvlMatch =
    /\b(?:at|starting\s+at|when\s+you\s+reach)\s+(?:(\d+)(?:st|nd|rd|th)\s+level|level\s+(\d+))\b/i.exec(
      sentence,
    );
  if (!lvlMatch) return undefined;
  const raw = lvlMatch[1] ?? lvlMatch[2];
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}

function detectSentenceCastFrequency(
  sentence: string,
): TraitSpellGrant['castFrequency'] | undefined {
  if (/\bat\s+will\b/i.test(sentence)) return 'at-will';
  if (/\bonce\b[^.]*\bshort\s+or\s+long\s+rest\b|\bonce\s+per\s+short\s+rest\b/i.test(sentence)) {
    return '1/Short Rest';
  }
  if (/\bonce\b[^.]*\blong\s+rest\b|\bonce\s+per\s+long\s+rest\b/i.test(sentence)) {
    return '1/Long Rest';
  }
  return undefined;
}

function detectSpellListFromClause(clause: string): string | undefined {
  if (/\bfrom\s+any\s+(?:class(?:'s)?\s+)?spell\s+list\b/i.test(clause)) {
    return 'any';
  }
  for (const cls of CLASS_SPELL_LISTS) {
    const clsRegex = new RegExp(`\\bfrom\\s+the\\s+${cls}\\s+spell\\s+list\\b`, 'i');
    if (clsRegex.test(clause)) return cls;
    const clsAdjRegex = new RegExp(`\\b${cls}\\s+(?:cantrip|spell)\\b`, 'i');
    if (clsAdjRegex.test(clause)) return cls;
  }
  const subclassMatches = [
    ...clause.matchAll(
      /\bfrom\s+(?:the|your)\s+([A-Z][A-Za-z'\s-]+?)\s+(?:expanded\s+)?spell\s+list\b/g,
    ),
  ];
  if (subclassMatches.length > 0) {
    const raw = subclassMatches[subclassMatches.length - 1][1].trim();
    const afterLastFrom = raw.split(/\bfrom\s+(?:the|your)\s+/i).pop()?.trim();
    return afterLastFrom || raw;
  }
  return undefined;
}

function detectSchoolsFromClause(clause: string): string[] {
  const found = new Set<string>();
  const schoolClause = /\bfrom\s+the\s+([a-z,\s]+?)\s+schools?\b/gi;
  for (const m of clause.matchAll(schoolClause)) {
    for (const part of splitListItems(m[1])) {
      const lower = part.toLowerCase();
      if (SPELL_SCHOOLS.has(lower)) found.add(lower);
    }
  }
  const adjSchool =
    /\b(?:level\s*\d+|\d+(?:st|nd|rd|th)-level|cantrip)\s+([a-z]+)\s+spell\b/gi;
  for (const m of clause.matchAll(adjSchool)) {
    const lower = m[1].toLowerCase();
    if (SPELL_SCHOOLS.has(lower)) found.add(lower);
  }
  return [...found];
}

export function extractSpellGrantsFromProse(
  rawProse: string,
  cleanProse: string,
): {
  spellGrants: TraitSpellGrant[];
  grantedSpells: string[];
  summaries: string[];
} {
  const spellGrants: TraitSpellGrant[] = [];
  const grantedSpells = new Set<string>();
  const summaries = new Set<string>();
  const abilityRule = detectSpellcastingAbilityRule(cleanProse);
  const abilitySpellListMap = detectAbilitySpellListMap(cleanProse);

  if (abilityRule === 'choice') {
    summaries.add('Spellcasting Ability: INT/WIS/CHA (Choice)');
  } else if (abilityRule === 'class-tied') {
    summaries.add('Spellcasting Ability: Class-tied');
  } else if (abilityRule) {
    summaries.add(`Spellcasting Ability: ${abilityRule.toUpperCase()}`);
  }

  const rawSentences = rawProse.split(/(?<=[.!?])\s+|\n+/).filter(Boolean);
  for (const rawSent of rawSentences) {
    const cleanSent = rawSent.replace(/\*\*|__|\*|_|`/g, '').trim();
    const unlockLevel = detectSentenceUnlockLevel(cleanSent);
    const castFrequency = detectSentenceCastFrequency(cleanSent);
    const alwaysPrepared = /\balways\s+have\b[^.]*\bprepared\b/i.test(cleanSent);

    const specificNames = new Set<string>();
    const patterns = [
      /\(\*([A-Z][A-Za-z'\s-]+?)\*\)/g,
      /\bcast\s+(?:the\s+)?\*([A-Z][A-Za-z'\s-]+?)\*/g,
      /\b(?:know|learn|gain)\s+(?:the\s+)?\*([A-Z][A-Za-z'\s-]+?)\*\s+(?:cantrip|spell)\b/gi,
      /\balways\s+have\s+(?:the\s+)?\*([A-Z][A-Za-z'\s-]+?)\*(?:\s+spell)?\s+prepared\b/gi,
    ];
    for (const pat of patterns) {
      for (const m of rawSent.matchAll(pat)) {
        const name = m[1].trim();
        if (name) specificNames.add(name);
      }
    }

    for (const spellName of specificNames) {
      grantedSpells.add(spellName);
      const isCantrip = new RegExp(
        `\\b${spellName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b[^.]*\\bcantrip\\b`,
        'i',
      ).test(cleanSent);
      spellGrants.push({
        spellName,
        count: 1,
        ...(isCantrip ? { spellLevel: 0 } : {}),
        ...(unlockLevel ? { unlockLevel } : {}),
        ...(castFrequency ? { castFrequency } : {}),
        ...(alwaysPrepared ? { alwaysPrepared: true } : {}),
        ...(abilityRule ? { abilityRule } : {}),
      });
    }

    if (specificNames.size === 0) {
      const isConditionalFollowUp =
        /^(?:if\s+you|when\s+you\s+(?:select|choose))\b/i.test(cleanSent) &&
        spellGrants.length > 0;

      if (isConditionalFollowUp) {
        const mentionedLvlMatch =
          /\b(?:level\s*(\d+)|(\d+)(?:st|nd|rd|th)-level)\b/i.exec(cleanSent);
        const mentionedLevel = mentionedLvlMatch
          ? Number.parseInt(mentionedLvlMatch[1] ?? mentionedLvlMatch[2], 10)
          : undefined;
        const targetGrant =
          (mentionedLevel !== undefined
            ? [...spellGrants].reverse().find((g) => g.spellLevel === mentionedLevel)
            : undefined) ?? spellGrants[spellGrants.length - 1];

        if (targetGrant) {
          if (castFrequency && !targetGrant.castFrequency) {
            targetGrant.castFrequency = castFrequency;
          }
          if (alwaysPrepared) {
            targetGrant.alwaysPrepared = true;
          }
        }
      } else {
        const clauses = cleanSent
          .split(/\band\s+(?=(?:one|two|three|\d+|a|an)\s+(?:cantrip|level\s*\d+|\d+(?:st|nd|rd|th)-level))/i)
          .filter(Boolean);

        for (const clause of clauses) {
          const spellList = detectSpellListFromClause(clause);
          const schools = detectSchoolsFromClause(clause);
          const cantripMatch = /\b(\d+|one|two|three)\s+cantrips?\b/i.exec(clause);
          const leveledMatch =
            /\b(\d+|one|two|three)?\s*(?:level\s*(\d+)|(\d+)(?:st|nd|rd|th)-level)\b/i.exec(clause);
          const spellLevel = cantripMatch
            ? 0
            : leveledMatch
              ? Number.parseInt(leveledMatch[2] ?? leveledMatch[3], 10)
              : undefined;
          const count = cantripMatch
            ? parseWordCount(cantripMatch[1])
            : leveledMatch?.[1]
              ? parseWordCount(leveledMatch[1])
              : 1;

          if (spellLevel !== undefined || spellList || schools.length > 0) {
            spellGrants.push({
              count,
              ...(spellLevel !== undefined ? { spellLevel } : {}),
              ...(spellList ? { spellList } : {}),
              ...(schools.length > 0 ? { schools } : {}),
              ...(unlockLevel ? { unlockLevel } : {}),
              ...(castFrequency ? { castFrequency } : {}),
              ...(alwaysPrepared ? { alwaysPrepared: true } : {}),
              ...(abilityRule ? { abilityRule } : {}),
              ...(abilitySpellListMap ? { abilitySpellListMap } : {}),
            });
            if (spellLevel === 0) {
              summaries.add(`Grants ${count} Cantrip${count > 1 ? 's' : ''}`);
            } else if (spellLevel !== undefined && spellLevel >= 1) {
              summaries.add(`Grants ${count} Level ${spellLevel} Spell${count > 1 ? 's' : ''}`);
            }
            if (spellList) summaries.add(`Spell List: ${spellList}`);
            if (schools.length > 0) summaries.add(`Spell School: ${schools.join(', ')}`);
          }
        }
      }
    }

    if (castFrequency === '1/Long Rest') {
      summaries.add('Innate Spellcasting (1/Long Rest)');
    } else if (castFrequency === '1/Short Rest') {
      summaries.add('Innate Spellcasting (1/Short Rest)');
    }
  }

  return {
    spellGrants,
    grantedSpells: [...grantedSpells],
    summaries: [...summaries],
  };
}
