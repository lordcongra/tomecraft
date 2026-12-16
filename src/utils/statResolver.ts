import type { AbilityKey, Character, Modifier, StatBreakdown, StatTarget } from '@/types';
import {
  resolveStatStacking,
  type AdvantageState,
  type EvaluationContext,
} from '@/utils/stackingEngine';

export const ABILITY_KEYS: readonly AbilityKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const SKILL_ABILITY_MAP: Record<string, AbilityKey> = {
  acrobatics: 'dex',
  'animal-handling': 'wis',
  arcana: 'int',
  athletics: 'str',
  deception: 'cha',
  history: 'int',
  insight: 'wis',
  intimidation: 'cha',
  investigation: 'int',
  medicine: 'wis',
  nature: 'int',
  perception: 'wis',
  performance: 'cha',
  persuasion: 'cha',
  religion: 'int',
  'sleight-of-hand': 'dex',
  stealth: 'dex',
  survival: 'wis',
};

export interface ResolveCharacterOptions {
  spellcastingAbility?: AbilityKey;
  baseWalkSpeed?: number;
}

export interface ResolvedCharacterStats {
  totalLevel: number;
  proficiencyBonus: number;
  abilities: Record<AbilityKey, { score: number; modifier: number }>;
  saves: Record<AbilityKey, number>;
  skills: Record<string, number>;
  ac: number;
  maxHp: number;
  initiative: number;
  speed: {
    walk: number;
    fly: number;
    swim: number;
    climb: number;
  };
  spellSaveDc: number;
  spellAttackBonus: number;
  breakdowns: Record<StatTarget, StatBreakdown>;
  advantageStates: Partial<Record<StatTarget, AdvantageState>>;
}

export function abilityScoreToModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

function collectCharacterModifiers(character: Character): {
  modifiers: Modifier[];
  context: EvaluationContext;
  equippedArmorBase?: number;
  equippedShieldBonus: number;
} {
  const totalLevel = character.classes.reduce((sum, cls) => sum + cls.level, 0);
  const equippedItemIds = new Set<string>();
  const attunedItemIds = new Set<string>();
  let isArmored = false;
  let hasShieldEquipped = false;
  let equippedArmorBase: number | undefined;
  let equippedShieldBonus = 0;

  const itemModifiers: Modifier[] = [];
  for (const item of character.inventory) {
    if (item.equipped) {
      equippedItemIds.add(item.id);
      if (item.kind === 'armor') {
        isArmored = true;
        if (item.armorClassBase !== undefined) {
          equippedArmorBase = Math.max(equippedArmorBase ?? 0, item.armorClassBase);
        }
      }
      if (item.kind === 'shield') {
        hasShieldEquipped = true;
        equippedShieldBonus += item.armorClassBase ?? 2;
      }
    }
    if (item.attuned) {
      attunedItemIds.add(item.id);
    }

    for (const mod of item.modifiers) {
      if (!mod.condition || mod.condition.kind === 'always') {
        const implicitCondition = item.requiresAttunement
          ? ({ kind: 'attuned', value: item.id } as const)
          : ({ kind: 'equipped', value: item.id } as const);
        itemModifiers.push({ ...mod, condition: implicitCondition });
      } else {
        itemModifiers.push(mod);
      }
    }
  }

  const featModifiers = character.feats.flatMap((feat) => feat.modifiers);
  const exhaustionModifiers: Modifier[] = [];
  if (character.exhaustion > 0) {
    const d20Penalty = -2 * character.exhaustion;
    const speedPenalty = -5 * character.exhaustion;
    const label = `Exhaustion (Level ${character.exhaustion})`;

    for (const ability of ABILITY_KEYS) {
      exhaustionModifiers.push({
        id: `exhaustion-save-${ability}`,
        sourceId: 'exhaustion',
        sourceLabel: label,
        target: `save.${ability}`,
        value: d20Penalty,
        stacking: 'stack',
      });
    }
    for (const skill of Object.keys(SKILL_ABILITY_MAP)) {
      exhaustionModifiers.push({
        id: `exhaustion-skill-${skill}`,
        sourceId: 'exhaustion',
        sourceLabel: label,
        target: `skill.${skill}`,
        value: d20Penalty,
        stacking: 'stack',
      });
    }
    exhaustionModifiers.push(
      {
        id: 'exhaustion-initiative',
        sourceId: 'exhaustion',
        sourceLabel: label,
        target: 'initiative',
        value: d20Penalty,
        stacking: 'stack',
      },
      {
        id: 'exhaustion-attack',
        sourceId: 'exhaustion',
        sourceLabel: label,
        target: 'attackBonus',
        value: d20Penalty,
        stacking: 'stack',
      },
    );
    for (const speedTarget of ['speed.walk', 'speed.fly', 'speed.swim', 'speed.climb'] as const) {
      exhaustionModifiers.push({
        id: `exhaustion-${speedTarget}`,
        sourceId: 'exhaustion',
        sourceLabel: label,
        target: speedTarget,
        value: speedPenalty,
        stacking: 'stack',
      });
    }
  }

  return {
    modifiers: [
      ...featModifiers,
      ...itemModifiers,
      ...character.customModifiers,
      ...exhaustionModifiers,
    ],
    context: {
      totalLevel,
      activeConditions: character.conditions,
      concentratingOn: character.concentratingOn,
      isArmored,
      hasShieldEquipped,
      equippedItemIds,
      attunedItemIds,
    },
    equippedArmorBase,
    equippedShieldBonus,
  };
}

function computeBaseAc(
  dexMod: number,
  equippedArmorBase: number | undefined,
  equippedShieldBonus: number,
): number {
  let armorAc: number;
  if (equippedArmorBase === undefined) {
    armorAc = 10 + dexMod;
  } else if (equippedArmorBase >= 16) {
    armorAc = equippedArmorBase;
  } else if (equippedArmorBase >= 13) {
    armorAc = equippedArmorBase + Math.min(dexMod, 2);
  } else {
    armorAc = equippedArmorBase + dexMod;
  }
  return armorAc + equippedShieldBonus;
}

/**
 * Resolve a Character into full 2024 D&D 5e computed stats and per-target StatBreakdowns.
 */
export function resolveCharacterStats(
  character: Character,
  options: ResolveCharacterOptions = {},
): ResolvedCharacterStats {
  const { modifiers, context, equippedArmorBase, equippedShieldBonus } =
    collectCharacterModifiers(character);

  const breakdowns: Partial<Record<StatTarget, StatBreakdown>> = {};
  const advantageStates: Partial<Record<StatTarget, AdvantageState>> = {};

  const recordResolution = (target: StatTarget, base: number): number => {
    const resolved = resolveStatStacking(target, base, modifiers, context);
    breakdowns[target] = {
      target: resolved.target,
      base: resolved.base,
      total: resolved.total,
      parts: resolved.parts,
    };
    if (resolved.advantageState !== 'normal') {
      advantageStates[target] = resolved.advantageState;
    }
    return resolved.total;
  };

  const basePb = context.totalLevel > 0 ? Math.ceil(context.totalLevel / 4) + 1 : 2;
  const proficiencyBonus = recordResolution('proficiencyBonus', basePb);

  const abilities = {} as Record<AbilityKey, { score: number; modifier: number }>;
  for (const key of ABILITY_KEYS) {
    const baseScore = (character.baseAbilities[key] ?? 10) + (character.abilityBonuses[key] ?? 0);
    const totalScore = recordResolution(`ability.${key}`, baseScore);
    abilities[key] = {
      score: totalScore,
      modifier: abilityScoreToModifier(totalScore),
    };
  }

  const saves = {} as Record<AbilityKey, number>;
  for (const key of ABILITY_KEYS) {
    const proficient = character.savingThrowProficiencies.includes(key);
    const baseSave = abilities[key].modifier + (proficient ? proficiencyBonus : 0);
    saves[key] = recordResolution(`save.${key}`, baseSave);
  }

  const skills: Record<string, number> = {};
  for (const [skill, ability] of Object.entries(SKILL_ABILITY_MAP)) {
    const isExpertise = character.expertiseSkills.includes(skill);
    const isProficient = character.proficientSkills.includes(skill);
    const profMult = isExpertise ? 2 : isProficient ? 1 : 0;
    const baseSkill = abilities[ability].modifier + profMult * proficiencyBonus;
    skills[skill] = recordResolution(`skill.${skill}`, baseSkill);
  }

  const baseAc = computeBaseAc(abilities.dex.modifier, equippedArmorBase, equippedShieldBonus);
  const ac = recordResolution('ac', baseAc);
  const maxHp = Math.max(1, recordResolution('maxHp', character.hp.max));
  const initiative = recordResolution('initiative', abilities.dex.modifier);

  const walk = Math.max(0, recordResolution('speed.walk', options.baseWalkSpeed ?? 30));
  const fly = Math.max(0, recordResolution('speed.fly', 0));
  const swim = Math.max(0, recordResolution('speed.swim', 0));
  const climb = Math.max(0, recordResolution('speed.climb', 0));

  const spellAbility: AbilityKey =
    options.spellcastingAbility ??
    (['int', 'wis', 'cha'] as const).reduce((best, cur) =>
      abilities[cur].modifier > abilities[best].modifier ? cur : best,
    );
  const spellMod = abilities[spellAbility].modifier;
  const spellSaveDc = recordResolution('spellSaveDc', 8 + proficiencyBonus + spellMod);
  const spellAttackBonus = recordResolution('spellAttackBonus', proficiencyBonus + spellMod);

  recordResolution('attackBonus', 0);
  recordResolution('damageBonus', 0);

  return {
    totalLevel: context.totalLevel,
    proficiencyBonus,
    abilities,
    saves,
    skills,
    ac,
    maxHp,
    initiative,
    speed: { walk, fly, swim, climb },
    spellSaveDc,
    spellAttackBonus,
    breakdowns: breakdowns as Record<StatTarget, StatBreakdown>,
    advantageStates,
  };
}
