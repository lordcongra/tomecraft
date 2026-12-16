import { createClassResourcePools } from '@/data';
import type { Character } from '@/types';

/** Creates a default level-1 Fighter character ready for editing or play. */
export function createBlankCharacter(): Character {
  return {
    id: `char-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: 'New Adventurer',
    species: 'Human',
    background: 'Wayfarer',
    classes: [{ classId: 'fighter', className: 'Fighter', level: 1, hitDie: 10, hitDiceUsed: 0 }],
    baseAbilities: { str: 15, dex: 14, con: 13, int: 10, wis: 12, cha: 8 },
    abilityBonuses: { str: 2, dex: 1, con: 0, int: 0, wis: 0, cha: 0 },
    hp: { current: 12, max: 12, temp: 0 },
    deathSaves: { successes: 0, failures: 0 },
    heroicInspiration: true,
    exhaustion: 0,
    conditions: [],
    proficientSkills: ['athletics', 'perception'],
    expertiseSkills: [],
    savingThrowProficiencies: ['str', 'con'],
    weaponMasteries: ['sap'],
    feats: [],
    resources: createClassResourcePools('fighter'),
    spellSlots: [],
    spells: [],
    inventory: [],
    currency: { cp: 0, sp: 0, ep: 0, gp: 50, pp: 0 },
    customModifiers: [],
    notes: '',
    updatedAt: new Date().toISOString(),
  };
}
