import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, devtools, persist } from 'zustand/middleware';
import type { Character, ExhaustionLevel, RestType, SpellSlotPool } from '@/types';
import {
  adjustResourcePool,
  adjustSpellSlotLevel,
  assignCharacterFolder,
  computeDamageOutcome,
  createSafeStorage,
  removeCharacterFromState,
  removeFolderFromState,
  toggleConditionInList,
  toggleItemAttunement,
  upsertCharacterInList,
} from '@/store/characterStoreHelpers';
import { CharacterSchema, deserializeCharacter, serializeCharacter } from '@/utils/exportImport';
import { applyRest, type RestOptions, type RestSummary } from '@/utils/restEngine';

const CharacterFolderSchema = z.object({
  id: z.string(),
  name: z.string(),
  collapsed: z.boolean(),
});

const CharacterPersistedSchema = z.object({
  characters: z.array(CharacterSchema),
  activeCharacterId: z.string().nullable(),
  pinnedActions: z.record(z.string(), z.array(z.string())),
  folders: z.array(CharacterFolderSchema).default([]),
  characterFolders: z.record(z.string(), z.string()).default({}),
});

export interface CharacterFolder {
  id: string;
  name: string;
  collapsed: boolean;
}

export interface DamageResult {
  hpLost: number;
  tempHpLost: number;
  concentrationDc: number | null;
}

export interface CharacterStoreState {
  characters: Character[];
  activeCharacterId: string | null;
  pinnedActions: Record<string, string[]>;
  folders: CharacterFolder[];
  characterFolders: Record<string, string>;
  pendingConcentrationDamage: number | null;
  lastRestSummary: RestSummary | null;

  setActiveCharacter: (id: string | null) => void;
  upsertCharacter: (character: Character) => void;
  deleteCharacter: (id: string) => void;
  createFolder: (name: string) => string | null;
  renameFolder: (folderId: string, name: string) => void;
  deleteFolder: (folderId: string) => void;
  toggleFolderCollapsed: (folderId: string) => void;
  moveCharacterToFolder: (characterId: string, folderId: string | null) => void;
  importCharacterJson: (json: string) => { ok: true; id: string } | { ok: false; error: string };
  exportActiveCharacterJson: () => string | null;

  applyDamage: (amount: number) => DamageResult;
  healHp: (amount: number) => void;
  setTempHp: (amount: number) => void;
  clearPendingConcentration: () => void;

  setExhaustion: (level: ExhaustionLevel) => void;
  toggleCondition: (condition: string) => void;
  setConcentratingOn: (spellName?: string) => void;
  toggleHeroicInspiration: () => void;
  setDeathSaves: (successes: 0 | 1 | 2 | 3, failures: 0 | 1 | 2 | 3) => void;

  togglePinnedAction: (actionId: string) => void;
  takeRest: (restType: RestType, options?: RestOptions) => RestSummary | null;

  toggleEquipItem: (itemId: string) => void;
  toggleAttuneItem: (itemId: string) => void;
  spendResource: (resourceId: string, amount?: number) => void;
  restoreResource: (resourceId: string, amount?: number) => void;
  spendSpellSlot: (level: SpellSlotPool['level']) => void;
  restoreSpellSlot: (level: SpellSlotPool['level']) => void;
}

function updateActive(
  state: CharacterStoreState,
  updater: (char: Character) => Character,
): Character[] {
  const now = new Date().toISOString();
  return state.characters.map((c) =>
    c.id === state.activeCharacterId ? { ...updater(c), updatedAt: now } : c,
  );
}

export const useCharacterStore = create<CharacterStoreState>()(
  devtools(
    persist(
      (set, get) => ({
        characters: [],
        activeCharacterId: null,
        pinnedActions: {},
        folders: [],
        characterFolders: {},
        pendingConcentrationDamage: null,
        lastRestSummary: null,

        setActiveCharacter: (id) =>
          set({ activeCharacterId: id, pendingConcentrationDamage: null }, false, 'character/setActive'),

        upsertCharacter: (character) =>
          set(
            (state) => upsertCharacterInList(state.characters, state.activeCharacterId, character),
            false,
            'character/upsert',
          ),

        deleteCharacter: (id) =>
          set(
            (state) =>
              removeCharacterFromState(
                state.characters,
                state.activeCharacterId,
                state.pinnedActions,
                state.characterFolders,
                id,
              ),
            false,
            'character/delete',
          ),

        createFolder: (name) => {
          const trimmed = name.trim();
          if (!trimmed) return null;
          const id = `folder-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
          set(
            (state) => ({ folders: [...state.folders, { id, name: trimmed, collapsed: false }] }),
            false,
            'character/createFolder',
          );
          return id;
        },

        renameFolder: (folderId, name) => {
          const trimmed = name.trim();
          if (!trimmed) return;
          set(
            (state) => ({
              folders: state.folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)),
            }),
            false,
            'character/renameFolder',
          );
        },

        deleteFolder: (folderId) =>
          set(
            (state) => removeFolderFromState(state.folders, state.characterFolders, folderId),
            false,
            'character/deleteFolder',
          ),

        toggleFolderCollapsed: (folderId) =>
          set(
            (state) => ({
              folders: state.folders.map((f) => (f.id === folderId ? { ...f, collapsed: !f.collapsed } : f)),
            }),
            false,
            'character/toggleFolderCollapsed',
          ),

        moveCharacterToFolder: (characterId, folderId) =>
          set(
            (state) => ({
              characterFolders: assignCharacterFolder(state.folders, state.characterFolders, characterId, folderId),
            }),
            false,
            'character/moveCharacterToFolder',
          ),

        importCharacterJson: (json) => {
          const parsed = deserializeCharacter(json);
          if (!parsed.ok) {
            return { ok: false, error: parsed.error };
          }
          get().upsertCharacter(parsed.data);
          set({ activeCharacterId: parsed.data.id }, false, 'character/importJson');
          return { ok: true, id: parsed.data.id };
        },

        exportActiveCharacterJson: () => {
          const { characters, activeCharacterId } = get();
          const active = characters.find((c) => c.id === activeCharacterId);
          if (!active) return null;
          return serializeCharacter(active);
        },

        applyDamage: (amount) => {
          const dmg = Math.max(0, Math.floor(amount));
          const { characters, activeCharacterId } = get();
          const active = characters.find((c) => c.id === activeCharacterId);
          if (!active || dmg === 0) {
            return { hpLost: 0, tempHpLost: 0, concentrationDc: null };
          }
          const { tempHpLost, nextHp, hpLost, concentrationDc } = computeDamageOutcome(active, dmg);
          set(
            (state) => ({
              characters: updateActive(state, (c) => ({
                ...c,
                hp: { ...c.hp, current: nextHp, temp: c.hp.temp - tempHpLost },
              })),
              pendingConcentrationDamage: active.concentratingOn ? dmg : state.pendingConcentrationDamage,
            }),
            false,
            'character/applyDamage',
          );
          return { hpLost, tempHpLost, concentrationDc };
        },

        healHp: (amount) => {
          const heal = Math.max(0, Math.floor(amount));
          if (heal === 0) return;
          set(
            (s) => ({
              characters: updateActive(s, (c) => ({
                ...c,
                hp: { ...c.hp, current: Math.min(c.hp.max, c.hp.current + heal) },
                deathSaves: c.hp.current === 0 ? { successes: 0, failures: 0 } : c.deathSaves,
              })),
            }),
            false,
            'character/healHp',
          );
        },

        setTempHp: (amount) => {
          const temp = Math.max(0, Math.floor(amount));
          set(
            (s) => ({ characters: updateActive(s, (c) => ({ ...c, hp: { ...c.hp, temp } })) }),
            false,
            'character/setTempHp',
          );
        },

        clearPendingConcentration: () =>
          set({ pendingConcentrationDamage: null }, false, 'character/clearPendingConcentration'),

        setExhaustion: (level) => {
          const clamped = Math.min(6, Math.max(0, Math.floor(level))) as ExhaustionLevel;
          set((s) => ({ characters: updateActive(s, (c) => ({ ...c, exhaustion: clamped })) }), false, 'character/setExhaustion');
        },

        toggleCondition: (condition) => {
          const trimmed = condition.trim();
          if (!trimmed) return;
          set(
            (s) => ({
              characters: updateActive(s, (c) => ({
                ...c,
                conditions: toggleConditionInList(c.conditions, trimmed),
              })),
            }),
            false,
            'character/toggleCondition',
          );
        },

        setConcentratingOn: (spellName) =>
          set(
            (s) => ({
              characters: updateActive(s, (c) => ({ ...c, concentratingOn: spellName?.trim() || undefined })),
              pendingConcentrationDamage: spellName?.trim() ? s.pendingConcentrationDamage : null,
            }),
            false,
            'character/setConcentratingOn',
          ),

        toggleHeroicInspiration: () =>
          set(
            (s) => ({ characters: updateActive(s, (c) => ({ ...c, heroicInspiration: !c.heroicInspiration })) }),
            false,
            'character/toggleHeroicInspiration',
          ),

        setDeathSaves: (successes, failures) =>
          set(
            (s) => ({ characters: updateActive(s, (c) => ({ ...c, deathSaves: { successes, failures } })) }),
            false,
            'character/setDeathSaves',
          ),

        togglePinnedAction: (actionId) =>
          set(
            (s) => {
              const charId = s.activeCharacterId;
              if (!charId) return s;
              const current = s.pinnedActions[charId] ?? [];
              const next = current.includes(actionId) ? current.filter((id) => id !== actionId) : [...current, actionId];
              return { pinnedActions: { ...s.pinnedActions, [charId]: next } };
            },
            false,
            'character/togglePinnedAction',
          ),

        takeRest: (restType, options) => {
          const { characters, activeCharacterId } = get();
          const active = characters.find((c) => c.id === activeCharacterId);
          if (!active) return null;
          const result = applyRest(active, restType, options);
          set(
            (s) => ({
              characters: updateActive(s, () => result.character),
              lastRestSummary: result.summary,
              pendingConcentrationDamage: restType === 'long' ? null : s.pendingConcentrationDamage,
            }),
            false,
            restType === 'short' ? 'character/shortRest' : 'character/longRest',
          );
          return result.summary;
        },

        toggleEquipItem: (itemId) =>
          set(
            (s) => ({
              characters: updateActive(s, (c) => ({
                ...c,
                inventory: c.inventory.map((item) => (item.id === itemId ? { ...item, equipped: !item.equipped } : item)),
              })),
            }),
            false,
            'character/toggleEquipItem',
          ),

        toggleAttuneItem: (itemId) =>
          set(
            (s) => ({ characters: updateActive(s, (c) => toggleItemAttunement(c, itemId)) }),
            false,
            'character/toggleAttuneItem',
          ),

        spendResource: (resourceId, amount = 1) =>
          set(
            (s) => ({
              characters: updateActive(s, (c) => adjustResourcePool(c, resourceId, -Math.max(1, amount))),
            }),
            false,
            'character/spendResource',
          ),

        restoreResource: (resourceId, amount = 1) =>
          set(
            (s) => ({
              characters: updateActive(s, (c) => adjustResourcePool(c, resourceId, Math.max(1, amount))),
            }),
            false,
            'character/restoreResource',
          ),

        spendSpellSlot: (level) =>
          set(
            (s) => ({ characters: updateActive(s, (c) => adjustSpellSlotLevel(c, level, -1)) }),
            false,
            'character/spendSpellSlot',
          ),

        restoreSpellSlot: (level) =>
          set(
            (s) => ({ characters: updateActive(s, (c) => adjustSpellSlotLevel(c, level, 1)) }),
            false,
            'character/restoreSpellSlot',
          ),
      }),
      {
        name: 'tomecraft-characters',
        storage: createJSONStorage(() =>
          createSafeStorage('tomecraft-characters', CharacterPersistedSchema),
        ),
        partialize: (state) => ({
          characters: state.characters,
          activeCharacterId: state.activeCharacterId,
          pinnedActions: state.pinnedActions,
          folders: state.folders,
          characterFolders: state.characterFolders,
        }),
      },
    ),
    { name: 'TomecraftCharacterStore' },
  ),
);
