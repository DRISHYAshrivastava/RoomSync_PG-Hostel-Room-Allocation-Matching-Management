import React from 'react';
import type { EnquiryStatus } from '@/types';

export const ENQUIRY_STATUS: Record<EnquiryStatus, { label: string; tenantLabel: string; cls: string }> = {
  pending: { label: 'Pending review', tenantLabel: 'Sent, waiting for the host', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  viewed: { label: 'Viewed', tenantLabel: 'Viewed by the host', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  accepted: { label: 'Accepted', tenantLabel: 'Accepted by the host', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  'visit-scheduled': { label: 'Visit scheduled', tenantLabel: 'Visit scheduled', cls: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  rescheduled: { label: 'Visit rescheduled', tenantLabel: 'Visit rescheduled', cls: 'bg-violet-50 text-violet-800 border-violet-200' },
  completed: { label: 'Bed allocated', tenantLabel: 'Bed allocated', cls: 'bg-teal-50 text-teal-800 border-teal-200' },
  rejected: { label: 'Declined', tenantLabel: 'Declined by the host', cls: 'bg-rose-50 text-rose-800 border-rose-200' },
  withdrawn: { label: 'Withdrawn', tenantLabel: 'Withdrawn by you', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export function EnquiryStatusBadge({ status, tenant }: { status: EnquiryStatus; tenant?: boolean }) {
  const m = ENQUIRY_STATUS[status];
  return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${m.cls}`}>{tenant ? m.tenantLabel : m.label}</span>;
}

export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** "2026-11-02" + "14:30" -> "2026-11-02 02:30 PM" (the format visit slots are stored in). */
export function visitSlot(date: string, time24: string): string {
  if (!time24) return date;
  const [h, m] = time24.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${date} ${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ap}`;
}
