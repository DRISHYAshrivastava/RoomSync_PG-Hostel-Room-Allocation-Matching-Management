'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Bookmark, BookmarkCheck, Clock, FileText, History, Search, Send, Trash2, Home } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { EnquiryStatusBadge, fmtDateTime } from '@/components/enquiry/enquiryUi';
import { accommodationHistory, describeSearch, enquiryHistory, searchHref } from '@/lib/resident';
import { formatDate, formatINR } from '@/lib/utils';

type Tab = 'search' | 'enquiries' | 'stays';
const TABS: { key: Tab; label: string; icon: typeof Search }[] = [
  { key: 'search', label: 'Search History', icon: Search },
  { key: 'enquiries', label: 'Enquiry History', icon: Send },
  { key: 'stays', label: 'Accommodation History', icon: Home },
];
const empty = (t: string) => <p className="rounded-2xl border border-dashed border-violet-200 bg-white p-8 text-center text-sm text-slate-600">{t}</p>;
const ghost = 'inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-violet-800 hover:bg-violet-50';

function HistoryContent() {
  const { searchHistory, enquiries, stays, properties: listed, stayProperties, documents, payments, complaints, reviews, residents, currentAccount, saveSearch, removeSearchHistoryEntry, clearSearchHistory } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const initial = (TABS.find((t) => t.key === params.get('tab'))?.key ?? 'search') as Tab;
  const [tab, setTab] = useState<Tab>(initial);
  const [openStay, setOpenStay] = useState<string | null>(null);

  const properties = [...listed, ...stayProperties];
  const mySearches = [...searchHistory].filter((h) => h.tenantId === currentAccount?.id).sort((a, b) => Number(!!b.saved) - Number(!!a.saved) || b.at.localeCompare(a.at));
  const enq = enquiryHistory(enquiries, currentAccount?.id);
  const stayList = accommodationHistory({ stays, properties, documents, payments, complaints, reviews, residents }, currentAccount?.id);
  const counts: Record<Tab, number> = { search: mySearches.length, enquiries: enq.all.length, stays: stayList.length };
  const pick = (t: Tab) => { setTab(t); router.replace(`/tenant/history?tab=${t}`); };

  return (
    <div className="space-y-6 pb-16 text-slate-900">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-indigo-600"><History className="h-3.5 w-3.5" />Your records</span>
        <h1 className="mt-1 text-2xl font-black tracking-tight">History</h1>
        <p className="text-xs text-slate-600">Built only from what you actually searched, sent and lived in. Nothing here is a sample.</p>
      </div>

      <div role="tablist" aria-label="History" className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-violet-200 bg-white p-1 w-fit">
        {TABS.map((t) => { const I = t.icon; return (
          <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => pick(t.key)} className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold ${tab === t.key ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white shadow' : 'text-slate-700 hover:text-violet-700'}`}><I className="h-3.5 w-3.5" />{t.label} ({counts[t.key]})</button>
        ); })}
      </div>

      {tab === 'search' && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-slate-600">Searches you run on Explore Rooms are recorded here. Pin one to keep it when you clear your history.</p>
            {mySearches.some((h) => !h.saved) && <button className={ghost} onClick={() => { if (window.confirm('Clear your search history? Pinned searches are kept.')) clearSearchHistory(); }}><Trash2 className="h-3.5 w-3.5" />Clear history</button>}</div>
          {mySearches.length === 0 ? empty('No searches yet. Search or filter on Explore Rooms and it will appear here.') : (
            <ul className="space-y-2">{mySearches.map((h) => (
              <li key={h.id} className="rounded-2xl border border-violet-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-extrabold">{h.saved && <BookmarkCheck className="h-4 w-4 text-indigo-600" aria-label="Saved search" />}{h.label || (h.query ? `“${h.query}”` : 'Filtered search')}</p>
                    <p className="mt-1 flex flex-wrap gap-1.5">{describeSearch(h).map((c) => <span key={c} className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-800">{c}</span>)}</p>
                    <p className="mt-1 text-[11px] text-slate-600">{fmtDateTime(h.at)}{typeof h.resultCount === 'number' ? ` · ${h.resultCount} result${h.resultCount === 1 ? '' : 's'}` : ''}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Link href={searchHref(h)} className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-600 to-violet-600 px-3 py-1.5 text-[11px] font-bold text-white"><Search className="h-3.5 w-3.5" />Run again</Link>
                    <button className={ghost} onClick={() => saveSearch({ id: h.id })}>{h.saved ? <><Bookmark className="h-3.5 w-3.5" />Unpin</> : <><BookmarkCheck className="h-3.5 w-3.5" />Save</>}</button>
                    <button className={ghost} aria-label="Remove from history" onClick={() => removeSearchHistoryEntry(h.id)}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </li>
            ))}</ul>
          )}
        </section>
      )}

      {tab === 'enquiries' && (
        <section className="space-y-3">
          {enq.all.length === 0 ? empty('You have not sent any enquiries yet.') : (
            <ul className="space-y-2">{enq.all.map((e) => (
              <li key={e.id} className="rounded-2xl border border-violet-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0"><p className="flex flex-wrap items-center gap-2"><EnquiryStatusBadge status={e.status} tenant /><span className="text-[11px] text-slate-600">Sent {formatDate(e.createdAt)}</span></p>
                    <p className="mt-1 text-sm font-extrabold">{e.propertyName}</p><p className="text-xs text-slate-600">{e.propertyLocality} · {formatINR(e.monthlyRent)}/mo · move-in {e.preferredMoveInDate}</p>
                    {e.visitDate && <p className="text-xs font-semibold text-indigo-700">Visit: {e.visitDate}</p>}
                    {e.status === 'rejected' && e.rejectionReason && <p className="mt-1 text-xs text-rose-800">Reason: {e.rejectionReason}</p>}
                    {e.status === 'withdrawn' && <p className="mt-1 text-xs text-slate-600">Withdrawn {e.withdrawnAt ? formatDate(e.withdrawnAt) : ''}{e.withdrawReason ? ` · ${e.withdrawReason}` : ''}</p>}</div>
                  <Link href={`/tenant/requests/${e.id}`} className={ghost}>Open</Link>
                </div>
              </li>
            ))}</ul>
          )}
        </section>
      )}

      {tab === 'stays' && (
        <section className="space-y-3">
          {stayList.length === 0 ? empty('You have no stays yet. A stay appears here once an owner or manager allocates you a bed.') : (
            <ul className="space-y-3">{stayList.map((h) => {
              const s = h.stay; const open = openStay === s.id;
              const pays = payments.filter((p) => p.residentId === s.residentId).sort((a, b) => b.period.localeCompare(a.period));
              const docs = documents.filter((d) => d.residentId === s.residentId && d.category !== 'attachment' && d.category !== 'evidence');
              return (
                <li key={s.id} className="rounded-2xl border border-violet-200 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${h.current ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>{h.current ? (s.status === 'notice' ? 'On notice' : 'Current stay') : 'Checked out'}</span></p>
                      <p className="mt-1 text-base font-extrabold">{h.property?.name ?? 'Property'}</p>
                      <p className="text-xs text-slate-700">Room {s.roomNo} · Bed {s.bed} · {formatDate(s.checkIn)} to {s.actualCheckout ? formatDate(s.actualCheckout) : s.expectedCheckout ? `${formatDate(s.expectedCheckout)} (expected)` : 'open'}</p>
                      <p className="text-xs text-slate-700">{formatINR(s.rent)}/month · deposit {formatINR(s.deposit)}</p>
                      {s.previousBeds?.length ? <p className="text-[11px] text-slate-600">Earlier beds: {s.previousBeds.map((p) => `Room ${p.roomNo} / ${p.bed} until ${formatDate(p.until)}`).join('; ')}</p> : null}
                    </div>
                    <button className={ghost} onClick={() => setOpenStay(open ? null : s.id)}>{open ? 'Hide records' : 'Show records'}</button>
                  </div>
                  <p className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-700">
                    <span className="rounded-full bg-violet-50 px-2 py-0.5">{h.documents} document{h.documents === 1 ? '' : 's'}</span><span className="rounded-full bg-violet-50 px-2 py-0.5">{h.payments} payment record{h.payments === 1 ? '' : 's'} · {formatINR(h.paidTotal)} paid</span>
                    <span className="rounded-full bg-violet-50 px-2 py-0.5">{h.complaints} complaint{h.complaints === 1 ? '' : 's'}</span>{h.review && <span className="rounded-full bg-violet-50 px-2 py-0.5">Reviewed {h.review.rating}/5</span>}</p>
                  {open && (
                    <div className="mt-3 grid gap-3 border-t border-violet-100 pt-3 md:grid-cols-2">
                      <div><h3 className="mb-1 text-xs font-extrabold uppercase text-slate-700">Payments</h3>
                        {pays.length === 0 ? <p className="text-xs text-slate-600">No payment records.</p> : <ul className="space-y-1">{pays.map((p) => <li key={p.id} className="flex justify-between rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs"><span>{p.period}</span><span className="font-bold">{formatINR(p.paidAmount)} / {formatINR(p.amount)} · {p.status}</span></li>)}</ul>}</div>
                      <div><h3 className="mb-1 text-xs font-extrabold uppercase text-slate-700">Documents</h3>
                        {docs.length === 0 ? <p className="text-xs text-slate-600">No documents.</p> : <ul className="space-y-1">{docs.map((d) => <li key={d.id} className="flex items-center justify-between gap-2 rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs"><span className="inline-flex min-w-0 items-center gap-1.5"><FileText className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{d.title}</span></span><span className="shrink-0 text-slate-600">{d.verification.replace('-', ' ')}</span></li>)}</ul>}
                        <Link href="/tenant/resident/documents" className="mt-1.5 inline-block text-xs font-bold text-indigo-600 underline">Open document vault</Link></div>
                    </div>
                  )}
                </li>
              );
            })}</ul>
          )}
        </section>
      )}
      <p className="flex items-center gap-1.5 text-[11px] text-slate-500"><Clock className="h-3 w-3" />Checkout never deletes anything: stays, payments, documents, complaints and reviews are kept.</p>
    </div>
  );
}

export default function HistoryPage() {
  return <Suspense fallback={null}><HistoryContent /></Suspense>;
}
