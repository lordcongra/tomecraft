import { z } from 'zod';
import type { StateStorage } from 'zustand/middleware';
import { HomebrewPackSchema } from '@/utils/exportImport';

const DB_NAME = 'tomecraft-homebrew';
const DB_VERSION = 1;
const STORE_NAME = 'packs';
const LEGACY_LOCAL_STORAGE_KEY = 'tomecraft-homebrew';

const HomebrewPersistedSchema = z.object({
  packs: z.array(HomebrewPackSchema),
  activePackId: z.string().nullable(),
});

interface PersistedEnvelopeRecord {
  id: string;
  value: string;
  updatedAt: string;
}

function openHomebrewDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

function validatePersistedEnvelope(raw: string): string | null {
  try {
    const parsed = JSON.parse(raw) as { state?: unknown; version?: number };
    const validated = HomebrewPersistedSchema.safeParse(parsed?.state);
    if (!validated.success) {
      console.error('[HomebrewStorage] Invalid persisted homebrew state:', validated.error.issues);
      return null;
    }
    return JSON.stringify({ state: validated.data, version: parsed?.version ?? 0 });
  } catch (err) {
    console.error('[HomebrewStorage] Failed to parse persisted homebrew state:', err);
    return null;
  }
}

async function readIdbRecord(key: string): Promise<string | null> {
  const db = await openHomebrewDatabase();
  try {
    const record = await new Promise<PersistedEnvelopeRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result as PersistedEnvelopeRecord | undefined);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB read failed.'));
    });
    return record?.value ?? null;
  } finally {
    db.close();
  }
}

async function writeIdbRecord(key: string, value: string): Promise<void> {
  const db = await openHomebrewDatabase();
  try {
    const record: PersistedEnvelopeRecord = {
      id: key,
      value,
      updatedAt: new Date().toISOString(),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed.'));
    });
  } finally {
    db.close();
  }
}

async function deleteIdbRecord(key: string): Promise<void> {
  const db = await openHomebrewDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB delete failed.'));
    });
  } finally {
    db.close();
  }
}

/**
 * Async IndexedDB StateStorage adapter (`tomecraft-homebrew` / `packs`)
 * with one-time migration from legacy `localStorage` key `'tomecraft-homebrew'`.
 */
export function createHomebrewStorage(): StateStorage {
  return {
    getItem: async (name: string): Promise<string | null> => {
      try {
        if (typeof indexedDB === 'undefined') {
          if (typeof localStorage === 'undefined') return null;
          const fallbackRaw = localStorage.getItem(name);
          return fallbackRaw ? validatePersistedEnvelope(fallbackRaw) : null;
        }

        const existing = await readIdbRecord(name);
        if (existing) {
          return validatePersistedEnvelope(existing);
        }

        if (typeof localStorage !== 'undefined') {
          const legacyRaw = localStorage.getItem(LEGACY_LOCAL_STORAGE_KEY);
          if (legacyRaw) {
            const validated = validatePersistedEnvelope(legacyRaw);
            if (validated) {
              await writeIdbRecord(name, validated);
              localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
              return validated;
            }
          }
        }

        return null;
      } catch (err) {
        console.error('[HomebrewStorage] Failed to read homebrew store:', err);
        return null;
      }
    },

    setItem: async (name: string, value: string): Promise<void> => {
      try {
        if (typeof indexedDB === 'undefined') {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(name, value);
          }
          return;
        }
        await writeIdbRecord(name, value);
      } catch (err) {
        console.error('[HomebrewStorage] Failed to write homebrew store:', err);
      }
    },

    removeItem: async (name: string): Promise<void> => {
      try {
        if (typeof indexedDB === 'undefined') {
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(name);
          }
          return;
        }
        await deleteIdbRecord(name);
      } catch (err) {
        console.error('[HomebrewStorage] Failed to remove homebrew store:', err);
      }
    },
  };
}
