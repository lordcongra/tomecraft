import { SRD_WEAPON_MASTERY_MAP } from '@/data/srdMasteries';
import type { Character, Spell } from '@/types';
import type { CatalogSpecies } from '@/utils/catalogResolver';
import {
  ABILITY_LABELS,
  STANDARD_2024_MANEUVERS,
  STANDARD_2024_REACTIONS,
  type PrintSheetData,
  type PrintSheetInput,
  type PrintSpellEntry,
  type PrintTraitEntry,
  type PrintWeaponAttack,
} from '@/utils/printSheetTypes';
import { ABILITY_KEYS, SKILL_ABILITY_MAP } from '@/utils/statResolver';

export type {
  PrintSheetData,
  PrintSheetInput,
  PrintSpellEntry,
  PrintTraitEntry,
  PrintWeaponAttack,
} from '@/utils/printSheetTypes';

function formatSkillName(skillId: string): string {
  return skillId
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatComponents(spell: Spell): string {
  const parts: string[] = [];
  if (spell.components.verbal) parts.push('V');
  if (spell.components.somatic) parts.push('S');
  if (spell.components.material) parts.push(`M (${spell.components.material})`);
  return parts.join(', ');
}

function toPrintSpell(spell: Spell): PrintSpellEntry {
  return {
    id: spell.id,
    name: spell.name,
    level: spell.level,
    school: spell.school,
    castingTime: spell.castingTime,
    range: spell.range,
    duration: spell.duration,
    concentration: spell.concentration,
    ritual: spell.ritual,
    components: formatComponents(spell),
    description: spell.description,
    higherLevels: spell.higherLevels,
  };
}

function extractResistancesAndImmunities(
  character: Character,
  species?: CatalogSpecies,
): string[] {
  const found = new Set<string>();
  const textSources: Array<{ label: string; text: string }> = [];

  if (species?.traitDetails) {
    for (const trait of species.traitDetails) {
      textSources.push({ label: trait.name, text: `${trait.name}: ${trait.description}` });
      for (const sub of trait.subTraits ?? []) {
        textSources.push({ label: sub.name, text: `${sub.name}: ${sub.description}` });
      }
    }
  } else if (species?.traits) {
    for (const trait of species.traits) {
      textSources.push({ label: trait, text: trait });
    }
  }

  for (const feat of character.feats) {
    if (feat.notes) {
      textSources.push({ label: feat.name, text: `${feat.name}: ${feat.notes}` });
    }
  }

  for (const item of character.inventory) {
    if (item.equipped && item.notes) {
      textSources.push({ label: item.name, text: `${item.name}: ${item.notes}` });
    }
  }

  const pattern = /\b(resistance|resistances|immunity|immunities)\b/i;
  for (const src of textSources) {
    if (pattern.test(src.text)) {
      found.add(src.label);
    }
  }

  return Array.from(found);
}

function classifyFeatureEconomy(description: string): 'bonus-action' | 'reaction' | 'passive' {
  if (/\b(as a bonus action|with a bonus action)\b/i.test(description)) {
    return 'bonus-action';
  }
  if (/\b(as a reaction|use your reaction)\b/i.test(description)) {
    return 'reaction';
  }
  return 'passive';
}

export function buildPrintSheetData(input: PrintSheetInput): PrintSheetData {
  const { character, stats, species, classes = [], subclasses = [] } = input;

  const classSummary = character.classes
    .map((cls) => `${cls.className} ${cls.level}${cls.subclassName ? ` (${cls.subclassName})` : ''}`)
    .join(' / ');

  const hitDice = character.classes.map((cls) => ({
    className: cls.className,
    total: cls.level,
    remaining: Math.max(0, cls.level - cls.hitDiceUsed),
    die: `d${cls.hitDie}`,
  }));

  const abilities = ABILITY_KEYS.map((key) => ({
    key,
    label: ABILITY_LABELS[key],
    score: stats.abilities[key].score,
    modifier: stats.abilities[key].modifier,
  }));

  const savingThrows = ABILITY_KEYS.map((key) => ({
    key,
    label: ABILITY_LABELS[key],
    bonus: stats.saves[key],
    proficient: character.savingThrowProficiencies.includes(key),
  }));

  const weaponMasteries = character.weaponMasteries.map((id) => {
    const entry = SRD_WEAPON_MASTERY_MAP[id];
    return {
      id,
      name: entry?.name ?? id,
      trigger: entry?.trigger ?? '',
      summary: entry?.summary ?? '',
    };
  });

  const globalAttackBonus = stats.breakdowns.attackBonus?.total ?? 0;
  const globalDamageBonus = stats.breakdowns.damageBonus?.total ?? 0;
  const weaponAttackBonus = stats.abilities.str.modifier + stats.proficiencyBonus + globalAttackBonus;
  const weaponDamageBonus = stats.abilities.str.modifier + globalDamageBonus;

  const weapons = character.inventory.filter((item) => item.kind === 'weapon');
  const equippedWeapons = weapons.filter((item) => item.equipped);
  const displayWeapons = equippedWeapons.length > 0 ? equippedWeapons : weapons;

  const weaponAttacks: PrintWeaponAttack[] = displayWeapons.map((weapon) => {
    const dice = weapon.damageDice ?? '1d4';
    const dmgSign =
      weaponDamageBonus > 0 ? `+${weaponDamageBonus}` : weaponDamageBonus < 0 ? `${weaponDamageBonus}` : '';
    const masteryEntry = weapon.weaponMastery ? SRD_WEAPON_MASTERY_MAP[weapon.weaponMastery] : undefined;
    return {
      id: weapon.id,
      name: weapon.name,
      equipped: weapon.equipped,
      toHit: weaponAttackBonus,
      damageFormula: `${dice}${dmgSign}`,
      damageType: weapon.damageType ?? 'physical',
      mastery: masteryEntry?.name ?? weapon.weaponMastery,
      masteryUnlocked: weapon.weaponMastery
        ? character.weaponMasteries.includes(weapon.weaponMastery)
        : false,
      notes: weapon.notes,
    };
  });

  const activeSpells = character.spells.filter(
    (spell) => spell.prepared || spell.alwaysPrepared || spell.level === 0,
  );

  const actionSpells = activeSpells.filter((s) => s.castingTime === 'action').map(toPrintSpell);
  const bonusActionSpells = activeSpells
    .filter((s) => s.castingTime === 'bonus-action')
    .map(toPrintSpell);
  const reactionSpells = activeSpells.filter((s) => s.castingTime === 'reaction').map(toPrintSpell);

  const actionTraits: PrintTraitEntry[] = [];
  const bonusActionTraits: PrintTraitEntry[] = [];
  const reactionTraits: PrintTraitEntry[] = [];
  const passiveTraits: PrintTraitEntry[] = [];

  const routeTrait = (entry: PrintTraitEntry, economy?: string) => {
    if (economy === 'action') actionTraits.push(entry);
    else if (economy === 'bonus-action') bonusActionTraits.push(entry);
    else if (economy === 'reaction') reactionTraits.push(entry);
    else passiveTraits.push(entry);
  };

  if (species) {
    if (species.traitDetails && species.traitDetails.length > 0) {
      for (const trait of species.traitDetails) {
        routeTrait(
          {
            id: `species-${trait.id}`,
            name: trait.name,
            source: species.name,
            description: trait.description,
          },
          trait.actionEconomy,
        );
        for (const sub of trait.subTraits ?? []) {
          routeTrait(
            {
              id: `species-sub-${sub.id}`,
              name: sub.name,
              source: `${species.name} — ${trait.name}`,
              description: sub.description,
            },
            sub.actionEconomy,
          );
        }
      }
    } else {
      species.traits.forEach((traitName, idx) => {
        passiveTraits.push({
          id: `species-trait-${idx}`,
          name: traitName,
          source: species.name,
          description: species.description,
        });
      });
    }
  }

  for (const cls of character.classes) {
    const matchedClass = classes.find((c) => c.id === cls.classId);
    const matchedSub = subclasses.find(
      (s) => s.parentClassId === cls.classId && s.id === cls.subclassId,
    );

    const unlockedClassFeatures =
      matchedClass?.featuresByLevel?.filter((f) => f.level <= cls.level) ?? [];
    for (const feat of unlockedClassFeatures) {
      const bucket = classifyFeatureEconomy(feat.description);
      routeTrait(
        {
          id: `class-${cls.classId}-${feat.level}-${feat.name}`,
          name: feat.name,
          source: `${cls.className} (Lv ${feat.level})`,
          description: feat.description,
        },
        bucket,
      );
    }

    const unlockedSubFeatures =
      matchedSub?.featuresByLevel?.filter((f) => f.level <= cls.level) ?? [];
    if (unlockedSubFeatures.length > 0) {
      for (const feat of unlockedSubFeatures) {
        const bucket = classifyFeatureEconomy(feat.description);
        routeTrait(
          {
            id: `subclass-${cls.subclassId}-${feat.level}-${feat.name}`,
            name: feat.name,
            source: `${cls.subclassName ?? matchedSub?.name ?? 'Subclass'} (Lv ${feat.level})`,
            description: feat.description,
          },
          bucket,
        );
      }
    } else if (matchedSub) {
      passiveTraits.push({
        id: `subclass-${matchedSub.id}`,
        name: matchedSub.name,
        source: cls.className,
        description: matchedSub.description,
      });
    }
  }

  const slotMap = new Map<number, { current: number; max: number }>();
  for (const slot of character.spellSlots) {
    slotMap.set(slot.level, { current: slot.current, max: slot.max });
  }

  const spellLevels: PrintSheetData['spellsByLevel']['levels'] = [];
  for (let level = 0; level <= 9; level += 1) {
    const spellsAtLevel = character.spells
      .filter((s) => s.level === level)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(toPrintSpell);
    if (spellsAtLevel.length > 0) {
      const slotInfo = level > 0 ? slotMap.get(level) : undefined;
      spellLevels.push({
        level,
        label: level === 0 ? 'Cantrips' : `Level ${level}`,
        slotsCurrent: slotInfo?.current,
        slotsMax: slotInfo?.max,
        spells: spellsAtLevel,
      });
    }
  }

  const skills = Object.entries(SKILL_ABILITY_MAP).map(([id, ability]) => ({
    id,
    name: formatSkillName(id),
    ability,
    bonus: stats.skills[id] ?? 0,
    proficient: character.proficientSkills.includes(id),
    expertise: character.expertiseSkills.includes(id),
  }));

  const feats = character.feats.map((feat) => ({
    id: feat.id,
    name: feat.name,
    category: feat.category,
    sourceLabel: feat.sourceLabel,
    description: feat.notes ?? '',
  }));

  return {
    identity: {
      name: character.name,
      level: stats.totalLevel,
      speciesName: species?.name ?? character.species,
      classSummary,
      background: character.background,
      size: species?.size,
      creatureType: species?.creatureType,
      heroicInspiration: character.heroicInspiration,
      exhaustion: character.exhaustion,
      conditions: character.conditions,
      concentratingOn: character.concentratingOn,
    },
    combatVitals: {
      ac: stats.ac,
      maxHp: stats.maxHp,
      currentHp: character.hp.current,
      tempHp: character.hp.temp,
      hitDice,
      initiative: stats.initiative,
      proficiencyBonus: stats.proficiencyBonus,
      speeds: { ...stats.speed },
      darkvision: species?.darkvision ?? null,
      abilities,
      savingThrows,
      resistancesAndImmunities: extractResistancesAndImmunities(character, species),
      weaponMasteries,
      resources: character.resources.map((r) => ({
        id: r.id,
        name: r.name,
        current: r.current,
        max: r.max,
        resetOn: r.resetOn,
      })),
      spellSlots: character.spellSlots.map((s) => ({
        level: s.level,
        current: s.current,
        max: s.max,
      })),
    },
    actions: {
      weaponAttacks,
      standardManeuvers: [...STANDARD_2024_MANEUVERS],
      spells: actionSpells,
      traits: actionTraits,
    },
    bonusActions: {
      spells: bonusActionSpells,
      traits: bonusActionTraits,
    },
    reactions: {
      standardReactions: [...STANDARD_2024_REACTIONS],
      spells: reactionSpells,
      traits: reactionTraits,
    },
    spellsByLevel: {
      spellSaveDc: stats.spellSaveDc,
      spellAttackBonus: stats.spellAttackBonus,
      levels: spellLevels,
    },
    skillsFeatsAndPassives: {
      skills,
      feats,
      passiveTraits,
    },
  };
}
