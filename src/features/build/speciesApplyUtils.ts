import type { Modifier, Spell } from '@/types';
import { SRD_SPELLS } from '@/data';
import { detectMechanicsFromProse } from '@/utils/homebrewMarkdownMechanics';
import { parseModifierRules } from '@/utils/modifierParser';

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
