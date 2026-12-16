import type {
  AbilityKey,
  Adapter2014Report,
  Character,
  HomebrewEntry,
  HomebrewPack,
  Modifier,
} from '@/types';
import { ABILITY_KEYS } from '@/utils/statResolver';

export type BackgroundAsiChoice =
  | {
      mode: '2-1';
      plusTwo: AbilityKey;
      plusOne: AbilityKey;
    }
  | {
      mode: '1-1-1';
      abilities: [AbilityKey, AbilityKey, AbilityKey];
    };

export interface AdaptPackOptions {
  asiChoice?: BackgroundAsiChoice;
}

export interface AdaptPackResult {
  pack: HomebrewPack;
  report: Adapter2014Report;
}

export interface AdaptCharacterResult {
  character: Character;
  report: Adapter2014Report;
}

function emptyAbilityRecord(): Record<AbilityKey, number> {
  return { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
}

/**
 * Validate and build a 2024 Background ASI bonus map (+2/+1 or +1/+1/+1).
 */
export function buildBackgroundAsiBonuses(choice: BackgroundAsiChoice): Record<AbilityKey, number> {
  const bonuses = emptyAbilityRecord();
  if (choice.mode === '2-1') {
    if (choice.plusTwo === choice.plusOne) {
      throw new Error('2024 Background +2/+1 ASI must target two distinct abilities.');
    }
    bonuses[choice.plusTwo] = 2;
    bonuses[choice.plusOne] = 1;
    return bonuses;
  }

  const unique = new Set(choice.abilities);
  if (unique.size !== 3) {
    throw new Error('2024 Background +1/+1/+1 ASI must target three distinct abilities.');
  }
  for (const ability of choice.abilities) {
    bonuses[ability] = 1;
  }
  return bonuses;
}

function isLegacyRacialAsiModifier(mod: Modifier, entryName: string): boolean {
  if (!mod.target.startsWith('ability.')) {
    return false;
  }
  const contextText = `${entryName} ${mod.sourceLabel} ${mod.notes ?? ''}`.toLowerCase();
  return (
    contextText.includes('2014') ||
    contextText.includes('racial') ||
    contextText.includes('species') ||
    contextText.includes('ability score increase') ||
    contextText.includes('asi')
  );
}

function buildBackgroundAsiEntry(packId: string, choice: BackgroundAsiChoice): HomebrewEntry {
  const bonuses = buildBackgroundAsiBonuses(choice);
  const modifiers: Modifier[] = ABILITY_KEYS.filter((k) => bonuses[k] > 0).map((key) => ({
    id: `${packId}-bg-asi-${key}`,
    sourceId: `${packId}-bg-asi`,
    sourceLabel: '2024 Background ASI',
    target: `ability.${key}`,
    value: bonuses[key],
    stacking: 'stack',
  }));

  return {
    id: `${packId}-bg-asi`,
    kind: 'feat',
    name: '2024 Background Ability Score Increases',
    description:
      choice.mode === '2-1'
        ? `Background ASI: +2 ${choice.plusTwo.toUpperCase()}, +1 ${choice.plusOne.toUpperCase()}.`
        : `Background ASI: +1 ${choice.abilities.map((a) => a.toUpperCase()).join(', +1 ')}.`,
    modifiers,
  };
}

/**
 * Adapt a 2014 HomebrewPack to 2024 rules by stripping fixed racial ASIs
 * and optionally routing them to a 2024 Background +2/+1 or +1/+1/+1 entry.
 */
export function adaptPack2014To2024(
  pack: HomebrewPack,
  options: AdaptPackOptions = {},
): AdaptPackResult {
  const appliedRules: string[] = [];
  const warnings: string[] = [];
  let convertedCount = 0;

  const updatedEntries: HomebrewEntry[] = pack.entries.map((entry) => {
    if (entry.kind !== 'feat') {
      return entry;
    }

    const retained: Modifier[] = [];
    let strippedCount = 0;
    for (const mod of entry.modifiers) {
      if (isLegacyRacialAsiModifier(mod, entry.name)) {
        strippedCount += 1;
      } else {
        retained.push(mod);
      }
    }

    if (strippedCount > 0) {
      convertedCount += 1;
      appliedRules.push(`Stripped ${strippedCount} fixed 2014 racial ASI modifier(s) from "${entry.name}".`);
      return { ...entry, modifiers: retained };
    }

    return entry;
  });

  if (options.asiChoice) {
    updatedEntries.push(buildBackgroundAsiEntry(pack.id, options.asiChoice));
    appliedRules.push(`Routed ASIs to 2024 Background (${options.asiChoice.mode}).`);
  } else if (convertedCount > 0) {
    warnings.push('Fixed racial ASIs were stripped; select a 2024 Background (+2/+1 or +1/+1/+1) during character creation.');
  }

  return {
    pack: {
      ...pack,
      ruleset: '2014-adapted',
      entries: updatedEntries,
    },
    report: {
      packId: pack.id,
      convertedCount,
      warnings,
      appliedRules,
    },
  };
}

/**
 * Adapt an existing Character's 2014 racial ASI feats into 2024 Background abilityBonuses.
 */
export function adaptCharacter2014Asi(
  character: Character,
  asiChoice: BackgroundAsiChoice,
): AdaptCharacterResult {
  const appliedRules: string[] = [];
  const warnings: string[] = [];
  let convertedCount = 0;

  const updatedFeats = character.feats.map((feat) => {
    const retained: Modifier[] = [];
    let stripped = 0;
    for (const mod of feat.modifiers) {
      if (isLegacyRacialAsiModifier(mod, feat.name)) {
        stripped += 1;
      } else {
        retained.push(mod);
      }
    }
    if (stripped > 0) {
      convertedCount += 1;
      appliedRules.push(`Stripped ${stripped} fixed 2014 racial ASI modifier(s) from feat "${feat.name}".`);
      return { ...feat, modifiers: retained };
    }
    return feat;
  });

  const abilityBonuses = buildBackgroundAsiBonuses(asiChoice);
  appliedRules.push(`Applied 2024 Background ASI (${asiChoice.mode}) to character abilityBonuses.`);

  return {
    character: {
      ...character,
      feats: updatedFeats,
      abilityBonuses,
    },
    report: {
      packId: character.id,
      convertedCount,
      warnings,
      appliedRules,
    },
  };
}
