/**
 * Offline-first IndexedDB (`tomecraft-media`) media storage wrapper with
 * offscreen <canvas> WebP resize/compression for portraits (512px) and icons (256px).
 */

const DB_NAME = 'tomecraft-media';
const DB_VERSION = 1;
const STORE_NAME = 'assets';
const IDB_PREFIX = 'idb://';

export type MediaKind = 'portrait' | 'icon';

export interface MediaRecord {
  id: string;
  kind: MediaKind;
  mimeType: string;
  blob: Blob;
  createdAt: string;
}

const MAX_DIMENSION_BY_KIND: Record<MediaKind, number> = {
  portrait: 512,
  icon: 256,
};

export function isMediaKey(value: string): boolean {
  return value.startsWith(IDB_PREFIX);
}

export function extractMediaId(key: string): string {
  return key.startsWith(IDB_PREFIX) ? key.slice(IDB_PREFIX.length) : key;
}

function generateAssetId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function openMediaDatabase(): Promise<IDBDatabase> {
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

/**
 * Resize and compress an image Blob into WebP using an offscreen <canvas>.
 */
export async function resizeImageToWebP(
  file: Blob,
  maxDimension: number,
  quality = 0.84,
): Promise<Blob> {
  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') {
    throw new Error('Canvas image resizing requires a browser DOM environment.');
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
    const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to acquire 2D canvas context.');
    }
    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

    const webpBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/webp', quality);
    });

    if (!webpBlob) {
      throw new Error('Failed to encode WebP image.');
    }
    return webpBlob;
  } finally {
    bitmap.close();
  }
}

/**
 * Resize an uploaded image to WebP (512px portrait / 256px icon) and persist it in IndexedDB.
 * Returns an `idb://<uuid>` key or `null` if persistence fails.
 */
export async function saveMediaAsset(file: Blob, kind: MediaKind): Promise<string | null> {
  try {
    const maxDim = MAX_DIMENSION_BY_KIND[kind];
    const compressed = await resizeImageToWebP(file, maxDim);
    const id = generateAssetId();
    const record: MediaRecord = {
      id,
      kind,
      mimeType: compressed.type || 'image/webp',
      blob: compressed,
      createdAt: new Date().toISOString(),
    };

    const db = await openMediaDatabase();
    try {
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

    return `${IDB_PREFIX}${id}`;
  } catch (err) {
    console.error('[MediaStorage] Failed to save media asset:', err);
    return null;
  }
}

/**
 * Load a stored media Blob by `idb://<uuid>` key.
 */
export async function loadMediaAsset(key: string): Promise<Blob | null> {
  try {
    const id = extractMediaId(key);
    const db = await openMediaDatabase();
    try {
      const record = await new Promise<MediaRecord | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.get(id);
        request.onsuccess = () => resolve(request.result as MediaRecord | undefined);
        request.onerror = () => reject(request.error ?? new Error('IndexedDB read failed.'));
      });
      return record?.blob ?? null;
    } finally {
      db.close();
    }
  } catch (err) {
    console.error('[MediaStorage] Failed to load media asset:', err);
    return null;
  }
}

/**
 * Load a stored media asset and create an Object URL (caller must revoke when done).
 */
export async function loadMediaObjectUrl(key: string): Promise<string | null> {
  const blob = await loadMediaAsset(key);
  if (!blob) {
    return null;
  }
  try {
    return URL.createObjectURL(blob);
  } catch (err) {
    console.error('[MediaStorage] Failed to create object URL:', err);
    return null;
  }
}

/**
 * Delete a stored media asset by `idb://<uuid>` key.
 */
export async function deleteMediaAsset(key: string): Promise<boolean> {
  try {
    const id = extractMediaId(key);
    const db = await openMediaDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB delete failed.'));
      });
      return true;
    } finally {
      db.close();
    }
  } catch (err) {
    console.error('[MediaStorage] Failed to delete media asset:', err);
    return false;
  }
}
