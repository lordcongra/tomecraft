import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, devtools, persist, type StateStorage } from 'zustand/middleware';
import type { Character, ExhaustionLevel, RestType, SpellSlotPool } from '@/types';
import { CharacterSchema, deserializeCharacter, serializeCharacter } from '@/utils/exportImport';
import { applyRest, type RestOptions, type RestSummary } from '@/utils/restEngine';

const CharacterPersistedSchema = z.object({
  characters: z.array(CharacterSchema),
  activeCharacterId: z.string().nullable(),
  pinnedActions: z.record(z.string(), z.array(z.string())),
});

function createSafeStorage<T>(key: string, schema: z.ZodType<T>): StateStorage {
  return {
    getItem: (name) => {
      try {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(name);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { state?: unknown; version?: number };
        const validated = schema.safeParse(parsed?.state);
        if (!validated.success) {
          console.error(`[Store] Hydrated state validation failed for ${key}:`, validated.error.issues);
          return null;
        }
        return JSON.stringify({ state: validated.data, version: parsed?.version ?? 0 });
      } catch (err) {
        console.error(`[Store] Failed to read ${key} from localStorage:`, err);
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(name, value);
      } catch (err) {
        console.error(`[Store] Failed to write ${key} to localStorage:`, err);
      }
    },
    removeItem: (name) => {
      try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(name);
      } catch (err) {
        console.error(`[Store] Failed to remove ${key} from localStorage:`, err);
      }
    },
  };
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
  pendingConcentrationDamage: number | null;
  lastRestSummary: RestSummary | null;

  setActiveCharacter: (id: string | null) => void;
  upsertCharacter: (character: Character) => void;
  deleteCharacter: (id: string) => void;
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
        pendingConcentrationDamage: null,
        lastRestSummary: null,

        setActiveCharacter: (id) =>
          set({ activeCharacterId: id, pendingConcentrationDamage: null }, false, 'character/setActive'),

        upsertCharacter: (character) =>
          set(
            (state) => {
              const exists = state.characters.some((c) => c.id === character.id);
              const nextChar = { ...character, updatedAt: new Date().toISOString() };
              const characters = exists
                ? state.characters.map((c) => (c.id === character.id ? nextChar : c))
                : [...state.characters, nextChar];
              return {
                characters,
                activeCharacterId: state.activeCharacterId ?? character.id,
              };
            },
            false,
            'character/upsert',
          ),

        deleteCharacter: (id) =>
          set(
            (state) => {
              const characters = state.characters.filter((c) => c.id !== id);
              const activeCharacterId =
                state.activeCharacterId === id ? (characters[0]?.id ?? null) : state.activeCharacterId;
              const nextPinned = { ...state.pinnedActions };
              delete nextPinned[id];
              return { characters, activeCharacterId, pinnedActions: nextPinned };
            },
            false,
            'character/delete',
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

          const tempHpLost = Math.min(active.hp.temp, dmg);
          const remaining = dmg - tempHpLost;
          const nextHp = Math.max(0, active.hp.current - remaining);
          const hpLost = active.hp.current - nextHp;
          const concentrationDc = active.concentratingOn
            ? Math.max(10, Math.floor(dmg / 2))
            : null;

          set(
            (state) => ({
              characters: updateActive(state, (c) => ({
                ...c,
                hp: { ...c.hp, current: nextHp, temp: c.hp.temp - tempHpLost },
              })),
              pendingConcentrationDamage: active.concentratingOn
                ? dmg
                : state.pendingConcentrationDamage,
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
              characters: updateActive(s, (c) => {
                const exists = c.conditions.some((item) => item.toLowerCase() === trimmed.toLowerCase());
                const conditions = exists
                  ? c.conditions.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())
                  : [...c.conditions, trimmed];
                return { ...c, conditions };
              }),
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
            (s) => ({
              characters: updateActive(s, (c) => {
                const target = c.inventory.find((i) => i.id === itemId);
                if (!target || !target.requiresAttunement) return c;
                if (!target.attuned && c.inventory.filter((i) => i.attuned).length >= 3) return c;
                return {
                  ...c,
                  inventory: c.inventory.map((item) => (item.id === itemId ? { ...item, attuned: !item.attuned } : item)),
                };
              }),
            }),
            false,
            'character/toggleAttuneItem',
          ),

        spendResource: (resourceId, amount = 1) =>
          set(
            (s) => ({
              characters: updateActive(s, (c) => ({
                ...c,
                resources: c.resources.map((pool) =>
                  pool.id === resourceId ? { ...pool, current: Math.max(0, pool.current - Math.max(1, amount)) } : pool,
                ),
              })),
            }),
            false,
            'character/spendResource',
          ),

        restoreResource: (resourceId, amount = 1) =>
          set(
            (s) => ({
              characters: updateActive(s, (c) => ({
                ...c,
                resources: c.resources.map((pool) =>
                  pool.id === resourceId ? { ...pool, current: Math.min(pool.max, pool.current + Math.max(1, amount)) } : pool,
                ),
              })),
            }),
            false,
            'character/restoreResource',
          ),

        spendSpellSlot: (level) =>
          set(
            (s) => ({
              characters: updateActive(s, (c) => ({
                ...c,
                spellSlots: c.spellSlots.map((slot) =>
                  slot.level === level ? { ...slot, current: Math.max(0, slot.current - 1) } : slot,
                ),
              })),
            }),
            false,
            'character/spendSpellSlot',
          ),

        restoreSpellSlot: (level) =>
          set(
            (s) => ({
              characters: updateActive(s, (c) => ({
                ...c,
                spellSlots: c.spellSlots.map((slot) =>
                  slot.level === level ? { ...slot, current: Math.min(slot.max, slot.current + 1) } : slot,
                ),
              })),
            }),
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
        }),
      },
    ),
    { name: 'TomecraftCharacterStore' },
  ),
);
