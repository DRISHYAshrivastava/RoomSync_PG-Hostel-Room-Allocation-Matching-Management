// Versioned, non-destructive migration of whatever is in localStorage into the current StoreData.
// Rules: never delete a stored record, never wipe other keys, fill only what is missing.
import type { StoreData, Resident, Property } from '@/types';
import { buildSeedStore, coreSeed, normalizeCore, seedNewCollections } from '@/data/seedStore';
import { enquiryTimeline } from './ops/enquiries';
import { SCHEMA_VERSION, recompute, stayForResident, paymentFor, payStatusFor, today, periodOf } from './storeCore';

export const STORE_KEY = 'roomsync_store';
export const SESSION_KEY = 'roomsync_session';
/** Keys written by earlier versions. They are read for migration and left in place. */
export const LEGACY_KEYS = { store: 'roomsync_v3_store', properties: 'roomsync_properties', enquiries: 'roomsync_enquiries' } as const;

type Raw = Record<string, unknown> | null | undefined;
const arr = <T>(v: unknown): T[] | undefined => (Array.isArray(v) ? (v as T[]) : undefined);

const NEW_COLLECTIONS = ['stays', 'payments', 'documents', 'conversations', 'messages', 'notifications', 'technicians', 'checkoutRequests', 'roommateChangeRequests', 'listingReports', 'moderationActions', 'accountActions', 'searchHistory', 'managerRegistrations', 'messMenus', 'messReviews', 'bedOffers'] as const;

export interface LegacyInput { v3?: Raw; properties?: unknown; enquiries?: unknown }

/**
 * @param current the data saved by this version (STORE_KEY), if any
 * @param legacy  data saved by versions 1-4, used only when `current` is absent
 */
export function migrateStore(current: Raw, legacy: LegacyInput = {}): StoreData {
  const seed = buildSeedStore();
  const core = coreSeed();
  const base: Raw = current ?? null;
  const v3: Raw = current ? null : legacy.v3;

  const pick = <T,>(key: string, legacyValue: unknown, fallback: T[]): T[] =>
    arr<T>(base?.[key]) ?? (current ? undefined : arr<T>(legacyValue)) ?? fallback;

  const merged = {
    accounts: pick('accounts', v3?.accounts, core.accounts),
    properties: pick('properties', legacy.properties, core.properties),
    enquiries: pick('enquiries', legacy.enquiries, core.enquiries),
    complaints: pick('complaints', v3?.complaints, core.complaints),
    reviews: pick('reviews', v3?.reviews, core.reviews),
    rooms: pick('rooms', v3?.rooms, core.rooms),
    residents: pick('residents', v3?.residents, core.residents),
  };
  const normalized = normalizeCore(merged);
  // Make sure each default demo account still exists in saved data without overwriting saved ones.
  const have = new Set(normalized.accounts.map((a) => a.id));
  const missingAccounts = core.accounts.filter((a) => !have.has(a.id) && !(current || v3) );
  const core2 = { ...normalized, accounts: [...normalized.accounts, ...missingAccounts] };

  const skeleton: StoreData = {
    schemaVersion: SCHEMA_VERSION, ...core2,
    stays: [], payments: [], documents: [], conversations: [], messages: [], notifications: [], technicians: [],
    checkoutRequests: [], roommateChangeRequests: [], listingReports: [], moderationActions: [], accountActions: [], searchHistory: [], managerRegistrations: [], messMenus: [], messReviews: [], bedOffers: [],
  };
  // New collections: keep what is saved, otherwise build defaults from the records that actually exist.
  const fresh = seedNewCollections(skeleton);
  const withNew = { ...skeleton } as Record<string, unknown>;
  for (const k of NEW_COLLECTIONS) withNew[k] = arr(base?.[k]) ?? (fresh as Record<string, unknown>)[k];
  let data = withNew as unknown as StoreData;

  // Every live resident needs a stay and a rent record, even ones created before these collections existed.
  const staysBy = new Set(data.stays.map((s) => s.residentId));
  const stays = [...data.stays];
  const payments = [...data.payments];
  const propDeposit = new Map<string, number>(data.properties.map((p: Property) => [p.id, p.securityDeposit]));
  const hasPay = new Set(payments.map((p) => p.residentId));
  for (const r of data.residents as Resident[]) {
    if (!staysBy.has(r.id)) stays.push(stayForResident(r, new Date().toISOString(), propDeposit.get(r.propertyId) ?? r.rent, stays.map((s) => s.id)));
    if ((r.status ?? 'active') !== 'checked-out' && !hasPay.has(r.id)) {
      const rec = paymentFor(r, periodOf(today()), r.paid, { existingIds: payments.map((p) => p.id) });
      payments.push({ ...rec, status: payStatusFor(rec, today()) });
    }
  }
  // Enquiries saved before timelines and threads existed: rebuild the timeline from their real dates, add an empty thread.
  const enquiries = data.enquiries.map((e) => (e.timeline && e.thread ? e : { ...e, timeline: enquiryTimeline(e), thread: e.thread ?? [] }));
  data = { ...data, stays, payments, enquiries };
  void seed;
  return recompute({ ...data, schemaVersion: SCHEMA_VERSION });
}

/** Reads and migrates from a Storage-like object. Never removes or overwrites legacy keys. */
export function loadStoreFrom(storage: Pick<Storage, 'getItem'>): StoreData | null {
  const parse = (k: string): Raw => { try { const t = storage.getItem(k); return t ? (JSON.parse(t.replaceAll('@demo.com', '@roomsync.com')) as Raw) : null; } catch { return null; } };
  const current = parse(STORE_KEY);
  if (current) return migrateStore(current);
  const v3 = parse(LEGACY_KEYS.store);
  const properties = parse(LEGACY_KEYS.properties) as unknown;
  const enquiries = parse(LEGACY_KEYS.enquiries) as unknown;
  if (!v3 && !properties && !enquiries) return null;
  return migrateStore(null, { v3, properties, enquiries });
}
