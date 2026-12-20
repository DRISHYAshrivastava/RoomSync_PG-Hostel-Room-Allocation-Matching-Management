// Profile photos: validated, centre-cropped and downscaled in the browser, then stored in IndexedDB.
// Only the key (Account.avatarRef) lives in the shared store. IndexedDB is per-browser (prototype limitation).
import { putFile, getFile, deleteFile } from '@/lib/fileStore';

export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const OUT = 320;

export function validateAvatar(file: { name: string; type: string; size: number } | null | undefined): string | null {
  if (!file) return 'Choose a photo.';
  if (file.size <= 0) return 'That file is empty.';
  if (!AVATAR_TYPES.includes(file.type)) return 'Use a JPG, PNG or WEBP image.';
  if (file.size > AVATAR_MAX_BYTES) return 'That photo is larger than 5 MB.';
  return null;
}

export const newAvatarKey = (accountId: string) => `avatar:${accountId}:${Date.now()}`;

async function resizeSquare(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement('canvas');
  canvas.width = OUT; canvas.height = OUT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser cannot process images.');
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, OUT, OUT);
  bmp.close?.();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process that image.'))), 'image/jpeg', 0.86));
}

/** Processes and stores the photo. Returns the new key; the caller saves it on the account via updateProfile. */
export async function storeAvatar(accountId: string, file: File): Promise<string> {
  const err = validateAvatar(file); if (err) throw new Error(err);
  let blob: Blob;
  try { blob = await resizeSquare(file); } catch { throw new Error('That file could not be read as an image.'); }
  const key = newAvatarKey(accountId);
  await putFile(key, blob);
  return key;
}

const urlCache = new Map<string, string>();
export async function avatarUrl(ref: string): Promise<string | null> {
  const hit = urlCache.get(ref); if (hit) return hit;
  try {
    const blob = await getFile(ref); if (!blob) return null;
    const url = URL.createObjectURL(blob); urlCache.set(ref, url); return url;
  } catch { return null; }
}
/** Old photos are removed once the account points at a new key (best effort). */
export async function discardAvatar(ref?: string) {
  if (!ref) return;
  const u = urlCache.get(ref); if (u) { URL.revokeObjectURL(u); urlCache.delete(ref); }
  try { await deleteFile(ref); } catch { /* ignore */ }
}
