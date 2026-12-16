import type { AbilityKey, ActionEconomy, Character } from '@/types';
import type {
  CatalogClass,
  CatalogFeat,
  CatalogSpecies,
  CatalogSubclass,
} from '@/utils/catalogResolver';
import { detectActionEconomyFromProse } from '@/utils/homebrewMarkdownMechanics';
import type { ResolvedCharacterStats } from '@/utils/statResolver';

export type PlayActionEconomy = Exclude<ActionEconomy, 'free' | 'passive'>;

export interface PlayDiceTrigger {
  formula: string;
  label: string;
}

export interface PlayDcTrigger {
  dc: number;
  ability?: string;
  label: string;
}

export interface PlayEconomyAction {
  id: string;
  name: string;
  source: string;
  sourceKind: 'Species' | 'Feat' | 'Class' | 'Subclass';
  economy: PlayActionEconomy;
  description: string;
  diceTriggers: PlayDiceTrigger[];
  dcTriggers: PlayDcTrigger[];
}

const ABILITY_MAP: Record<string, AbilityKey> = {
  STR: 'str',
  DEX: 'dex',
  CON: 'con',
  INT: 'int',
  WIS: 'wis',
  CHA: 'cha',
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function detectPlayActionEconomy(
  explicit: ActionEconomy | undefined,
  description: string,
): PlayActionEconomy | undefined {
  const candidate =
    explicit ??
    (/^\s*bonus\s+action\s*:/i.test(description)
      ? 'bonus-action'
      : /^\s*reaction\s*:/i.test(description)
        ? 'reaction'
        : /^\s*action\s*:/i.test(description)
          ? 'action'
          : detectActionEconomyFromProse(description));

  if (candidate === 'action' || candidate === 'bonus-action' || candidate === 'reaction') {
    return candidate;
  }
  return undefined;
}

export function extractDiceTriggers(
  name: string,
  description: string,
  stats: ResolvedCharacterStats,
): PlayDiceTrigger[] {
  const seen = new Set<string>();
  const triggers: PlayDiceTrigger[] = [];

  // Match e.g. "1d4 + STR", "1d10 + 2", "2d6"
  const diceAbilityRegex =
    /\b(\d+d\d+)(?:\s*([+-])\s*(?:(\d+)|(STR|DEX|CON|INT|WIS|CHA)(?:\s*(?:mod|modifier))?))?\b/gi;

  for (const match of description.matchAll(diceAbilityRegex)) {
    const baseDice = match[1].toLowerCase();
    const sign = match[2] === '-' ? '-' : '+';
    const flatStr = match[3];
    const abilityStr = match[4]?.toUpperCase();

    let formula = baseDice;
    if (flatStr) {
      formula = `${baseDice}${sign}${flatStr}`;
    } else if (abilityStr && ABILITY_MAP[abilityStr]) {
      const mod = stats.abilities[ABILITY_MAP[abilityStr]].modifier;
      const signedMod = sign === '-' ? -mod : mod;
      if (signedMod !== 0) {
        formula = `${baseDice}${signedMod >= 0 ? `+${signedMod}` : signedMod}`;
      }
    }

    if (!seen.has(formula)) {
      seen.add(formula);
      triggers.push({ formula, label: `${name} (${formula})` });
    }
  }

  return triggers;
}

export function extractDcTriggers(
  name: string,
  description: string,
  stats: ResolvedCharacterStats,
): PlayDcTrigger[] {
  const seen = new Set<string>();
  const triggers: PlayDcTrigger[] = [];

  const literalDcRegex = /\bDC\s+(\d+)(?!\s*\+)(?:\s+(STR|DEX|CON|INT|WIS|CHA))?\b/gi;
  for (const match of description.matchAll(literalDcRegex)) {
    const dc = Number(match[1]);
    const ability = match[2]?.toUpperCase();
    const key = `${dc}-${ability ?? ''}`;
    if (!seen.has(key)) {
      seen.add(key);
      triggers.push({
        dc,
        ability,
        label: ability ? `DC ${dc} ${ability}` : `DC ${dc}`,
      });
    }
  }

  const formulaDcRegex =
    /\bDC\s*\(?\s*8\s*\+\s*(?:PB|proficiency\s+bonus)\s*\+\s*(STR|DEX|CON|INT|WIS|CHA)\s*(?:mod|modifier)?\s*\)?/gi;
  for (const match of description.matchAll(formulaDcRegex)) {
    const ability = match[1].toUpperCase();
    const abilityKey = ABILITY_MAP[ability];
    if (!abilityKey) continue;
    const dc = 8 + stats.proficiencyBonus + stats.abilities[abilityKey].modifier;
    const key = `${dc}-${ability}`;
    if (!seen.has(key)) {
      seen.add(key);
      triggers.push({ dc, ability, label: `DC ${dc} ${ability}` });
    }
  }

  if (/\byour\s+spell\s+save\s+DC\b/i.test(description)) {
    const key = `${stats.spellSaveDc}-SPELL`;
    if (!seen.has(key)) {
      seen.add(key);
      triggers.push({
        dc: stats.spellSaveDc,
        label: `DC ${stats.spellSaveDc} (${name})`,
      });
    }
  }

  return triggers;
}

export function resolvePlayEconomyActions(
  character: Character,
  stats: ResolvedCharacterStats,
  matchedSpecies: CatalogSpecies | null,
  classCatalog: CatalogClass[],
  subclassCatalog: CatalogSubclass[],
  featCatalog: CatalogFeat[],
): PlayEconomyAction[] {
  const actions: PlayEconomyAction[] = [];

  const pushAction = (
    id: string,
    name: string,
    source: string,
    sourceKind: PlayEconomyAction['sourceKind'],
    explicitEconomy: ActionEconomy | undefined,
    description: string,
  ) => {
    const economy = detectPlayActionEconomy(explicitEconomy, description);
    if (!economy) return;
    actions.push({
      id,
      name,
      source,
      sourceKind,
      economy,
      description,
      diceTriggers: extractDiceTriggers(name, description, stats),
      dcTriggers: extractDcTriggers(name, description, stats),
    });
  };

  if (matchedSpecies?.traitDetails) {
    for (const trait of matchedSpecies.traitDetails) {
      pushAction(
        `trait:species-${trait.id}`,
        trait.name,
        matchedSpecies.name,
        'Species',
        trait.actionEconomy,
        trait.description,
      );
      for (const sub of trait.subTraits ?? []) {
        pushAction(
          `trait:species-sub-${sub.id}`,
          sub.name,
          `${matchedSpecies.name} — ${trait.name}`,
          'Species',
          sub.actionEconomy,
          sub.description,
        );
      }
    }
  }

  for (const featEntry of character.feats) {
    const catalogFeat =
      featCatalog.find(
        (f) => f.id === featEntry.id || f.name.toLowerCase() === featEntry.name.toLowerCase(),
      ) ?? null;
    const description = catalogFeat?.description || featEntry.notes || '';
    if (!description && !catalogFeat?.actionEconomy) continue;
    pushAction(
      `trait:feat-${featEntry.id}`,
      featEntry.name,
      featEntry.sourceLabel || 'Feat',
      'Feat',
      catalogFeat?.actionEconomy,
      description,
    );
  }

  for (const cls of character.classes) {
    const matchedClass = classCatalog.find((c) => c.id === cls.classId) ?? null;
    const matchedSub =
      subclassCatalog.find(
        (s) => s.parentClassId === cls.classId && s.id === cls.subclassId,
      ) ?? null;

    for (const feat of matchedClass?.featuresByLevel?.filter((f) => f.level <= cls.level) ?? []) {
      pushAction(
        `trait:class-${cls.classId}-${feat.level}-${slugify(feat.name)}`,
        feat.name,
        `${cls.className} ${feat.level}`,
        'Class',
        feat.actionEconomy,
        feat.description,
      );
    }

    for (const feat of matchedSub?.featuresByLevel?.filter((f) => f.level <= cls.level) ?? []) {
      pushAction(
        `trait:subclass-${cls.classId}-${feat.level}-${slugify(feat.name)}`,
        feat.name,
        `${cls.subclassName ?? matchedSub?.name ?? 'Subclass'} ${feat.level}`,
        'Subclass',
        feat.actionEconomy,
        feat.description,
      );
    }
  }

  return actions;
}
