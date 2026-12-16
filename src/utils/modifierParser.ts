import type { ConditionPredicate, Modifier, StackingRule, StatTarget } from '@/types';
import { ABILITY_KEYS, SKILL_ABILITY_MAP } from '@/utils/statResolver';

export interface DamageTrait {
  kind: 'resistance' | 'immunity' | 'vulnerability';
  damageType: string;
}

export interface ProficiencyGrant {
  kind: 'proficiency' | 'expertise';
  target: StatTarget;
}

export interface ParsedModifierResult {
  modifiers: Modifier[];
  damageTraits: DamageTrait[];
  proficiencies: ProficiencyGrant[];
  summary: string[];
  unrecognized: string[];
}

export interface ParseModifierOptions {
  sourceId?: string;
  sourceLabel?: string;
}

const TARGET_ALIASES: Record<string, StatTarget> = {
  ac: 'ac',
  'armor class': 'ac',
  hp: 'maxHp',
  'max hp': 'maxHp',
  maxhp: 'maxHp',
  init: 'initiative',
  initiative: 'initiative',
  speed: 'speed.walk',
  walk: 'speed.walk',
  'speed.walk': 'speed.walk',
  fly: 'speed.fly',
  'speed.fly': 'speed.fly',
  swim: 'speed.swim',
  'speed.swim': 'speed.swim',
  climb: 'speed.climb',
  'speed.climb': 'speed.climb',
  pb: 'proficiencyBonus',
  proficiency: 'proficiencyBonus',
  proficiencybonus: 'proficiencyBonus',
  spelldc: 'spellSaveDc',
  'spell dc': 'spellSaveDc',
  spellsavedc: 'spellSaveDc',
  spellattack: 'spellAttackBonus',
  'spell attack': 'spellAttackBonus',
  spellattackbonus: 'spellAttackBonus',
  attack: 'attackBonus',
  atk: 'attackBonus',
  attackbonus: 'attackBonus',
  damage: 'damageBonus',
  dmg: 'damageBonus',
  damagebonus: 'damageBonus',
};

function resolveTarget(raw: string): StatTarget | null {
  const cleaned = raw.trim().toLowerCase();
  if (TARGET_ALIASES[cleaned]) {
    return TARGET_ALIASES[cleaned];
  }

  const saveMatch = /^(?:save[:.])([a-z]{3})$/.exec(cleaned) ?? /^([a-z]{3})\s+save$/.exec(cleaned);
  if (saveMatch && (ABILITY_KEYS as readonly string[]).includes(saveMatch[1])) {
    return `save.${saveMatch[1]}` as StatTarget;
  }

  const abilityMatch = /^(?:ability[:.])?([a-z]{3})$/.exec(cleaned);
  if (abilityMatch && (ABILITY_KEYS as readonly string[]).includes(abilityMatch[1])) {
    return `ability.${abilityMatch[1]}` as StatTarget;
  }

  const skillPrefixMatch = /^skill[:.]([a-z-]+)$/.exec(cleaned);
  const skillName = skillPrefixMatch ? skillPrefixMatch[1] : cleaned.replace(/\s+/g, '-');
  if (skillPrefixMatch || skillName in SKILL_ABILITY_MAP) {
    return `skill.${skillName}`;
  }

  return null;
}

function resolveTargets(raw: string): { targets: StatTarget[]; groupLabel?: string } | null {
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'all saves' || cleaned === 'saves') {
    return {
      targets: ABILITY_KEYS.map((k) => `save.${k}` as StatTarget),
      groupLabel: 'All Saves',
    };
  }
  const single = resolveTarget(raw);
  return single ? { targets: [single] } : null;
}

function parseConditionClause(clause: string | undefined): ConditionPredicate | undefined {
  if (!clause) {
    return undefined;
  }
  const text = clause.trim().toLowerCase();
  if (!text) {
    return undefined;
  }
  if (text === 'unarmored') {
    return { kind: 'unarmored' };
  }
  if (text === 'armored') {
    return { kind: 'armored' };
  }
  if (text === 'equipped') {
    return { kind: 'equipped' };
  }
  if (text === 'attuned') {
    return { kind: 'attuned' };
  }
  if (text === 'shield equipped' || text === 'with shield') {
    return { kind: 'shield-equipped' };
  }
  const concMatch = /^concentrating(?:\s+on\s+(.+))?$/.exec(text);
  if (concMatch) {
    return concMatch[1]
      ? { kind: 'concentrating', value: concMatch[1].trim() }
      : { kind: 'concentrating' };
  }
  const levelMatch = /^(?:at\s+)?(?:min[- ]?)?level\s+(\d+)$/.exec(text);
  if (levelMatch) {
    return { kind: 'min-level', value: Number.parseInt(levelMatch[1], 10) };
  }
  return { kind: 'condition-active', value: text };
}

function formatTargetLabel(target: StatTarget): string {
  if (target === 'ac') return 'AC';
  if (target === 'maxHp') return 'Max HP';
  if (target === 'initiative') return 'Initiative';
  if (target === 'proficiencyBonus') return 'Proficiency Bonus';
  if (target === 'spellSaveDc') return 'Spell Save DC';
  if (target === 'spellAttackBonus') return 'Spell Attack';
  if (target === 'attackBonus') return 'Attack Bonus';
  if (target === 'damageBonus') return 'Damage Bonus';
  if (target === 'speed.walk') return 'Walk Speed';
  if (target.startsWith('speed.')) return `${target.slice(6).toUpperCase()} Speed`;
  if (target.startsWith('save.')) return `${target.slice(5).toUpperCase()} Save`;
  if (target.startsWith('ability.')) return target.slice(8).toUpperCase();
  if (target.startsWith('skill.')) return target.slice(6).replace(/-/g, ' ');
  return target;
}

function formatConditionSummary(condition: ConditionPredicate | undefined): string {
  if (!condition || condition.kind === 'always') return '';
  switch (condition.kind) {
    case 'unarmored':
      return ' while unarmored';
    case 'armored':
      return ' while armored';
    case 'equipped':
      return ' while equipped';
    case 'attuned':
      return ' while attuned';
    case 'shield-equipped':
      return ' with a shield equipped';
    case 'concentrating':
      return condition.value ? ` while concentrating on ${condition.value}` : ' while concentrating';
    case 'min-level':
      return ` at level ${condition.value}+`;
    case 'condition-active':
      return ` while ${condition.value}`;
  }
}

function splitCondition(line: string): { main: string; conditionText?: string } {
  const match = /^(.*?)\s+(?:while|when|if)\s+(.+)$/i.exec(line);
  if (match) {
    return { main: match[1].trim(), conditionText: match[2].trim() };
  }
  const levelMatch = /^(.*?)\s+(at\s+level\s+\d+|min[- ]?level\s+\d+)$/i.exec(line);
  if (levelMatch) {
    return { main: levelMatch[1].trim(), conditionText: levelMatch[2].trim() };
  }
  return { main: line.trim() };
}

/**
 * Parse shorthand/tag modifier rules into structured Modifier[] and human-readable summaries.
 */
export function parseModifierRules(
  input: string,
  options: ParseModifierOptions = {},
): ParsedModifierResult {
  const sourceId = options.sourceId ?? 'custom';
  const sourceLabel = options.sourceLabel ?? 'Custom Rule';

  const modifiers: Modifier[] = [];
  const damageTraits: DamageTrait[] = [];
  const proficiencies: ProficiencyGrant[] = [];
  const summary: string[] = [];
  const unrecognized: string[] = [];

  const clauses = input
    .split(/[\n;]+/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);

  clauses.forEach((clause, index) => {
    const { main, conditionText } = splitCondition(clause);
    const condition = parseConditionClause(conditionText);
    const condSummary = formatConditionSummary(condition);

    const traitMatch = /^(resistance|immunity|vulnerability)\s+([a-z-]+)$/i.exec(main);
    if (traitMatch) {
      const kind = traitMatch[1].toLowerCase() as DamageTrait['kind'];
      const damageType = traitMatch[2].toLowerCase();
      damageTraits.push({ kind, damageType });
      const titleKind = kind.charAt(0).toUpperCase() + kind.slice(1);
      summary.push(`${titleKind} to ${damageType} damage${condSummary}`);
      return;
    }

    const profMatch = /^(proficiency|expertise)\s+(.+)$/i.exec(main);
    if (profMatch) {
      const kind = profMatch[1].toLowerCase() as ProficiencyGrant['kind'];
      const target = resolveTarget(profMatch[2]);
      const isValidTarget =
        target !== null &&
        (kind === 'expertise'
          ? target.startsWith('skill.')
          : target.startsWith('skill.') || target.startsWith('save.'));
      if (isValidTarget && target) {
        proficiencies.push({ kind, target });
        const titleKind = kind === 'expertise' ? 'Expertise' : 'Proficiency';
        summary.push(`${titleKind} in ${formatTargetLabel(target)}${condSummary}`);
        return;
      }
    }

    const advMatch = /^(advantage|disadvantage)\s+(.+)$/i.exec(main);
    if (advMatch) {
      const stacking = advMatch[1].toLowerCase() as 'advantage' | 'disadvantage';
      const resolved = resolveTargets(advMatch[2]);
      if (resolved) {
        resolved.targets.forEach((target, subIdx) => {
          modifiers.push({
            id: `${sourceId}-mod-${index}-${subIdx}`,
            sourceId,
            sourceLabel,
            target,
            value: 0,
            stacking,
            condition,
          });
        });
        const label = stacking === 'advantage' ? 'Advantage' : 'Disadvantage';
        const targetLabel = resolved.groupLabel ?? formatTargetLabel(resolved.targets[0]);
        summary.push(`${label} on ${targetLabel}${condSummary}`);
        return;
      }
    }

    const overrideMatch = /^(?:override|set)\s+(.+?)\s+(-?\d+)$/i.exec(main);
    if (overrideMatch) {
      const resolved = resolveTargets(overrideMatch[1]);
      const value = Number.parseInt(overrideMatch[2], 10);
      if (resolved && !Number.isNaN(value)) {
        resolved.targets.forEach((target, subIdx) => {
          modifiers.push({
            id: `${sourceId}-mod-${index}-${subIdx}`,
            sourceId,
            sourceLabel,
            target,
            value,
            stacking: 'override',
            condition,
          });
        });
        const targetLabel = resolved.groupLabel ?? formatTargetLabel(resolved.targets[0]);
        summary.push(`Override ${targetLabel} to ${value}${condSummary}`);
        return;
      }
    }

    const bonusMatch = /^(highest\s+)?([+-]?\d+)\s+(.+)$/i.exec(main);
    if (bonusMatch) {
      const stacking: StackingRule = bonusMatch[1] ? 'highest' : 'stack';
      const value = Number.parseInt(bonusMatch[2], 10);
      const resolved = resolveTargets(bonusMatch[3]);
      if (resolved && !Number.isNaN(value)) {
        resolved.targets.forEach((target, subIdx) => {
          modifiers.push({
            id: `${sourceId}-mod-${index}-${subIdx}`,
            sourceId,
            sourceLabel,
            target,
            value,
            stacking,
            condition,
          });
        });
        const signed = value >= 0 ? `+${value}` : `${value}`;
        const tag = stacking === 'highest' ? ' (non-stacking)' : '';
        const targetLabel = resolved.groupLabel ?? formatTargetLabel(resolved.targets[0]);
        summary.push(`${signed} to ${targetLabel}${tag}${condSummary}`);
        return;
      }
    }

    unrecognized.push(clause);
  });

  return { modifiers, damageTraits, proficiencies, summary, unrecognized };
}
