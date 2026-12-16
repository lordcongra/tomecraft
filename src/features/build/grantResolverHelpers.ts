import type { GrantResolutionInput, GrantSource } from '@/features/build/grantResolverUtils';

/**
 * Parse existing resolvedChoices tokens back into a GrantResolutionInput for editing.
 */
export function parseResolvedTokensToInput(
  source: GrantSource,
  tokens: readonly string[] | undefined,
): GrantResolutionInput {
  const spellsByGrantIndex: Record<number, string[]> = {};
  const choicesByIndex: Record<number, string[]> = {};
  let spellcastingAbility: 'int' | 'wis' | 'cha' | undefined;

  if (!tokens) {
    return { spellsByGrantIndex, choicesByIndex };
  }

  const spellTokens = tokens.filter((t) => t.startsWith('spell:')).map((t) => t.slice('spell:'.length));
  let spellCursor = 0;
  source.spellGrants.forEach((grant, idx) => {
    const count = grant.count ?? 1;
    spellsByGrantIndex[idx] = spellTokens.slice(spellCursor, spellCursor + count);
    spellCursor += count;
  });

  const abilityToken = tokens.find((t) => t.startsWith('spellcastingAbility:'));
  if (abilityToken) {
    const val = abilityToken.slice('spellcastingAbility:'.length);
    if (val === 'int' || val === 'wis' || val === 'cha') {
      spellcastingAbility = val;
    }
  }

  const choiceTokens = tokens.filter(
    (t) =>
      t.startsWith('ability:') ||
      t.startsWith('skill:') ||
      t.startsWith('expertise:') ||
      t.startsWith('choice:'),
  );
  let choiceCursor = 0;
  source.choices.forEach((choice, idx) => {
    const slice = choiceTokens.slice(choiceCursor, choiceCursor + choice.count);
    choicesByIndex[idx] = slice.map((t) => {
      const parts = t.split(':');
      return parts[parts.length - 1];
    });
    choiceCursor += choice.count;
  });

  return { spellsByGrantIndex, spellcastingAbility, choicesByIndex };
}
