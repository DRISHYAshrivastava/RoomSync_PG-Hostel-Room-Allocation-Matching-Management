// Phone helpers for the demo "Call" buttons. A call button only opens the phone app through a tel: link.
// RoomSync has no in-app calling (no VoIP), and every number in the demo data is fictional.

/** "+91 98765 43210" -> "+919876543210". Returns null for masked, empty or implausible numbers. */
export function dialable(phone?: string | null): string | null {
  if (!phone) return null;
  const cleaned = phone.replace(/[\s().-]/g, '');
  return /^\+?\d{8,15}$/.test(cleaned) ? cleaned : null;
}

export const telHref = (phone?: string | null): string | null => {
  const n = dialable(phone);
  return n ? `tel:${n}` : null;
};

/** Masked placeholders such as "+91 98XXX 21XXX" cannot be dialled. */
export const isMaskedPhone = (phone?: string | null) => !!phone && /x/i.test(phone);

const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

/** A complete fictional number for a demo record: "+91 90000 NNNNN". Same seed, same number. */
export function demoPhone(seed: string): string {
  return `+91 90000 ${String(10000 + (hash(seed) % 80000))}`;
}

/** Replaces a masked placeholder with a stable fictional number; real values are returned untouched. */
export function unmaskPhone(phone: string | undefined, seed: string): string {
  if (!phone) return phone ?? '';
  return isMaskedPhone(phone) ? demoPhone(seed) : phone;
}
