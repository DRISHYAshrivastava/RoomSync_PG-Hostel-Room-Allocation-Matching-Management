// Rent and payment helpers. All payments in this prototype are demo records: no money ever moves.
import type { PaymentRecord, Resident } from '@/types';
import { payStatusFor, today } from './storeCore';

export type RentStatus = PaymentRecord['status'] | 'none';

/** The status to show right now. Stored status is only a snapshot, so overdue is derived from the due date. */
export const liveStatus = (p: PaymentRecord, asOf: string = today()): PaymentRecord['status'] => payStatusFor(p, asOf);
export const balanceOf = (p: PaymentRecord) => (p.status === 'waived' ? 0 : Math.max(p.amount - p.paidAmount, 0));

export const sortNewestFirst = (list: PaymentRecord[]) => [...list].sort((a, b) => b.period.localeCompare(a.period) || b.dueDate.localeCompare(a.dueDate));

export function latestPayment(payments: PaymentRecord[], residentId: string): PaymentRecord | undefined {
  return sortNewestFirst(payments.filter((p) => p.residentId === residentId))[0];
}

/** Payment status of a resident, taken from their most recent rent record. */
export function residentRentStatus(payments: PaymentRecord[], r: Resident, asOf: string = today()): RentStatus {
  const p = latestPayment(payments, r.id);
  return p ? liveStatus(p, asOf) : 'none';
}

export interface RentTotals { billed: number; collected: number; pending: number; overdue: number; overdueCount: number }
export function rentTotals(payments: PaymentRecord[], asOf: string = today()): RentTotals {
  const t: RentTotals = { billed: 0, collected: 0, pending: 0, overdue: 0, overdueCount: 0 };
  for (const p of payments) {
    const st = liveStatus(p, asOf);
    if (st === 'waived') continue;
    t.billed += p.amount; t.collected += p.paidAmount;
    const bal = Math.max(p.amount - p.paidAmount, 0);
    if (bal > 0) { t.pending += bal; if (st === 'overdue') { t.overdue += bal; t.overdueCount += 1; } }
  }
  return t;
}

export const STATUS_STYLE: Record<RentStatus, string> = {
  paid: 'bg-emerald-100 text-emerald-800', partial: 'bg-amber-100 text-amber-800', pending: 'bg-sky-100 text-sky-800',
  overdue: 'bg-rose-100 text-rose-800', waived: 'bg-slate-200 text-slate-700', none: 'bg-slate-100 text-slate-600',
};

export function monthLabel(period: string): string {
  const [y, m] = period.split('-').map(Number);
  if (!y || !m) return period;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}
