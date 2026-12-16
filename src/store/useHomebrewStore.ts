import { create } from 'zustand';
import { createJSONStorage, devtools, persist } from 'zustand/middleware';
import type { HomebrewEntry, HomebrewPack } from '@/types';
import {
  deserializeHomebrewPack,
  mergeHomebrewPacks,
  serializeHomebrewPack,
} from '@/utils/exportImport';
import { createHomebrewStorage } from '@/utils/homebrewStorage';

export type PackImportMode = 'overwrite' | 'merge' | 'clone';

function generateCloneId(baseId: string): string {
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Date.now().toString(36);
  return `${baseId}-clone-${suffix}`;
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
  importPackWithMode: (
    json: string,
    mode: PackImportMode,
  ) => { ok: true; id: string } | { ok: false; error: string };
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

        importPackJson: (json) => get().importPackWithMode(json, 'overwrite'),

        importPackWithMode: (json, mode) => {
          const parsed = deserializeHomebrewPack(json);
          if (!parsed.ok) {
            return { ok: false, error: parsed.error };
          }
          const incoming = parsed.data;
          const existing = get().packs.find((p) => p.id === incoming.id);

          if (mode === 'clone') {
            const now = new Date().toISOString();
            const cloned: HomebrewPack = {
              ...incoming,
              id: generateCloneId(incoming.id),
              name: existing ? `${incoming.name} (Copy)` : incoming.name,
              createdAt: now,
              updatedAt: now,
            };
            get().upsertPack(cloned);
            set({ activePackId: cloned.id }, false, 'homebrew/importPackWithMode');
            return { ok: true, id: cloned.id };
          }

          if (mode === 'merge' && existing) {
            const merged = mergeHomebrewPacks(existing, incoming);
            get().upsertPack(merged);
            set({ activePackId: merged.id }, false, 'homebrew/importPackWithMode');
            return { ok: true, id: merged.id };
          }

          get().upsertPack(incoming);
          set({ activePackId: incoming.id }, false, 'homebrew/importPackWithMode');
          return { ok: true, id: incoming.id };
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
