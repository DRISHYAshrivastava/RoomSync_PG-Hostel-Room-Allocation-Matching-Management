// Pure helpers for the property workspace and resident profile. They only reshape records the store already
// filtered for the signed-in account, so they cannot widen anyone's access.
import type { PaymentRecord, Resident, ResidentStatus, Room, StayRecord } from '@/types';
import { residentRentStatus, type RentStatus } from './rent';

export const sharingLabel = (beds: number) => (beds <= 1 ? 'Single room' : beds === 2 ? 'Double sharing' : beds === 3 ? 'Triple sharing' : `${beds}-bed dorm`);

export const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';

export interface BedHistoryEntry { stayId: string; residentId: string; residentName: string; from: string; to?: string; rent: number; current: boolean }

/** Everyone who has slept in this bed, newest first. Includes earlier beds of residents who were moved. */
export function bedHistory(stays: StayRecord[], residents: Resident[], room: Room, label: string): BedHistoryEntry[] {
  const out: BedHistoryEntry[] = [];
  for (const s of stays) {
    const name = residents.find((r) => r.id === s.residentId)?.name ?? 'Former resident';
    if (s.roomId === room.id && s.bed === label) {
      out.push({ stayId: s.id, residentId: s.residentId, residentName: name, from: s.checkIn, to: s.actualCheckout, rent: s.rent, current: s.status !== 'checked-out' });
    }
    for (const p of s.previousBeds ?? []) {
      if (p.roomNo === room.roomNo && p.bed === label) out.push({ stayId: s.id, residentId: s.residentId, residentName: name, from: s.checkIn, to: p.until, rent: s.rent, current: false });
    }
  }
  return out.sort((a, b) => b.from.localeCompare(a.from));
}

/** Other live residents in the same room. */
export const roommatesOf = (r: Resident, residents: Resident[]) =>
  residents.filter((x) => x.id !== r.id && x.propertyId === r.propertyId && x.roomId === r.roomId && (x.status ?? 'active') !== 'checked-out');

export interface ResidentFilters { q: string; propertyId: string; roomNo: string; bed: string; pay: 'all' | RentStatus; stay: 'all' | ResidentStatus }
export const NO_FILTERS: ResidentFilters = { q: '', propertyId: 'all', roomNo: 'all', bed: 'all', pay: 'all', stay: 'all' };

export function filterResidents(list: Resident[], payments: PaymentRecord[], f: ResidentFilters, asOf?: string): Resident[] {
  const q = f.q.trim().toLowerCase();
  const qDigits = q.replace(/\D/g, '');
  return list.filter((r) => {
    if (q) {
      const hit = r.name.toLowerCase().includes(q) || (r.email ?? '').toLowerCase().includes(q) || (qDigits.length >= 3 && r.phone.replace(/\D/g, '').includes(qDigits));
      if (!hit) return false;
    }
    if (f.propertyId !== 'all' && r.propertyId !== f.propertyId) return false;
    if (f.roomNo !== 'all' && r.roomNo !== f.roomNo) return false;
    if (f.bed !== 'all' && r.bed !== f.bed) return false;
    if (f.stay !== 'all' && (r.status ?? 'active') !== f.stay) return false;
    if (f.pay !== 'all' && residentRentStatus(payments, r, asOf) !== f.pay) return false;
    return true;
  });
}

export const stayLabel = (s?: ResidentStatus) => ((s ?? 'active') === 'notice' ? 'On notice' : (s ?? 'active') === 'checked-out' ? 'Checked out' : 'Active');
export const STAY_STYLE: Record<ResidentStatus, string> = { active: 'bg-emerald-100 text-emerald-800', notice: 'bg-amber-100 text-amber-800', 'checked-out': 'bg-slate-200 text-slate-700' };
export const PAY_LABEL: Record<RentStatus, string> = { paid: 'Paid', partial: 'Partial', pending: 'Pending', overdue: 'Overdue', waived: 'Waived', none: 'No rent record' };

export function fmtDate(d?: string): string {
  if (!d) return '—';
  const t = new Date(d.length === 10 ? d + 'T00:00:00' : d);
  return Number.isNaN(t.getTime()) ? d : t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
