'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Flag } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { REPORT_STATUS_CLASS, REPORT_STATUS_LABEL, isOpenReport } from '@/lib/moderation';
import { formatDate } from '@/lib/utils';

/** The reporter's own reports. They see the outcome and any question from the admin, and can reply. */
export default function MyReportsPage() {
  const { listingReports, properties, stayProperties, currentAccount, respondToReport } = useApp();
  const [reply, setReply] = useState<Record<string, string>>({});
  const mine = listingReports.filter((r) => r.reporterId === currentAccount?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const nameOf = (id: string) => [...properties, ...stayProperties].find((p) => p.id === id)?.name ?? 'Listing';

  return (
    <div className="space-y-5 pb-16 text-slate-900">
      <div><span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-rose-700"><Flag className="h-3.5 w-3.5" />Listing reports</span>
        <h1 className="mt-1 text-2xl font-black">My reports</h1>
        <p className="text-xs text-slate-600">Reports you sent about listings. The owner never sees who reported, and the admin team sees only a protected reference.</p></div>
      {mine.length === 0 ? <p className="rounded-2xl border border-dashed border-violet-200 bg-white p-8 text-center text-sm text-slate-600">You have not reported any listing. Use <b>Report</b> on a listing card or page.</p> : (
        <ul className="space-y-3">{mine.map((r) => (
          <li key={r.id} className="space-y-2 rounded-2xl border border-violet-200 bg-white p-4 text-sm">
            <p className="flex flex-wrap items-center justify-between gap-2"><b>{nameOf(r.propertyId)}</b><span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${REPORT_STATUS_CLASS[r.status]}`}>{REPORT_STATUS_LABEL[r.status]}</span></p>
            <p className="text-xs text-slate-600">{r.category} · sent {formatDate(r.createdAt)}{r.evidenceDocumentIds.length ? ` · ${r.evidenceDocumentIds.length} file attached` : ''}</p>
            <p className="text-xs">{r.description}</p>
            {(r.thread ?? []).map((m, i) => (
              <p key={i} className={`rounded-xl p-2.5 text-xs ${m.from === 'admin' ? 'bg-violet-50 text-violet-900' : 'bg-sky-50 text-sky-900'}`}><b>{m.from === 'admin' ? 'Platform admin' : 'You'}</b> · {formatDate(m.at)}<br />{m.text}</p>
            ))}
            {isOpenReport(r) && (
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = reply[r.id] ?? ''; if (respondToReport(r.id, t).ok) setReply({ ...reply, [r.id]: '' }); }}>
                <input aria-label="Add information" className="w-full rounded-xl border border-violet-200 px-3 py-2 text-xs" maxLength={2000} placeholder={r.status === 'info-requested' ? 'Reply to the admin…' : 'Add more detail…'} value={reply[r.id] ?? ''} onChange={(e) => setReply({ ...reply, [r.id]: e.target.value })} />
                <button className="rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60" disabled={(reply[r.id] ?? '').trim().length < 3}>Send</button>
              </form>
            )}
          </li>
        ))}</ul>
      )}
      <Link href="/tenant/rooms" className="inline-block text-xs font-bold text-indigo-600 underline">Back to Explore Rooms</Link>
    </div>
  );
}
