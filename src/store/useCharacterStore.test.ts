import { beforeEach, describe, expect, it } from 'vitest';
import type { Character } from '@/types';
import { useCharacterStore } from '@/store/useCharacterStore';

function makeTestCharacter(overrides: Partial<Character> = {}): Character {
  return {
    id: 'char-1',
    name: 'Lyra Vance',
    species: 'Human',
    background: 'Sage',
    classes: [{ classId: 'fighter', className: 'Fighter', level: 5, hitDie: 10, hitDiceUsed: 2 }],
    baseAbilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 10 },
    abilityBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    hp: { current: 30, max: 44, temp: 5 },
    deathSaves: { successes: 0, failures: 0 },
    heroicInspiration: false,
    exhaustion: 0,
    conditions: [],
    proficientSkills: ['athletics', 'perception'],
    expertiseSkills: [],
    savingThrowProficiencies: ['str', 'con'],
    weaponMasteries: ['sap', 'push'],
    feats: [],
    resources: [{ id: 'second-wind', name: 'Second Wind', current: 1, max: 2, resetOn: 'short-rest' }],
    spellSlots: [{ level: 1, current: 1, max: 2, resetOn: 'long-rest' }],
    spells: [],
    inventory: [
      {
        id: 'cloak',
        name: 'Cloak of Protection',
        kind: 'wondrous',
        quantity: 1,
        weightLb: 1,
        equipped: false,
        requiresAttunement: true,
        attuned: false,
        modifiers: [],
      },
    ],
    currency: { cp: 0, sp: 0, ep: 0, gp: 50, pp: 0 },
    customModifiers: [],
    notes: '',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('useCharacterStore', () => {
  beforeEach(() => {
    useCharacterStore.setState({
      characters: [],
      activeCharacterId: null,
      pinnedActions: {},
      folders: [],
      characterFolders: {},
      pendingConcentrationDamage: null,
      lastRestSummary: null,
    });
  });

  it('applies damage to temp HP first and flags pending Concentration check when concentrating', () => {
    useCharacterStore.getState().upsertCharacter(makeTestCharacter({ concentratingOn: 'Bless' }));
    const result = useCharacterStore.getState().applyDamage(24);
    const active = useCharacterStore.getState().characters[0];

    expect(result.tempHpLost).toBe(5);
    expect(result.hpLost).toBe(19);
    expect(result.concentrationDc).toBe(12);
    expect(active.hp.temp).toBe(0);
    expect(active.hp.current).toBe(11);
    expect(useCharacterStore.getState().pendingConcentrationDamage).toBe(24);
  });

  it('clamps exhaustion 0..6 and toggles conditions case-insensitively', () => {
    useCharacterStore.getState().upsertCharacter(makeTestCharacter());
    useCharacterStore.getState().setExhaustion(6);
    expect(useCharacterStore.getState().characters[0].exhaustion).toBe(6);

    useCharacterStore.getState().toggleCondition('Poisoned');
    expect(useCharacterStore.getState().characters[0].conditions).toEqual(['Poisoned']);
    useCharacterStore.getState().toggleCondition('poisoned');
    expect(useCharacterStore.getState().characters[0].conditions).toEqual([]);
  });

  it('handles Short and Long Rest via restEngine', () => {
    useCharacterStore.getState().upsertCharacter(makeTestCharacter({ exhaustion: 2, concentratingOn: 'Bless' }));

    const shortSummary = useCharacterStore.getState().takeRest('short', {
      hitDiceToSpend: { fighter: 1 },
      hitDieRolls: { fighter: [6] },
    });
    expect(shortSummary?.hpRecovered).toBe(8);
    expect(useCharacterStore.getState().characters[0].resources[0].current).toBe(2);

    const longSummary = useCharacterStore.getState().takeRest('long');
    const afterLong = useCharacterStore.getState().characters[0];
    expect(longSummary?.hitDiceRecovered).toBe(3);
    expect(afterLong.hp.current).toBe(44);
    expect(afterLong.hp.temp).toBe(0);
    expect(afterLong.exhaustion).toBe(1);
    expect(afterLong.concentratingOn).toBeUndefined();
    expect(afterLong.spellSlots[0].current).toBe(2);
  });

  it('toggles equip/attune, pinned actions, and spends/restores resources and slots', () => {
    useCharacterStore.getState().upsertCharacter(makeTestCharacter());
    const store = useCharacterStore.getState();

    store.toggleEquipItem('cloak');
    store.toggleAttuneItem('cloak');
    store.togglePinnedAction('attack-longsword');
    store.spendResource('second-wind');
    store.spendSpellSlot(1);

    const updated = useCharacterStore.getState().characters[0];
    expect(updated.inventory[0].equipped).toBe(true);
    expect(updated.inventory[0].attuned).toBe(true);
    expect(useCharacterStore.getState().pinnedActions['char-1']).toEqual(['attack-longsword']);
    expect(updated.resources[0].current).toBe(0);
    expect(updated.spellSlots[0].current).toBe(0);

    useCharacterStore.getState().restoreResource('second-wind');
    useCharacterStore.getState().restoreSpellSlot(1);
    expect(useCharacterStore.getState().characters[0].resources[0].current).toBe(1);
    expect(useCharacterStore.getState().characters[0].spellSlots[0].current).toBe(1);
  });

  it('creates, renames, toggles, and deletes folders while keeping character assignments consistent', () => {
    const store = useCharacterStore.getState();
    store.upsertCharacter(makeTestCharacter({ id: 'char-1', name: 'Lyra' }));
    store.upsertCharacter(makeTestCharacter({ id: 'char-2', name: 'Bram' }));

    const folderId = store.createFolder('Campaign A');
    expect(folderId).toBeTruthy();
    expect(useCharacterStore.getState().folders).toHaveLength(1);
    expect(useCharacterStore.getState().folders[0].name).toBe('Campaign A');
    expect(useCharacterStore.getState().folders[0].collapsed).toBe(false);

    store.renameFolder(folderId!, 'Curse of Strahd');
    expect(useCharacterStore.getState().folders[0].name).toBe('Curse of Strahd');

    store.toggleFolderCollapsed(folderId!);
    expect(useCharacterStore.getState().folders[0].collapsed).toBe(true);

    store.moveCharacterToFolder('char-1', folderId!);
    store.moveCharacterToFolder('char-2', folderId!);
    expect(useCharacterStore.getState().characterFolders).toEqual({
      'char-1': folderId,
      'char-2': folderId,
    });

    // Deleting a character cleans up its folder assignment
    store.deleteCharacter('char-2');
    expect(useCharacterStore.getState().characterFolders).toEqual({
      'char-1': folderId,
    });

    // Deleting a folder unassigns remaining characters to root
    store.deleteFolder(folderId!);
    expect(useCharacterStore.getState().folders).toHaveLength(0);
    expect(useCharacterStore.getState().characterFolders).toEqual({});
  });

  it('moves a character back to root when folderId is null', () => {
    const store = useCharacterStore.getState();
    store.upsertCharacter(makeTestCharacter({ id: 'char-1' }));
    const folderId = store.createFolder('One-Shots')!;

    store.moveCharacterToFolder('char-1', folderId);
    expect(useCharacterStore.getState().characterFolders['char-1']).toBe(folderId);

    store.moveCharacterToFolder('char-1', null);
    expect(useCharacterStore.getState().characterFolders['char-1']).toBeUndefined();
  });

  it('duplicates a character with a fresh ID, (Copy) name, folder, and pinned actions', () => {
    const store = useCharacterStore.getState();
    store.upsertCharacter(makeTestCharacter({ id: 'char-1', name: 'Lyra Vance' }));
    const folderId = store.createFolder('Campaign')!;
    store.moveCharacterToFolder('char-1', folderId);
    store.togglePinnedAction('weapon:longsword');

    const newId = store.duplicateCharacter('char-1');
    expect(newId).toBeTruthy();
    expect(newId).not.toBe('char-1');

    const state = useCharacterStore.getState();
    expect(state.characters).toHaveLength(2);
    expect(state.activeCharacterId).toBe(newId);

    const copy = state.characters.find((c) => c.id === newId)!;
    expect(copy.name).toBe('Lyra Vance (Copy)');
    expect(state.characterFolders[newId!]).toBe(folderId);
    expect(state.pinnedActions[newId!]).toEqual(['weapon:longsword']);

    // Mutating the copy does not mutate the original
    store.applyDamage(10);
    expect(useCharacterStore.getState().characters[0].hp.current).toBe(30);
    expect(useCharacterStore.getState().characters[1].hp.current).toBe(25);
  });
});
