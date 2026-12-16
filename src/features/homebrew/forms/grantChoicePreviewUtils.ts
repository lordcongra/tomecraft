import { SRD_CLASSES } from '@/data';
import type {
  SpellcastingAbilityRule,
  TraitChoiceGrant,
  TraitChoiceKind,
  TraitSpellGrant,
} from '@/types';

export const SPELLCASTING_CLASS_OPTIONS = SRD_CLASSES.filter((cls) =>
  Boolean(cls.spellcastingAbility),
);

export const CHOICE_KIND_OPTIONS: ReadonlyArray<{ value: TraitChoiceKind; label: string }> = [
  { value: 'ability', label: 'Ability Score' },
  { value: 'save-advantage', label: 'Save Advantage' },
  { value: 'skill', label: 'Skill' },
  { value: 'tool', label: 'Tool' },
  { value: 'language', label: 'Language' },
  { value: 'damage-type', label: 'Damage Type' },
  { value: 'spell', label: 'Spell' },
];

export const ABILITY_RULE_OPTIONS: ReadonlyArray<{
  value: SpellcastingAbilityRule | '';
  label: string;
}> = [
  { value: '', label: 'Default' },
  { value: 'choice', label: 'Player Choice (INT/WIS/CHA)' },
  { value: 'class-tied', label: 'Class-Tied' },
  { value: 'int', label: 'INT' },
  { value: 'wis', label: 'WIS' },
  { value: 'cha', label: 'CHA' },
];

export const CAST_FREQUENCY_OPTIONS: ReadonlyArray<{
  value: NonNullable<TraitSpellGrant['castFrequency']> | '';
  label: string;
}> = [
  { value: '', label: 'Standard (Slot / Known)' },
  { value: '1/Long Rest', label: '1/Long Rest' },
  { value: '1/Short Rest', label: '1/Short Rest' },
  { value: 'at-will', label: 'At Will' },
];

export function formatSpellGrantPreview(grant: TraitSpellGrant): string {
  const count = grant.count ?? 1;
  const extras: string[] = [];
  if (grant.castFrequency) extras.push(grant.castFrequency);
  if (grant.abilityRule) {
    extras.push(
      grant.abilityRule === 'choice'
        ? 'INT/WIS/CHA choice'
        : grant.abilityRule === 'class-tied'
          ? 'class-tied ability'
          : grant.abilityRule.toUpperCase(),
    );
  }
  if (grant.alwaysPrepared) extras.push('Always Prepared');

  const suffix = extras.length > 0 ? ` (${extras.join(', ')})` : '';

  if (grant.spellName?.trim()) {
    return `Grant ${grant.spellName.trim()}${suffix}`;
  }

  const levelLabel =
    grant.spellLevel === undefined
      ? 'spell'
      : grant.spellLevel === 0
        ? count === 1
          ? 'cantrip'
          : 'cantrips'
        : count === 1
          ? `level ${grant.spellLevel} spell`
          : `level ${grant.spellLevel} spells`;

  const mappedLists = grant.abilitySpellListMap
    ? Object.entries(grant.abilitySpellListMap)
        .filter(([, lists]) => lists && lists.length > 0)
        .map(([ab, lists]) => `${ab.toUpperCase()}: ${(lists ?? []).join('/')}`)
        .join('; ')
    : '';

  const listLabel =
    grant.spellList && grant.spellList !== 'any'
      ? ` from ${grant.spellList}`
      : mappedLists
        ? ` from [${mappedLists}]`
        : '';

  return `Pick ${count} ${levelLabel}${listLabel}${suffix}`;
}

export function formatChoiceGrantPreview(choice: TraitChoiceGrant): string {
  const kindLabel =
    CHOICE_KIND_OPTIONS.find((k) => k.value === choice.kind)?.label ?? choice.kind;
  const plural = choice.count === 1 ? kindLabel : `${kindLabel}s`;
  const profLabel =
    choice.proficiencyLevel === 'expertise'
      ? ' (Expertise)'
      : choice.proficiencyLevel === 'proficiency'
        ? ' (Proficiency)'
        : '';
  const optionsLabel =
    choice.options && choice.options.length > 0
      ? ` from [${choice.options.join(', ')}]`
      : '';
  const notesLabel = choice.notes ? ` (${choice.notes})` : '';

  return `Choose ${choice.count} ${plural}${profLabel}${optionsLabel}${notesLabel}`;
}

export function formatGrantChoicePreview(
  spellGrants: readonly TraitSpellGrant[],
  choices: readonly TraitChoiceGrant[],
): string[] {
  return [
    ...spellGrants.map(formatSpellGrantPreview),
    ...choices.map(formatChoiceGrantPreview),
  ];
}
