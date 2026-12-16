import type { Character } from '@/types';

/** Creates a blank level-0 character ready for customization. */
export function createBlankCharacter(): Character {
  return {
    id: `char-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: 'New Adventurer',
    species: '',
    background: '',
    classes: [],
    baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    abilityBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    hp: { current: 10, max: 10, temp: 0 },
    deathSaves: { successes: 0, failures: 0 },
    heroicInspiration: false,
    exhaustion: 0,
    conditions: [],
    proficientSkills: [],
    expertiseSkills: [],
    savingThrowProficiencies: [],
    weaponMasteries: [],
    feats: [],
    resources: [],
    spellSlots: [],
    spells: [],
    inventory: [],
    currency: { cp: 0, sp: 0, ep: 0, gp: 50, pp: 0 },
    customModifiers: [],
    notes: '',
    updatedAt: new Date().toISOString(),
  };
}
