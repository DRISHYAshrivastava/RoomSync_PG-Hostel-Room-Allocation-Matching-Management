'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, UserPlus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatINR } from '@/lib/utils';
import { residentRentStatus } from '@/lib/rent';
import { NO_FILTERS, filterResidents, fmtDate, type ResidentFilters } from '@/lib/workspace';
import type { Resident } from '@/types';
import { Avatar, Empty, PayBadge, StayBadge, btnPrimary, inputCls } from './ui';
import RegisterResidentModal from './RegisterResidentModal';

const sel = `${inputCls} py-1.5 text-xs`;

/** Searchable, filterable resident list. A table on wide screens and cards on phones. */
export default function ResidentDirectory({ residents, basePath, propertyId, canRegister = true }: { residents: Resident[]; basePath: '/owner' | '/manager'; propertyId?: string; canRegister?: boolean }) {
  const { payments, properties } = useApp();
  const router = useRouter();
  const [f, setF] = useState<ResidentFilters>(NO_FILTERS);
  const [registering, setRegistering] = useState(false);
  const set = <K extends keyof ResidentFilters>(k: K, v: ResidentFilters[K]) => setF((p) => ({ ...p, [k]: v }));

  const propIds = [...new Set(residents.map((r) => r.propertyId))];
  const roomNos = [...new Set(residents.filter((r) => f.propertyId === 'all' || r.propertyId === f.propertyId).map((r) => r.roomNo))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const bedLabels = [...new Set(residents.map((r) => r.bed))].sort();
  const shown = useMemo(() => filterResidents(residents, payments, f), [residents, payments, f]);
  const nameOfProp = (id: string) => properties.find((p) => p.id === id)?.name ?? 'Property';
  const active = JSON.stringify(f) !== JSON.stringify(NO_FILTERS);
  const showProp = propIds.length > 1 && !propertyId;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="relative min-w-[14rem] flex-1">
          <span className="sr-only">Search residents</span>
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input type="search" value={f.q} onChange={(e) => set('q', e.target.value)} placeholder="Search name, phone or email" className={`${inputCls} pl-9`} />
        </label>
        {canRegister && <button className={btnPrimary} onClick={() => setRegistering(true)}><UserPlus className="h-4 w-4" />Register resident</button>}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {showProp && <select aria-label="Property" className={sel} value={f.propertyId} onChange={(e) => setF({ ...f, propertyId: e.target.value, roomNo: 'all' })}><option value="all">All properties</option>{propIds.map((id) => <option key={id} value={id}>{nameOfProp(id)}</option>)}</select>}
        <select aria-label="Room" className={sel} value={f.roomNo} onChange={(e) => set('roomNo', e.target.value)}><option value="all">All rooms</option>{roomNos.map((n) => <option key={n} value={n}>Room {n}</option>)}</select>
        <select aria-label="Bed" className={sel} value={f.bed} onChange={(e) => set('bed', e.target.value)}><option value="all">All beds</option>{bedLabels.map((b) => <option key={b} value={b}>Bed {b}</option>)}</select>
        <select aria-label="Payment status" className={sel} value={f.pay} onChange={(e) => set('pay', e.target.value as ResidentFilters['pay'])}><option value="all">Any payment status</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="partial">Partial</option><option value="overdue">Overdue</option></select>
        <select aria-label="Stay status" className={sel} value={f.stay} onChange={(e) => set('stay', e.target.value as ResidentFilters['stay'])}><option value="all">Any stay status</option><option value="active">Active</option><option value="notice">On notice</option><option value="checked-out">Checked out</option></select>
        {active && <button className="rounded-xl border border-violet-200 bg-white px-3 py-1.5 text-xs font-bold text-violet-800" onClick={() => setF(NO_FILTERS)}>Clear filters</button>}
      </div>
      <p className="text-xs text-slate-600" role="status">{shown.length} of {residents.length} resident{residents.length === 1 ? '' : 's'}</p>

      {shown.length === 0 ? <Empty>{residents.length === 0 ? 'No residents yet. Register one to get started.' : 'No residents match these filters.'}</Empty> : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-violet-200 bg-white md:block">
            <table className="w-full text-left text-xs" data-testid="resident-table">
              <thead className="bg-violet-50 text-[10px] uppercase text-slate-600"><tr>{['Resident', 'Phone', showProp ? 'Property' : null, 'Room / bed', 'Rent', 'Payment', 'Stay', 'Check-in'].filter((h) => h !== null).map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
              <tbody>{shown.map((r) => (
                <tr key={r.id} className="border-t border-violet-100 text-slate-800">
                  <td className="px-3 py-2.5"><Link href={`${basePath}/residents/${r.id}`} className="flex items-center gap-2 font-bold text-violet-800 underline decoration-violet-300 underline-offset-2"><Avatar name={r.name} size="h-8 w-8 text-[11px]" />{r.name}</Link></td>
                  <td className="px-3">{r.phone}</td>
                  {showProp && <td className="px-3">{nameOfProp(r.propertyId)}</td>}
                  <td className="px-3">{r.roomNo} / {r.bed}</td><td className="px-3">{formatINR(r.rent)}</td>
                  <td className="px-3"><Link href={`${basePath}/residents/${r.id}#payment-history`} title="Open payment history" className="inline-flex items-center gap-1.5"><PayBadge s={residentRentStatus(payments, r)} /><span className="text-[10px] font-bold text-violet-700 underline">History</span></Link></td><td className="px-3"><StayBadge s={r.status} /></td><td className="px-3">{fmtDate(r.checkInDate)}</td>
                </tr>))}</tbody>
            </table>
          </div>
          <ul className="space-y-2 md:hidden" data-testid="resident-cards">{shown.map((r) => (
            <li key={r.id}>
              <Link href={`${basePath}/residents/${r.id}`} className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-white p-3 text-xs text-slate-800">
                <Avatar name={r.name} size="h-10 w-10 text-xs" />
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="block text-sm font-extrabold text-slate-900">{r.name}</span>
                  <span className="block">{showProp ? `${nameOfProp(r.propertyId)} · ` : ''}Room {r.roomNo} / Bed {r.bed} · {formatINR(r.rent)}</span>
                  <span className="block text-slate-600">{r.phone}</span>
                  <span className="flex flex-wrap gap-1.5"><PayBadge s={residentRentStatus(payments, r)} /><StayBadge s={r.status} /></span>
                </span>
              </Link>
            </li>))}</ul>
        </>
      )}
      {registering && <RegisterResidentModal propertyId={propertyId} onClose={() => setRegistering(false)} onDone={(id) => router.push(`${basePath}/residents/${id}`)} />}
    </section>
  );
}
