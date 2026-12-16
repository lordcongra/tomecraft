import type { Modifier, ResourcePool, Spell, TraitResourceGrant } from '@/types';
import { SRD_SPELLS } from '@/data';
import { detectMechanicsFromProse } from '@/utils/homebrewMarkdownMechanics';
import { parseModifierRules } from '@/utils/modifierParser';
import type { ResolvedCharacterStats } from '@/utils/statResolver';

export function collectSkillGrantsFromProse(
  prose: string | undefined,
  proficientSet: Set<string>,
  expertiseSet: Set<string>,
): void {
  if (!prose) return;
  const detected = detectMechanicsFromProse(prose);
  if (detected.suggestedShorthand.length === 0) return;
  const parsed = parseModifierRules(detected.suggestedShorthand.join('\n'));
  for (const grant of parsed.proficiencies) {
    if (!grant.target.startsWith('skill.')) continue;
    const slug = grant.target.slice('skill.'.length);
    if (grant.kind === 'expertise') {
      expertiseSet.add(slug);
    } else {
      proficientSet.add(slug);
    }
  }
}

export function collectSkillGrantsFromModifiers(
  modifiers: readonly Modifier[],
  proficientSet: Set<string>,
  expertiseSet: Set<string>,
): void {
  for (const mod of modifiers) {
    if (!mod.target.startsWith('skill.')) continue;
    const slug = mod.target.slice('skill.'.length);
    const hint = `${mod.notes ?? ''} ${mod.id}`.toLowerCase();
    if (hint.includes('expertise')) {
      expertiseSet.add(slug);
    } else if (hint.includes('proficiency')) {
      proficientSet.add(slug);
    }
  }
}

export function resolveInnateSpell(spellName: string): Spell {
  const lower = spellName.trim().toLowerCase();
  const srdMatch = SRD_SPELLS.find(
    (s) => s.name.toLowerCase() === lower || s.id.toLowerCase() === lower,
  );
  if (srdMatch) {
    return {
      ...srdMatch,
      prepared: true,
      alwaysPrepared: true,
    };
  }
  const slug = lower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return {
    id: `species-spell-${slug}`,
    name: spellName.trim(),
    level: 0,
    school: 'evocation',
    castingTime: 'action',
    range: 'Self',
    components: { verbal: true, somatic: true },
    duration: 'Instantaneous',
    concentration: false,
    ritual: false,
    prepared: true,
    alwaysPrepared: true,
    description: 'Innate spell granted by species trait.',
  };
}

export function buildSpeciesResourcePool(
  id: string,
  name: string,
  sourceLabel: string,
  resource: TraitResourceGrant,
  stats: ResolvedCharacterStats,
): ResourcePool {
  let max = 1;
  if (resource.usesFormula === 'pb') {
    max = stats.proficiencyBonus;
  } else if (resource.usesFormula === '2x-pb') {
    max = stats.proficiencyBonus * 2;
  } else if (resource.usesFormula === 'ability-mod') {
    const mod = resource.ability ? stats.abilities[resource.ability].modifier : 1;
    max = Math.max(1, mod);
  }
  return {
    id,
    name,
    current: max,
    max,
    resetOn: resource.recharge === 'short' ? 'short-rest' : 'long-rest',
    sourceLabel,
  };
}
