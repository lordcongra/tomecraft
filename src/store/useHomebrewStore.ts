import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, devtools, persist, type StateStorage } from 'zustand/middleware';
import type { HomebrewEntry, HomebrewPack } from '@/types';
import {
  HomebrewPackSchema,
  deserializeHomebrewPack,
  serializeHomebrewPack,
} from '@/utils/exportImport';

const HomebrewPersistedSchema = z.object({
  packs: z.array(HomebrewPackSchema),
  activePackId: z.string().nullable(),
});

function createHomebrewStorage(): StateStorage {
  return {
    getItem: (name: string): string | null => {
      try {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(name);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { state?: unknown; version?: number };
        const validated = HomebrewPersistedSchema.safeParse(parsed?.state);
        if (!validated.success) {
          console.error('[Store] Invalid persisted homebrew state:', validated.error.issues);
          return null;
        }
        return JSON.stringify({ state: validated.data, version: parsed?.version ?? 0 });
      } catch (err) {
        console.error('[Store] Failed to read homebrew store:', err);
        return null;
      }
    },
    setItem: (name: string, value: string): void => {
      try {
        if (typeof localStorage === 'undefined') return;
        localStorage.setItem(name, value);
      } catch (err) {
        console.error('[Store] Failed to write homebrew store:', err);
      }
    },
    removeItem: (name: string): void => {
      try {
        if (typeof localStorage === 'undefined') return;
        localStorage.removeItem(name);
      } catch (err) {
        console.error('[Store] Failed to remove homebrew store:', err);
      }
    },
  };
}

export interface HomebrewStoreState {
  packs: HomebrewPack[];
  activePackId: string | null;

  setActivePack: (id: string | null) => void;
  upsertPack: (pack: HomebrewPack) => void;
  deletePack: (id: string) => void;
  addEntry: (packId: string, entry: HomebrewEntry) => void;
  removeEntry: (packId: string, entryId: string) => void;
  importPackJson: (json: string) => { ok: true; id: string } | { ok: false; error: string };
  exportPackJson: (packId: string) => string | null;
}

export const useHomebrewStore = create<HomebrewStoreState>()(
  devtools(
    persist(
      (set, get) => ({
        packs: [],
        activePackId: null,

        setActivePack: (id) => set({ activePackId: id }, false, 'homebrew/setActivePack'),

        upsertPack: (pack) =>
          set(
            (state) => {
              const now = new Date().toISOString();
              const nextPack = { ...pack, updatedAt: now };
              const exists = state.packs.some((p) => p.id === pack.id);
              const packs = exists
                ? state.packs.map((p) => (p.id === pack.id ? nextPack : p))
                : [...state.packs, nextPack];
              return { packs, activePackId: state.activePackId ?? pack.id };
            },
            false,
            'homebrew/upsertPack',
          ),

        deletePack: (id) =>
          set(
            (state) => {
              const packs = state.packs.filter((p) => p.id !== id);
              const activePackId = state.activePackId === id ? (packs[0]?.id ?? null) : state.activePackId;
              return { packs, activePackId };
            },
            false,
            'homebrew/deletePack',
          ),

        addEntry: (packId, entry) =>
          set(
            (state) => {
              const now = new Date().toISOString();
              return {
                packs: state.packs.map((pack) => {
                  if (pack.id !== packId) return pack;
                  const exists = pack.entries.some((e) => e.id === entry.id);
                  const entries = exists
                    ? pack.entries.map((e) => (e.id === entry.id ? entry : e))
                    : [...pack.entries, entry];
                  return { ...pack, entries, updatedAt: now };
                }),
              };
            },
            false,
            'homebrew/addEntry',
          ),

        removeEntry: (packId, entryId) =>
          set(
            (state) => ({
              packs: state.packs.map((pack) =>
                pack.id === packId
                  ? {
                      ...pack,
                      entries: pack.entries.filter((e) => e.id !== entryId),
                      updatedAt: new Date().toISOString(),
                    }
                  : pack,
              ),
            }),
            false,
            'homebrew/removeEntry',
          ),

        importPackJson: (json) => {
          const parsed = deserializeHomebrewPack(json);
          if (!parsed.ok) {
            return { ok: false, error: parsed.error };
          }
          get().upsertPack(parsed.data);
          set({ activePackId: parsed.data.id }, false, 'homebrew/importPackJson');
          return { ok: true, id: parsed.data.id };
        },

        exportPackJson: (packId) => {
          const pack = get().packs.find((p) => p.id === packId);
          if (!pack) return null;
          return serializeHomebrewPack(pack);
        },
      }),
      {
        name: 'tomecraft-homebrew',
        storage: createJSONStorage(createHomebrewStorage),
      },
    ),
    { name: 'TomecraftHomebrewStore' },
  ),
);
