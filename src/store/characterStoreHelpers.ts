import { z } from 'zod';
import type { StateStorage } from 'zustand/middleware';
import type { Character, SpellSlotPool } from '@/types';
import type { CharacterFolder } from '@/store/useCharacterStore';
import { CharacterSchema } from '@/utils/exportImport';

const CharacterFolderSchema = z.object({
  id: z.string(),
  name: z.string(),
  collapsed: z.boolean(),
});

export const CharacterPersistedSchema = z.object({
  characters: z.array(CharacterSchema),
  activeCharacterId: z.string().nullable(),
  pinnedActions: z.record(z.string(), z.array(z.string())),
  folders: z.array(CharacterFolderSchema).default([]),
  characterFolders: z.record(z.string(), z.string()).default({}),
});

export function createSafeStorage<T>(key: string, schema: z.ZodType<T>): StateStorage {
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

export function removeCharacterFromState(
  characters: Character[],
  activeCharacterId: string | null,
  pinnedActions: Record<string, string[]>,
  characterFolders: Record<string, string>,
  id: string,
) {
  const nextCharacters = characters.filter((c) => c.id !== id);
  const nextActiveId = activeCharacterId === id ? (nextCharacters[0]?.id ?? null) : activeCharacterId;
  const nextPinned = { ...pinnedActions };
  delete nextPinned[id];
  const nextCharacterFolders = { ...characterFolders };
  delete nextCharacterFolders[id];
  return {
    characters: nextCharacters,
    activeCharacterId: nextActiveId,
    pinnedActions: nextPinned,
    characterFolders: nextCharacterFolders,
  };
}

export function removeFolderFromState(
  folders: CharacterFolder[],
  characterFolders: Record<string, string>,
  folderId: string,
) {
  const nextCharacterFolders: Record<string, string> = {};
  for (const [charId, fId] of Object.entries(characterFolders)) {
    if (fId !== folderId) nextCharacterFolders[charId] = fId;
  }
  return {
    folders: folders.filter((f) => f.id !== folderId),
    characterFolders: nextCharacterFolders,
  };
}

export function assignCharacterFolder(
  folders: CharacterFolder[],
  characterFolders: Record<string, string>,
  characterId: string,
  folderId: string | null,
): Record<string, string> {
  const next = { ...characterFolders };
  if (folderId === null) {
    delete next[characterId];
  } else if (folders.some((f) => f.id === folderId)) {
    next[characterId] = folderId;
  }
  return next;
}

export function toggleItemAttunement(char: Character, itemId: string): Character {
  const target = char.inventory.find((i) => i.id === itemId);
  if (!target || !target.requiresAttunement) return char;
  if (!target.attuned && char.inventory.filter((i) => i.attuned).length >= 3) return char;
  return {
    ...char,
    inventory: char.inventory.map((item) => (item.id === itemId ? { ...item, attuned: !item.attuned } : item)),
  };
}

export function adjustResourcePool(char: Character, resourceId: string, delta: number): Character {
  return {
    ...char,
    resources: char.resources.map((pool) =>
      pool.id === resourceId
        ? { ...pool, current: Math.min(pool.max, Math.max(0, pool.current + delta)) }
        : pool,
    ),
  };
}

export function adjustSpellSlotLevel(
  char: Character,
  level: SpellSlotPool['level'],
  delta: number,
): Character {
  return {
    ...char,
    spellSlots: char.spellSlots.map((slot) =>
      slot.level === level
        ? { ...slot, current: Math.min(slot.max, Math.max(0, slot.current + delta)) }
        : slot,
    ),
  };
}

export function toggleConditionInList(conditions: string[], trimmed: string): string[] {
  const exists = conditions.some((item) => item.toLowerCase() === trimmed.toLowerCase());
  return exists
    ? conditions.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())
    : [...conditions, trimmed];
}

export function computeDamageOutcome(active: Character, dmg: number) {
  const tempHpLost = Math.min(active.hp.temp, dmg);
  const remaining = dmg - tempHpLost;
  const nextHp = Math.max(0, active.hp.current - remaining);
  const hpLost = active.hp.current - nextHp;
  const concentrationDc = active.concentratingOn ? Math.max(10, Math.floor(dmg / 2)) : null;
  return { tempHpLost, nextHp, hpLost, concentrationDc };
}

export function upsertCharacterInList(
  characters: Character[],
  activeCharacterId: string | null,
  character: Character,
) {
  const exists = characters.some((c) => c.id === character.id);
  const nextChar = { ...character, updatedAt: new Date().toISOString() };
  const nextCharacters = exists
    ? characters.map((c) => (c.id === character.id ? nextChar : c))
    : [...characters, nextChar];
  return {
    characters: nextCharacters,
    activeCharacterId: activeCharacterId ?? character.id,
  };
}

export function duplicateCharacterInState(
  characters: Character[],
  pinnedActions: Record<string, string[]>,
  characterFolders: Record<string, string>,
  sourceId: string,
): {
  newId: string;
  characters: Character[];
  activeCharacterId: string;
  pinnedActions: Record<string, string[]>;
  characterFolders: Record<string, string>;
} | null {
  const source = characters.find((c) => c.id === sourceId);
  if (!source) return null;

  const newId = `char-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const baseName = source.name.trim() || 'Unnamed';
  const cloned: Character = {
    ...(typeof structuredClone === 'function'
      ? structuredClone(source)
      : (JSON.parse(JSON.stringify(source)) as Character)),
    id: newId,
    name: `${baseName} (Copy)`,
    updatedAt: new Date().toISOString(),
  };

  const nextPinned = { ...pinnedActions };
  if (pinnedActions[sourceId]) {
    nextPinned[newId] = [...pinnedActions[sourceId]];
  }

  const nextFolders = { ...characterFolders };
  if (characterFolders[sourceId]) {
    nextFolders[newId] = characterFolders[sourceId];
  }

  return {
    newId,
    characters: [...characters, cloned],
    activeCharacterId: newId,
    pinnedActions: nextPinned,
    characterFolders: nextFolders,
  };
}
