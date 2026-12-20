// Pure helpers shared by the store operations, the seed data and the migration.
import type { StoreData, Resident, StayRecord, PaymentRecord, Property } from '@/types';
import { newId } from './ids';

export type ToastType = 'success' | 'info' | 'warning' | 'error';
export interface Toast { title: string; message: string; type?: ToastType }
export type OpResult<T = void> =
  | { ok: true; data: StoreData; value: T; toast?: Toast }
  | { ok: false; error: string };

export const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

export const SCHEMA_VERSION = 6;

export const nowIso = () => new Date().toISOString();
export const today = () => nowIso().slice(0, 10);
export function addMonths(ymd: string, m: number): string {
  const [y, mo, d] = ymd.split('-').map(Number);
  const t = y * 12 + (mo - 1) + m;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
export const periodOf = (isoDate: string) => isoDate.slice(0, 7);

export const isLiveResident = (r: Resident) => (r.status ?? 'active') !== 'checked-out';
const bedKey = (roomId: string, bed: string) => `${roomId}|${bed}`;

/**
 * Re-derives everything that must never be set by hand:
 *  - a bed is occupied/notice only if a live resident points at it, otherwise vacant;
 *  - Property.totalBeds and Property.availableBeds are counted from the bed grid.
 * Occupancy therefore comes from allocations only. Idempotent.
 */
export function recompute(data: StoreData): StoreData {
  // Bed offers that nobody answered in time lapse here, so a held bed is never stuck forever.
  const anyPending = (data.bedOffers ?? []).some((o) => o.status === 'pending');
  const nowMs = anyPending ? Date.now() : 0; // the clock is only read when an offer is actually waiting
  const offers = (data.bedOffers ?? []).map((o) => (o.status === 'pending' && Date.parse(o.expiresAt) < nowMs ? { ...o, status: 'expired' as const, decidedAt: new Date(nowMs).toISOString() } : o));
  const heldByBed = new Map<string, string>();
  for (const o of offers) if (o.status === 'pending') heldByBed.set(bedKey(o.roomId, o.bedLabel), o.id);
  data = offers.some((o, i) => o !== (data.bedOffers ?? [])[i]) ? { ...data, bedOffers: offers } : data;

  const liveByBed = new Map<string, Resident>();
  for (const r of data.residents) {
    if (!isLiveResident(r)) continue;
    const k = bedKey(r.roomId, r.bed);
    if (!liveByBed.has(k)) liveByBed.set(k, r);
  }
  const rooms = data.rooms.map((room) => ({
    ...room,
    beds: room.beds.map((bed) => {
      if (bed.archived) return bed;
      const r = liveByBed.get(bedKey(room.id, bed.label));
      if (r) {
        const status = r.status === 'notice' ? ('notice' as const) : ('occupied' as const);
        return bed.status === status && bed.residentId === r.id ? bed : { ...bed, status, residentId: r.id };
      }
      const offerId = heldByBed.get(bedKey(room.id, bed.label));
      if (offerId) return bed.status === 'held' && bed.offerId === offerId ? bed : { label: bed.label, status: 'held' as const, offerId };
      if (bed.status === 'vacant' && !bed.residentId) return bed;
      return { label: bed.label, status: 'vacant' as const };
    }),
  }));

  const counts = new Map<string, { total: number; vacant: number }>();
  for (const room of rooms) {
    if (room.archived) continue;
    const c = counts.get(room.propertyId) ?? { total: 0, vacant: 0 };
    for (const b of room.beds) {
      if (b.archived) continue;
      c.total += 1;
      if (b.status === 'vacant') c.vacant += 1;
    }
    counts.set(room.propertyId, c);
  }
  const properties = data.properties.map((p): Property => {
    const c = counts.get(p.id);
    if (!c || (c.total === p.totalBeds && c.vacant === p.availableBeds)) return p;
    return { ...p, totalBeds: c.total, availableBeds: c.vacant };
  });
  return { ...data, rooms, properties };
}

/** Beds that two live residents claim at once. Should always be empty. */
export function findAllocationConflicts(data: StoreData): string[] {
  const seen = new Map<string, string>();
  const out: string[] = [];
  for (const r of data.residents) {
    if (!isLiveResident(r)) continue;
    const k = bedKey(r.roomId, r.bed);
    if (seen.has(k)) out.push(`${k}: ${seen.get(k)} and ${r.id}`);
    else seen.set(k, r.id);
  }
  return out;
}

/** A stay record derived from a resident (used by seed, migration and new allocations). */
export function stayForResident(r: Resident, createdAt: string, deposit: number, existingIds?: Iterable<string>, fixedId?: string): StayRecord {
  const status = (r.status ?? 'active') as StayRecord['status'];
  return {
    id: fixedId ?? newId('stay', existingIds),
    residentId: r.id,
    tenantId: r.tenantId,
    propertyId: r.propertyId,
    roomId: r.roomId,
    roomNo: r.roomNo,
    bed: r.bed,
    checkIn: r.checkInDate ?? createdAt.slice(0, 10),
    expectedCheckout: r.expectedCheckout,
    status,
    rent: r.rent,
    deposit: r.deposit ?? deposit,
    createdAt,
  };
}

/** Payment record for one month. amount = rent, paid amount as given. */
export function paymentFor(r: Resident, period: string, paidAmount: number, opts: { dueDate?: string; paidDate?: string; existingIds?: Iterable<string>; id?: string; receiptId?: string } = {}): PaymentRecord {
  const dueDate = opts.dueDate ?? `${period}-05`;
  const status: PaymentRecord['status'] = paidAmount >= r.rent ? 'paid' : paidAmount > 0 ? 'partial' : 'pending';
  return {
    id: opts.id ?? newId('pay', opts.existingIds),
    residentId: r.id,
    propertyId: r.propertyId,
    tenantId: r.tenantId,
    period,
    amount: r.rent,
    dueDate,
    paidAmount,
    paidDate: paidAmount > 0 ? opts.paidDate ?? dueDate : undefined,
    status,
    receiptId: status === 'paid' ? opts.receiptId ?? newId('RCP', opts.existingIds, 8).toUpperCase() : undefined,
    demo: true,
  };
}

/** Marks pending/partial records past their due date as overdue (derived, so safe to re-run). */
export function payStatusFor(p: PaymentRecord, asOf: string): PaymentRecord['status'] {
  if (p.status === 'waived') return 'waived';
  if (p.paidAmount >= p.amount) return 'paid';
  if (p.dueDate < asOf) return 'overdue';
  return p.paidAmount > 0 ? 'partial' : 'pending';
}
