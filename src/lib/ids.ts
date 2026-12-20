// Stable unique ID helper. Never derive IDs from Date.now() or array length.

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

function randomChars(n: number): string {
  const out: string[] = [];
  const c: Crypto | undefined = typeof globalThis !== 'undefined' ? (globalThis as { crypto?: Crypto }).crypto : undefined;
  if (c && typeof c.getRandomValues === 'function') {
    const bytes = new Uint8Array(n);
    c.getRandomValues(bytes);
    for (let i = 0; i < n; i++) out.push(ALPHABET[bytes[i] % ALPHABET.length]);
  } else {
    for (let i = 0; i < n; i++) out.push(ALPHABET[Math.floor(Math.random() * ALPHABET.length)]);
  }
  return out.join('');
}

/** newId('res') -> "res-k3j9x0qa2m". Pass the ids already in use to guarantee uniqueness. */
export function newId(prefix: string, existing?: Iterable<string>, length = 10): string {
  const taken = existing ? new Set(existing) : null;
  for (let attempt = 0; attempt < 20; attempt++) {
    const id = `${prefix}-${randomChars(length)}`;
    if (!taken || !taken.has(id)) return id;
  }
  // Practically unreachable; widen the random part rather than ever reuse an id.
  return `${prefix}-${randomChars(length + 6)}`;
}

/** Complaint ids are shown to people, so keep them short and upper-case: "C-7F3A9K2Q". */
export function newComplaintId(existing?: Iterable<string>): string {
  const taken = existing ? new Set(existing) : null;
  for (let attempt = 0; attempt < 20; attempt++) {
    const id = `C-${randomChars(8).toUpperCase()}`;
    if (!taken || !taken.has(id)) return id;
  }
  return `C-${randomChars(14).toUpperCase()}`;
}
