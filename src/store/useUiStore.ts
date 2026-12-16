import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, devtools, persist, type StateStorage } from 'zustand/middleware';
import type { StatTarget } from '@/types';

export type AppView = 'play' | 'build' | 'homebrew' | 'spells' | 'inventory';
export type PlayModeTab = 'combat' | 'skills' | 'actions' | 'features' | 'notes';

const UiPersistedSchema = z.object({
  activeView: z.enum(['play', 'build', 'homebrew', 'spells', 'inventory']),
  playTab: z.enum(['combat', 'skills', 'actions', 'features', 'notes']),
  sidebarCollapsed: z.boolean().default(false),
});

function createUiStorage(): StateStorage {
  return {
    getItem: (name: string): string | null => {
      try {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(name);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { state?: unknown; version?: number };
        const validated = UiPersistedSchema.safeParse(parsed?.state);
        if (!validated.success) {
          console.error('[Store] Invalid persisted UI state:', validated.error.issues);
          return null;
        }
        return JSON.stringify({ state: validated.data, version: parsed?.version ?? 0 });
      } catch (err) {
        console.error('[Store] Failed to read UI store:', err);
        return null;
      }
    },
    setItem: (name: string, value: string): void => {
      try {
        if (typeof localStorage === 'undefined') return;
        localStorage.setItem(name, value);
      } catch (err) {
        console.error('[Store] Failed to write UI store:', err);
      }
    },
    removeItem: (name: string): void => {
      try {
        if (typeof localStorage === 'undefined') return;
        localStorage.removeItem(name);
      } catch (err) {
        console.error('[Store] Failed to remove UI store:', err);
      }
    },
  };
}

export interface UiStoreState {
  activeView: AppView;
  playTab: PlayModeTab;
  sidebarCollapsed: boolean;
  inspectedTarget: StatTarget | null;
  pendingConcentrationDamage: number | null;

  setActiveView: (view: AppView) => void;
  setPlayTab: (tab: PlayModeTab) => void;
  toggleSidebar: () => void;
  inspectStat: (target: StatTarget | null) => void;
  setPendingConcentrationDamage: (damage: number | null) => void;
  clearPendingConcentrationDamage: () => void;
}

export const useUiStore = create<UiStoreState>()(
  devtools(
    persist(
      (set) => ({
        activeView: 'play',
        playTab: 'combat',
        sidebarCollapsed: false,
        inspectedTarget: null,
        pendingConcentrationDamage: null,

        setActiveView: (activeView) => set({ activeView }, false, 'ui/setActiveView'),
        setPlayTab: (playTab) => set({ playTab }, false, 'ui/setPlayTab'),
        toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed }), false, 'ui/toggleSidebar'),
        inspectStat: (inspectedTarget) => set({ inspectedTarget }, false, 'ui/inspectStat'),
        setPendingConcentrationDamage: (pendingConcentrationDamage) =>
          set({ pendingConcentrationDamage }, false, 'ui/setPendingConcentrationDamage'),
        clearPendingConcentrationDamage: () =>
          set({ pendingConcentrationDamage: null }, false, 'ui/clearPendingConcentrationDamage'),
      }),
      {
        name: 'tomecraft-ui',
        storage: createJSONStorage(createUiStorage),
        partialize: (state) => ({
          activeView: state.activeView,
          playTab: state.playTab,
          sidebarCollapsed: state.sidebarCollapsed,
        }),
      },
    ),
    { name: 'TomecraftUiStore' },
  ),
);
