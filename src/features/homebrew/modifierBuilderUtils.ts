import type { AbilityKey, Character, StatTarget } from '@/types';
import type { ParsedModifierResult } from '@/utils/modifierParser';
import { ABILITY_KEYS, SKILL_ABILITY_MAP, resolveCharacterStats } from '@/utils/statResolver';

export interface TargetOption {
  value: string;
  label: string;
}

export interface TargetOptionGroup {
  label: string;
  options: ReadonlyArray<TargetOption>;
}

export interface PreviewDelta {
  key: string;
  label: string;
  value: string;
  sublabel: string;
}

export function formatSkillName(skill: string): string {
  return skill
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export const SKILL_KEYS: ReadonlyArray<string> = Object.keys(SKILL_ABILITY_MAP);

export const TARGET_OPTION_GROUPS: ReadonlyArray<TargetOptionGroup> = [
  {
    label: 'Core & Combat',
    options: [
      { value: 'ac', label: 'AC' },
      { value: 'maxHp', label: 'Max HP' },
      { value: 'initiative', label: 'Initiative' },
      { value: 'attackBonus', label: 'Attack Bonus' },
      { value: 'damageBonus', label: 'Damage Bonus' },
      { value: 'proficiencyBonus', label: 'Proficiency Bonus' },
    ],
  },
  {
    label: 'Speeds',
    options: [
      { value: 'speed.walk', label: 'Walk Speed' },
      { value: 'speed.fly', label: 'Fly Speed' },
      { value: 'speed.swim', label: 'Swim Speed' },
      { value: 'speed.climb', label: 'Climb Speed' },
    ],
  },
  {
    label: 'Ability Scores',
    options: ABILITY_KEYS.map((key) => ({
      value: `ability.${key}`,
      label: `${key.toUpperCase()} Score`,
    })),
  },
  {
    label: 'Saving Throws',
    options: [
      { value: 'all-saves', label: 'All Saves' },
      ...ABILITY_KEYS.map((key) => ({
        value: `save.${key}`,
        label: `${key.toUpperCase()} Save`,
      })),
    ],
  },
  {
    label: 'Skills',
    options: SKILL_KEYS.map((skill) => ({
      value: `skill.${skill}`,
      label: formatSkillName(skill),
    })),
  },
  {
    label: 'Spellcasting',
    options: [
      { value: 'spellSaveDc', label: 'Spell Save DC' },
      { value: 'spellAttackBonus', label: 'Spell Attack' },
    ],
  },
  {
    label: 'Defenses & Proficiencies',
    options: [
      { value: 'defense.resistance', label: 'Resistance (Damage Type)' },
      { value: 'defense.immunity', label: 'Immunity (Damage Type)' },
      { value: 'defense.vulnerability', label: 'Vulnerability (Damage Type)' },
      { value: 'grant.proficiency', label: 'Proficiency (Skill / Save)' },
      { value: 'grant.expertise', label: 'Expertise (Skill)' },
    ],
  },
];

export const DAMAGE_TYPES: ReadonlyArray<string> = [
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
];

function formatDeltaSublabel(before: number, after: number): string {
  const diff = after - before;
  return diff > 0 ? `+${diff}` : `${diff}`;
}

export function computePreviewDeltas(
  character: Character,
  parsed: ParsedModifierResult,
): PreviewDelta[] {
  const baseStats = resolveCharacterStats(character);

  const extraProficientSkills = parsed.proficiencies
    .filter((p) => p.kind === 'proficiency' && p.target.startsWith('skill.'))
    .map((p) => p.target.slice(6));
  const extraExpertiseSkills = parsed.proficiencies
    .filter((p) => p.kind === 'expertise' && p.target.startsWith('skill.'))
    .map((p) => p.target.slice(6));
  const extraSaves = parsed.proficiencies
    .filter((p) => p.kind === 'proficiency' && p.target.startsWith('save.'))
    .map((p) => p.target.slice(5) as AbilityKey);

  const simulatedStats = resolveCharacterStats({
    ...character,
    customModifiers: [...character.customModifiers, ...parsed.modifiers],
    proficientSkills: [...new Set([...character.proficientSkills, ...extraProficientSkills])],
    expertiseSkills: [...new Set([...character.expertiseSkills, ...extraExpertiseSkills])],
    savingThrowProficiencies: [...new Set([...character.savingThrowProficiencies, ...extraSaves])],
  });

  const numericChecks: Array<{ key: string; label: string; before: number; after: number }> = [
    { key: 'ac', label: 'AC', before: baseStats.ac, after: simulatedStats.ac },
    { key: 'maxHp', label: 'Max HP', before: baseStats.maxHp, after: simulatedStats.maxHp },
    { key: 'initiative', label: 'Initiative', before: baseStats.initiative, after: simulatedStats.initiative },
    {
      key: 'proficiencyBonus',
      label: 'Proficiency Bonus',
      before: baseStats.proficiencyBonus,
      after: simulatedStats.proficiencyBonus,
    },
    {
      key: 'attackBonus',
      label: 'Attack Bonus',
      before: baseStats.breakdowns.attackBonus.total,
      after: simulatedStats.breakdowns.attackBonus.total,
    },
    {
      key: 'damageBonus',
      label: 'Damage Bonus',
      before: baseStats.breakdowns.damageBonus.total,
      after: simulatedStats.breakdowns.damageBonus.total,
    },
    { key: 'speed.walk', label: 'Walk Speed', before: baseStats.speed.walk, after: simulatedStats.speed.walk },
    { key: 'speed.fly', label: 'Fly Speed', before: baseStats.speed.fly, after: simulatedStats.speed.fly },
    { key: 'speed.swim', label: 'Swim Speed', before: baseStats.speed.swim, after: simulatedStats.speed.swim },
    { key: 'speed.climb', label: 'Climb Speed', before: baseStats.speed.climb, after: simulatedStats.speed.climb },
    { key: 'spellSaveDc', label: 'Spell DC', before: baseStats.spellSaveDc, after: simulatedStats.spellSaveDc },
    {
      key: 'spellAttackBonus',
      label: 'Spell Atk',
      before: baseStats.spellAttackBonus,
      after: simulatedStats.spellAttackBonus,
    },
    ...ABILITY_KEYS.map((key) => ({
      key: `ability.${key}`,
      label: key.toUpperCase(),
      before: baseStats.abilities[key].score,
      after: simulatedStats.abilities[key].score,
    })),
    ...ABILITY_KEYS.map((key) => ({
      key: `save.${key}`,
      label: `${key.toUpperCase()} Save`,
      before: baseStats.saves[key],
      after: simulatedStats.saves[key],
    })),
    ...SKILL_KEYS.map((skill) => ({
      key: `skill.${skill}`,
      label: formatSkillName(skill),
      before: baseStats.skills[skill],
      after: simulatedStats.skills[skill],
    })),
  ];

  const deltas: PreviewDelta[] = numericChecks
    .filter((item) => item.before !== item.after)
    .map((item) => ({
      key: item.key,
      label: item.label,
      value: `${item.before} → ${item.after}`,
      sublabel: formatDeltaSublabel(item.before, item.after),
    }));

  for (const [target, afterState] of Object.entries(simulatedStats.advantageStates)) {
    const beforeState = baseStats.advantageStates[target as StatTarget] ?? 'normal';
    if (afterState && afterState !== beforeState) {
      deltas.push({
        key: `adv-${target}`,
        label: target,
        value: `${beforeState} → ${afterState}`,
        sublabel: 'Roll State',
      });
    }
  }

  for (const trait of parsed.damageTraits) {
    const label = trait.kind.charAt(0).toUpperCase() + trait.kind.slice(1);
    deltas.push({
      key: `trait-${trait.kind}-${trait.damageType}`,
      label,
      value: trait.damageType,
      sublabel: 'Damage Trait',
    });
  }

  for (const prof of parsed.proficiencies) {
    const label = prof.kind === 'expertise' ? 'Expertise' : 'Proficiency';
    deltas.push({
      key: `prof-${prof.kind}-${prof.target}`,
      label,
      value: prof.target.startsWith('skill.')
        ? formatSkillName(prof.target.slice(6))
        : `${prof.target.slice(5).toUpperCase()} Save`,
      sublabel: 'Grant',
    });
  }

  return deltas;
}
