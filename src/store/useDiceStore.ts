import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, devtools, persist, type StateStorage } from 'zustand/middleware';
import { rollDice, type DiceRollResult, type RollMode } from '@/utils/dice';

export interface DiceRollEntry {
  id: string;
  label: string;
  result: DiceRollResult;
  timestamp: string;
}

const DiceRollEntrySchema = z.object({
  id: z.string(),
  label: z.string(),
  timestamp: z.string(),
  result: z.object({
    formula: z.string(),
    mode: z.enum(['normal', 'advantage', 'disadvantage']),
    total: z.number(),
    flatBonus: z.number(),
    isCritical: z.boolean(),
    isFumble: z.boolean(),
    advantageRolls: z.tuple([z.number(), z.number()]).optional(),
    terms: z.array(
      z.object({
        formula: z.string(),
        sides: z.number(),
        sign: z.union([z.literal(1), z.literal(-1)]),
        rolls: z.array(z.object({ value: z.number(), kept: z.boolean() })),
        subtotal: z.number(),
      }),
    ),
  }),
});

const DicePersistedSchema = z.object({
  history: z.array(DiceRollEntrySchema),
  rollMode: z.enum(['normal', 'advantage', 'disadvantage']),
});

function createDiceStorage(): StateStorage {
  return {
    getItem: (name: string): string | null => {
      try {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(name);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { state?: unknown; version?: number };
        const validated = DicePersistedSchema.safeParse(parsed?.state);
        if (!validated.success) {
          console.error('[Store] Invalid persisted dice state:', validated.error.issues);
          return null;
        }
        return JSON.stringify({ state: validated.data, version: parsed?.version ?? 0 });
      } catch (err) {
        console.error('[Store] Failed to read dice store:', err);
        return null;
      }
    },
    setItem: (name: string, value: string): void => {
      try {
        if (typeof localStorage === 'undefined') return;
        localStorage.setItem(name, value);
      } catch (err) {
        console.error('[Store] Failed to write dice store:', err);
      }
    },
    removeItem: (name: string): void => {
      try {
        if (typeof localStorage === 'undefined') return;
        localStorage.removeItem(name);
      } catch (err) {
        console.error('[Store] Failed to remove dice store:', err);
      }
    },
  };
}

export interface DiceStoreState {
  history: DiceRollEntry[];
  isTrayOpen: boolean;
  rollMode: RollMode;

  roll: (formula: string, label?: string, mode?: RollMode) => DiceRollEntry;
  clearHistory: () => void;
  setTrayOpen: (open: boolean) => void;
  toggleTray: () => void;
  setRollMode: (mode: RollMode) => void;
}

const MAX_ROLL_HISTORY = 50;

export const useDiceStore = create<DiceStoreState>()(
  devtools(
    persist(
      (set, get) => ({
        history: [],
        isTrayOpen: false,
        rollMode: 'normal',

        roll: (formula, label = 'Quick Roll', mode) => {
          const activeMode = mode ?? get().rollMode;
          const result = rollDice(formula, { mode: activeMode });
          const entry: DiceRollEntry = {
            id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
            label,
            result,
            timestamp: new Date().toISOString(),
          };
          set(
            (state) => ({
              history: [entry, ...state.history].slice(0, MAX_ROLL_HISTORY),
            }),
            false,
            'dice/roll',
          );
          return entry;
        },

        clearHistory: () => set({ history: [] }, false, 'dice/clearHistory'),
        setTrayOpen: (open) => set({ isTrayOpen: open }, false, 'dice/setTrayOpen'),
        toggleTray: () => set((s) => ({ isTrayOpen: !s.isTrayOpen }), false, 'dice/toggleTray'),
        setRollMode: (rollMode) => set({ rollMode }, false, 'dice/setRollMode'),
      }),
      {
        name: 'tomecraft-dice',
        storage: createJSONStorage(createDiceStorage),
        partialize: (state) => ({
          history: state.history,
          rollMode: state.rollMode,
        }),
      },
    ),
    { name: 'TomecraftDiceStore' },
  ),
);
