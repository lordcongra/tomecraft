import { replaceTaggedModifiers } from '@/features/build/classUtils';
export { parseResolvedTokensToInput } from '@/features/build/grantResolverHelpers';
import type {
  AbilityKey,
  Character,
  Modifier,
  ResourcePool,
  Spell,
  TraitChoiceGrant,
  TraitSpellGrant,
} from '@/types';
import type { CatalogFeat, CatalogSpecies, CatalogSpell } from '@/utils/catalogResolver';
import { ABILITY_KEYS, SKILL_ABILITY_MAP } from '@/utils/statResolver';

export interface GrantSource {
  sourceKey: string;
  label: string;
  kind: 'feat' | 'species-trait';
  featId?: string;
  spellGrants: TraitSpellGrant[];
  choices: TraitChoiceGrant[];
}

export interface GrantResolutionInput {
  /** Selected spell IDs per spellGrant index (aligned with source.spellGrants). */
  spellsByGrantIndex: Record<number, string[]>;
  /** Selected spellcasting ability when any spellGrant has abilityRule === 'choice'. */
  spellcastingAbility?: 'int' | 'wis' | 'cha';
  /** Selected values per choice index (aligned with source.choices). */
  choicesByIndex: Record<number, string[]>;
}

export const ALL_SKILL_SLUGS: readonly string[] = Object.keys(SKILL_ABILITY_MAP);

export function formatSkillLabel(slug: string): string {
  return slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/**
 * Filter a resolved spell catalog to spells eligible for a given TraitSpellGrant.
 */
export function filterSpellsForGrant(
  spellCatalog: readonly CatalogSpell[],
  grant: TraitSpellGrant,
  chosenAbility?: 'int' | 'wis' | 'cha',
): CatalogSpell[] {
  if (grant.spellName) {
    const target = grant.spellName.trim().toLowerCase();
    return spellCatalog.filter(
      (s) => s.name.toLowerCase() === target || s.id.toLowerCase() === target,
    );
  }

  const mappedLists =
    chosenAbility && grant.abilitySpellListMap
      ? grant.abilitySpellListMap[chosenAbility]?.map((c) => c.toLowerCase())
      : undefined;

  return spellCatalog.filter((spell) => {
    if (grant.spellLevel !== undefined && spell.level !== grant.spellLevel) {
      return false;
    }
    if (mappedLists && mappedLists.length > 0) {
      if (!spell.classes?.some((c) => mappedLists.includes(c.toLowerCase()))) {
        return false;
      }
    } else if (grant.spellList && grant.spellList.toLowerCase() !== 'any') {
      const targetClass = grant.spellList.toLowerCase();
      if (!spell.classes?.some((c) => c.toLowerCase() === targetClass)) {
        return false;
      }
    }
    if (grant.schools && grant.schools.length > 0) {
      const allowed = grant.schools.map((sch) => sch.toLowerCase());
      if (!allowed.includes(spell.school.toLowerCase())) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Prune selected spell IDs across a GrantSource's spellGrants when switching casting ability.
 */
export function pruneSpellsForAbility(
  source: GrantSource,
  spellsByGrantIndex: Record<number, string[]>,
  spellCatalog: readonly CatalogSpell[],
  ability: 'int' | 'wis' | 'cha',
): Record<number, string[]> {
  const next: Record<number, string[]> = {};
  source.spellGrants.forEach((grant, idx) => {
    const current = spellsByGrantIndex[idx] ?? [];
    if (current.length === 0) return;
    const validIds = new Set(filterSpellsForGrant(spellCatalog, grant, ability).map((s) => s.id));
    const kept = current.filter((id) => validIds.has(id));
    if (kept.length > 0) next[idx] = kept;
  });
  return next;
}

/**
 * Collect all feat and species-trait grant sources currently on a character.
 */
export function collectCharacterGrantSources(
  character: Character,
  featCatalog: readonly CatalogFeat[],
  speciesCatalog: readonly CatalogSpecies[],
): GrantSource[] {
  const sources: GrantSource[] = [];

  for (const feat of character.feats) {
    const match = featCatalog.find((f) => f.name.toLowerCase() === feat.name.toLowerCase());
    if (!match) continue;
    const spellGrants = match.spellGrants ?? [];
    const choices = match.choices ?? [];
    if (spellGrants.length === 0 && choices.length === 0) continue;

    sources.push({
      sourceKey: `feat:${feat.id}`,
      label: feat.name,
      kind: 'feat',
      featId: match.id,
      spellGrants,
      choices,
    });
  }

  const speciesName = character.species.trim().toLowerCase();
  const matchedSpecies = speciesName
    ? speciesCatalog.find((s) => s.name.toLowerCase() === speciesName)
    : undefined;

  if (matchedSpecies?.traitDetails) {
    for (const trait of matchedSpecies.traitDetails) {
      const traitRank = character.speciesTraitRanks?.[trait.id] ?? 1;
      const unlockedSubs = (trait.subTraits ?? []).filter((s) => traitRank >= (s.unlockAtRank ?? 1));
      const spellGrants = [...(trait.spellGrants ?? []), ...unlockedSubs.flatMap((s) => s.spellGrants ?? [])];
      const choices = [...(trait.choices ?? []), ...unlockedSubs.flatMap((s) => s.choices ?? [])];
      if (spellGrants.length === 0 && choices.length === 0) continue;
      sources.push({
        sourceKey: `species:${matchedSpecies.id}:${trait.id}`,
        label: `${matchedSpecies.name}: ${trait.name}`,
        kind: 'species-trait',
        spellGrants,
        choices,
      });
    }
  }

  return sources;
}

export function isGrantSourceResolved(character: Character, source: GrantSource): boolean {
  const tokens = character.resolvedChoices?.[source.sourceKey];
  if (!tokens || tokens.length === 0) return false;

  const expectedSpells = source.spellGrants.reduce((sum, g) => sum + (g.count ?? 1), 0);
  const actualSpells = tokens.filter((t) => t.startsWith('spell:')).length;
  if (actualSpells < expectedSpells) return false;

  const needsCastingAbility = source.spellGrants.some((g) => g.abilityRule === 'choice');
  if (needsCastingAbility && !tokens.some((t) => t.startsWith('spellcastingAbility:'))) {
    return false;
  }

  const expectedChoices = source.choices.reduce((sum, c) => sum + c.count, 0);
  const actualChoices = tokens.filter(
    (t) =>
      t.startsWith('ability:') ||
      t.startsWith('skill:') ||
      t.startsWith('expertise:') ||
      t.startsWith('choice:'),
  ).length;

  return actualChoices >= expectedChoices;
}

export function getPendingGrantSources(
  character: Character,
  featCatalog: readonly CatalogFeat[],
  speciesCatalog: readonly CatalogSpecies[],
): GrantSource[] {
  return collectCharacterGrantSources(character, featCatalog, speciesCatalog).filter(
    (source) => !isGrantSourceResolved(character, source),
  );
}

function getOtherSourcesTokenSet(character: Character, excludeSourceKey: string): Set<string> {
  const set = new Set<string>();
  const map = character.resolvedChoices ?? {};
  for (const [key, tokens] of Object.entries(map)) {
    if (key === excludeSourceKey) continue;
    for (const token of tokens) {
      set.add(token);
    }
  }
  return set;
}

/**
 * Apply or replace a GrantSource's resolved picks onto a Character.
 */
export function applyGrantResolution(
  character: Character,
  source: GrantSource,
  input: GrantResolutionInput,
  spellCatalog: readonly CatalogSpell[],
): Character {
  const prevTokens = character.resolvedChoices?.[source.sourceKey] ?? [];
  const otherTokens = getOtherSourcesTokenSet(character, source.sourceKey);
  const nextTokens: string[] = [];

  // 1. Replace spells from prior resolution of this source
  const prevSpellIds = new Set(
    prevTokens
      .filter((t) => t.startsWith('spell:') && !otherTokens.has(t))
      .map((t) => t.slice('spell:'.length)),
  );
  const nextSpells: Spell[] = character.spells.filter((s) => !prevSpellIds.has(s.id));
  const existingSpellIds = new Set(nextSpells.map((s) => s.id));
  const freeCastSpellNames: string[] = [];
  let freeCastReset: 'short-rest' | 'long-rest' | null = null;

  source.spellGrants.forEach((grant, idx) => {
    const chosenIds = grant.spellName
      ? filterSpellsForGrant(spellCatalog, grant).map((s) => s.id)
      : (input.spellsByGrantIndex[idx] ?? []);

    for (const spellId of chosenIds) {
      nextTokens.push(`spell:${spellId}`);
      const catalogSpell = spellCatalog.find((s) => s.id === spellId);
      if (catalogSpell) {
        if (!existingSpellIds.has(catalogSpell.id)) {
          nextSpells.push({
            ...catalogSpell,
            prepared: true,
            alwaysPrepared: grant.alwaysPrepared ?? true,
          });
          existingSpellIds.add(catalogSpell.id);
        }
        if (grant.castFrequency && grant.castFrequency !== 'at-will') {
          freeCastSpellNames.push(catalogSpell.name);
          freeCastReset = grant.castFrequency === '1/Short Rest' ? 'short-rest' : 'long-rest';
        }
      } else if (grant.spellName) {
        const fallbackId = `grant-${source.sourceKey}-${grant.spellName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        if (!existingSpellIds.has(fallbackId)) {
          nextSpells.push({
            id: fallbackId,
            name: grant.spellName,
            level: (grant.spellLevel ?? 1) as Spell['level'],
            school: grant.schools?.[0] ?? 'evocation',
            castingTime: 'action',
            range: 'Self',
            components: { verbal: true, somatic: true },
            duration: 'Instantaneous',
            concentration: false,
            ritual: false,
            prepared: true,
            alwaysPrepared: grant.alwaysPrepared ?? true,
            description: `Granted by ${source.label}.`,
          });
          existingSpellIds.add(fallbackId);
        }
        if (grant.castFrequency && grant.castFrequency !== 'at-will') {
          freeCastSpellNames.push(grant.spellName);
          freeCastReset = grant.castFrequency === '1/Short Rest' ? 'short-rest' : 'long-rest';
        }
      }
    }
  });

  if (input.spellcastingAbility) {
    nextTokens.push(`spellcastingAbility:${input.spellcastingAbility}`);
  }

  // 2. Replace free-cast ResourcePool for this source
  const resourceId = `grant-res-${source.sourceKey}`;
  const nextResources: ResourcePool[] = character.resources.filter((r) => r.id !== resourceId);
  if (freeCastReset && freeCastSpellNames.length > 0) {
    nextResources.push({
      id: resourceId,
      name: `${source.label}: ${freeCastSpellNames.join(', ')}`,
      current: 1,
      max: 1,
      resetOn: freeCastReset,
      sourceLabel: source.label,
    });
  }

  // 3. Replace ability modifiers, skills, expertise, and resilient saving throws
  const prevSkills = new Set(
    prevTokens
      .filter((t) => t.startsWith('skill:') && !otherTokens.has(t))
      .map((t) => t.slice('skill:'.length)),
  );
  const prevExpertise = new Set(
    prevTokens
      .filter((t) => t.startsWith('expertise:') && !otherTokens.has(t))
      .map((t) => t.slice('expertise:'.length)),
  );
  const prevAbilities = new Set(
    prevTokens
      .filter((t) => t.startsWith('ability:') && !otherTokens.has(t))
      .map((t) => t.slice('ability:'.length) as AbilityKey),
  );

  const proficientSet = new Set(character.proficientSkills.filter((s) => !prevSkills.has(s)));
  const expertiseSet = new Set(character.expertiseSkills.filter((s) => !prevExpertise.has(s)));
  const saveSet = new Set<AbilityKey>(
    source.featId === 'resilient'
      ? character.savingThrowProficiencies.filter((a) => !prevAbilities.has(a))
      : character.savingThrowProficiencies,
  );

  const abilityCounts = new Map<AbilityKey, number>();
  const saveAdvMap = new Map<AbilityKey, string | undefined>();

  source.choices.forEach((choice, idx) => {
    const picks = input.choicesByIndex[idx] ?? [];
    for (const pick of picks) {
      if (choice.kind === 'ability') {
        const key = pick as AbilityKey;
        if (ABILITY_KEYS.includes(key)) {
          nextTokens.push(`ability:${key}`);
          abilityCounts.set(key, (abilityCounts.get(key) ?? 0) + 1);
          if (source.featId === 'resilient') {
            saveSet.add(key);
          }
        }
      } else if (choice.kind === 'save-advantage') {
        const key = pick as AbilityKey;
        if (ABILITY_KEYS.includes(key)) {
          nextTokens.push(`choice:save-advantage:${key}`);
          saveAdvMap.set(key, choice.notes);
        }
      } else if (choice.kind === 'skill') {
        if (choice.proficiencyLevel === 'expertise') {
          nextTokens.push(`expertise:${pick}`);
          expertiseSet.add(pick);
        } else {
          nextTokens.push(`skill:${pick}`);
          proficientSet.add(pick);
        }
      } else {
        nextTokens.push(`choice:${choice.kind}:${pick}`);
      }
    }
  });

  const grantModifiers: Modifier[] = [];
  for (const [ability, count] of abilityCounts.entries()) {
    grantModifiers.push({
      id: `grant-${source.sourceKey}-ability-${ability}`,
      sourceId: `grant:${source.sourceKey}`,
      sourceLabel: source.label,
      target: `ability.${ability}`,
      value: count,
      stacking: 'stack',
    });
  }
  for (const [ability, notes] of saveAdvMap.entries()) {
    grantModifiers.push({
      id: `grant-${source.sourceKey}-save-adv-${ability}`,
      sourceId: `grant:${source.sourceKey}`,
      sourceLabel: source.label,
      target: `save.${ability}`,
      value: 0,
      stacking: 'advantage',
      ...(notes ? { notes } : {}),
    });
  }

  return {
    ...character,
    spells: nextSpells,
    resources: nextResources,
    proficientSkills: [...proficientSet],
    expertiseSkills: [...expertiseSet],
    savingThrowProficiencies: [...saveSet],
    customModifiers: replaceTaggedModifiers(
      character.customModifiers,
      `grant:${source.sourceKey}`,
      grantModifiers,
    ),
    resolvedChoices: {
      ...(character.resolvedChoices ?? {}),
      [source.sourceKey]: nextTokens,
    },
  };
}
