'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Search, ShieldAlert } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useTrust, saveTrust } from '@/lib/trust';
import { NO_FILTERS, REPORT_CATEGORIES, REPORT_STATUS_CLASS, REPORT_STATUS_LABEL, filterReports, type ReportFilters } from '@/lib/moderation';
import type { ReportStatus } from '@/types';
import { formatDate } from '@/lib/utils';

const field = 'rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs text-slate-900';
const STATUSES: ReportStatus[] = ['pending', 'under-review', 'info-requested', 'closed', 'actioned'];

/** Moderation queue: every report sent by tenants, searchable and filterable by status, reason and date. */
export default function AdminReports() {
  const { listingReports, properties, accounts, removeProperty } = useApp();
  const { reports: legacy } = useTrust();
  const [f, setF] = useState<ReportFilters>({ ...NO_FILTERS, status: 'open' });
  const set = (patch: Partial<ReportFilters>) => setF((x) => ({ ...x, ...patch }));
  const list = filterReports(listingReports, properties, f);
  const pname = (id: string) => properties.find((p) => p.id === id);
  const count = (s: ReportStatus) => listingReports.filter((r) => r.status === s).length;
  const dirty = JSON.stringify(f) !== JSON.stringify({ ...NO_FILTERS, status: 'open' });
  const dismissLegacy = (id: string) => saveTrust((t) => ({ reports: t.reports.filter((r) => r.propertyId !== id) }));

  return (
    <div className="space-y-5 pb-16 text-slate-900">
      <div><h1 className="flex items-center gap-2 text-2xl font-black"><ShieldAlert className="h-6 w-6 text-rose-600" />Moderation queue</h1>
        <p className="text-xs text-slate-600">Reports about listings. Reporters appear only as a protected reference. Every action asks for a reason and is saved in the audit trail.</p></div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => set({ status: f.status === s ? 'all' : s })} aria-pressed={f.status === s}
            className={`rounded-2xl border p-3 text-left ${f.status === s ? 'border-indigo-400 bg-indigo-50' : 'border-violet-200 bg-white'}`}>
            <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-600">{REPORT_STATUS_LABEL[s]}</span><strong className="text-2xl font-black">{count(s)}</strong></button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-violet-200 bg-white p-3">
        <label className="relative min-w-[200px] flex-1 text-[11px] font-bold text-slate-600">Search
          <Search className="absolute left-3 top-[30px] h-4 w-4 text-slate-500" /><input className={`${field} mt-1 w-full pl-9`} placeholder="Property, owner, area, reason, reference" value={f.q} onChange={(e) => set({ q: e.target.value })} /></label>
        <label className="text-[11px] font-bold text-slate-600">Status<select className={`${field} mt-1 block`} value={f.status} onChange={(e) => set({ status: e.target.value as ReportFilters['status'] })}>
          <option value="all">All statuses</option><option value="open">Open (needs attention)</option>{STATUSES.map((s) => <option key={s} value={s}>{REPORT_STATUS_LABEL[s]}</option>)}</select></label>
        <label className="text-[11px] font-bold text-slate-600">Reason<select className={`${field} mt-1 block`} value={f.category} onChange={(e) => set({ category: e.target.value })}>
          <option value="all">All reasons</option>{REPORT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="text-[11px] font-bold text-slate-600">From<input type="date" className={`${field} mt-1 block`} value={f.from} max={f.to || undefined} onChange={(e) => set({ from: e.target.value })} /></label>
        <label className="text-[11px] font-bold text-slate-600">To<input type="date" className={`${field} mt-1 block`} value={f.to} min={f.from || undefined} onChange={(e) => set({ to: e.target.value })} /></label>
        {dirty && <button className="rounded-xl border border-violet-200 px-3 py-2 text-xs font-bold text-violet-800" onClick={() => setF({ ...NO_FILTERS, status: 'open' })}>Reset</button>}
      </div>

      <p className="text-xs text-slate-600" role="status">{list.length} of {listingReports.length} report{listingReports.length === 1 ? '' : 's'} shown</p>
      <div className="overflow-x-auto rounded-2xl border border-violet-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="text-[10px] uppercase text-slate-500"><tr>{['Date', 'Listing', 'Reason', 'Reporter', 'Report status', 'Listing status', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {list.map((r) => { const p = pname(r.propertyId); const ls = p?.listingStatus ?? 'active'; return (
              <tr key={r.id} className="border-t border-violet-200">
                <td className="whitespace-nowrap px-4 py-3">{formatDate(r.createdAt)}</td>
                <td className="px-4 font-bold">{p?.name ?? 'Unknown listing'}<span className="block text-[11px] font-normal text-slate-500">{p?.locality}</span></td>
                <td className="px-4">{r.category}</td>
                <td className="px-4 font-mono text-[11px]">{r.reporterRef}</td>
                <td className="px-4"><span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${REPORT_STATUS_CLASS[r.status]}`}>{REPORT_STATUS_LABEL[r.status]}</span></td>
                <td className="px-4"><span className={`text-[10px] font-extrabold uppercase ${ls === 'active' ? 'text-emerald-700' : 'text-rose-700'}`}>{ls}</span></td>
                <td className="px-4"><Link href={`/admin/reports/${r.id}`} className="rounded-lg bg-gradient-to-r from-sky-600 to-violet-600 px-3 py-1.5 text-[11px] font-bold text-white">Open</Link></td>
              </tr>
            ); })}
            {list.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-600">{listingReports.length === 0 ? 'No reports yet. Tenants can report a listing from its card or page.' : 'No report matches these filters.'}</td></tr>}
          </tbody>
        </table>
      </div>

      {legacy.length > 0 && (
        <section className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">
          <h2 className="font-extrabold">Earlier quick reports ({legacy.length})</h2>
          <p className="text-xs text-slate-700">These were sent with the old one-line report button and are kept on this device. New reports use the form above.</p>
          <ul className="space-y-1.5 text-xs">{legacy.map((r) => { const p = pname(r.propertyId); const owner = accounts.find((a) => a.id === p?.ownerId); return (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-2.5"><span><b>{p?.name ?? 'Unknown listing'}</b>: {r.reason}{owner ? ` · owner ${owner.name}` : ''}</span>
              <span className="flex gap-1.5">{p && p.listingStatus !== 'removed' && <button className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white" onClick={() => { const why = window.prompt(`Why remove ${p.name}? The reason is saved in the audit trail.`)?.trim(); if (why) removeProperty(p.id, why); }}>Remove listing</button>}
                <button className="rounded-lg border border-slate-300 px-2.5 py-1 font-bold" onClick={() => dismissLegacy(r.propertyId)}>Dismiss</button></span></li>
          ); })}</ul>
        </section>
      )}
    </div>
  );
}
