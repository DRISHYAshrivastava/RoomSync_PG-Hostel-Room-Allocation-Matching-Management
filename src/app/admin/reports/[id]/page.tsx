'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { ArrowLeft, FileText, Mail, Phone, Star } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ACTION_LABEL, REPORT_STATUS_CLASS, REPORT_STATUS_LABEL, isOpenReport } from '@/lib/moderation';
import { getFile } from '@/lib/fileStore';
import { formatDate, formatINR } from '@/lib/utils';
import type { ModerationActionType } from '@/types';

const card = 'rounded-2xl border border-violet-200 bg-white p-4 sm:p-5';
const H = ({ children }: { children: React.ReactNode }) => <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-slate-700">{children}</h2>;
const stamp = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

const ACTION_BUTTON: Record<ModerationActionType, { label: string; cls: string; hint: string }> = {
  review: { label: 'Mark under review', cls: 'border-sky-300 text-sky-800', hint: 'Tell the team you are looking into this report.' },
  'request-info': { label: 'Request more information', cls: 'border-violet-300 text-violet-800', hint: 'What do you need from the reporter? They will see this.' },
  close: { label: 'Approve listing and close report', cls: 'border-emerald-300 text-emerald-800', hint: 'Why is the report not upheld? The reporter will see this.' },
  suspend: { label: 'Suspend listing', cls: 'border-amber-400 text-amber-800', hint: 'Hidden from tenants now. The owner sees the status and this reason.' },
  remove: { label: 'Remove listing', cls: 'border-rose-400 text-rose-800', hint: 'Only when justified. The listing stays archived, never deleted. The owner sees this reason.' },
  restore: { label: 'Restore listing', cls: 'border-emerald-400 text-emerald-800', hint: 'Why is the listing allowed back? It becomes visible to tenants again.' },
};

export default function AdminReportDetail() {
  const { id } = useParams<{ id: string }>();
  const { listingReports, properties, accounts, reviews, documents, moderationActions, moderateListing } = useApp();
  const report = listingReports.find((r) => r.id === id);
  const p = report ? properties.find((x) => x.id === report.propertyId) : undefined;
  const [action, setAction] = useState<ModerationActionType | null>(null);
  const [reason, setReason] = useState('');
  const [sure, setSure] = useState(false);
  const [photo, setPhoto] = useState(0);
  const [fileMsg, setFileMsg] = useState('');

  if (!report || !p) return (
    <div className={card}><h1 className="text-xl font-black">Report not found</h1><Link href="/admin/reports" className="mt-3 inline-block text-sm font-bold text-violet-700 underline">Back to the queue</Link></div>
  );

  const owner = accounts.find((a) => a.id === p.ownerId);
  const ls = p.listingStatus ?? 'active';
  const open = isOpenReport(report);
  const revs = reviews.filter((r) => r.propertyId === p.id);
  const avg = revs.length ? revs.reduce((a, r) => a + r.rating, 0) / revs.length : 0;
  const evidence = documents.filter((d) => report.evidenceDocumentIds.includes(d.id));
  const trail = moderationActions.filter((m) => m.propertyId === p.id).sort((a, b) => b.at.localeCompare(a.at));
  const adminName = (aid: string) => accounts.find((a) => a.id === aid)?.name ?? 'Admin';

  const available: ModerationActionType[] = [
    ...(open && report.status !== 'under-review' ? (['review'] as const) : []),
    ...(open ? (['request-info', 'close'] as const) : []),
    ...(ls === 'active' ? (['suspend'] as const) : []),
    ...(ls !== 'removed' ? (['remove'] as const) : []),
    ...(ls !== 'active' ? (['restore'] as const) : []),
  ];
  const submit = () => {
    if (!action) return;
    const r = moderateListing({ propertyId: p.id, reportId: open ? report.id : undefined, action, reason });
    if (r.ok) { setAction(null); setReason(''); }
  };
  const openFile = async (ref?: string) => {
    setFileMsg('');
    if (!ref) return setFileMsg('This record has no stored file.');
    const tab = window.open('', '_blank');
    try { const blob = await getFile(ref); if (tab && blob) tab.location.href = URL.createObjectURL(blob); else { tab?.close(); setFileMsg('The file is not available in this browser. Prototype files are stored per browser.'); } }
    catch { tab?.close(); setFileMsg('The file could not be opened.'); }
  };
  const needsConfirm = action === 'remove';

  return (
    <div className="space-y-5 pb-16 text-slate-900">
      <Link href="/admin/reports" className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700"><ArrowLeft className="h-4 w-4" />Moderation queue</Link>

      <header className={`${card} flex flex-wrap items-start justify-between gap-3`}>
        <div><p className="flex flex-wrap items-center gap-2"><span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${REPORT_STATUS_CLASS[report.status]}`}>{REPORT_STATUS_LABEL[report.status]}</span>
          <span className={`text-[10px] font-extrabold uppercase ${ls === 'active' ? 'text-emerald-700' : 'text-rose-700'}`}>Listing {ls}</span></p>
          <h1 className="mt-1 text-xl font-black">{p.name}</h1><p className="text-xs text-slate-600">{p.address}, {p.locality}, {p.city}</p></div>
        <p className="text-right text-xs text-slate-600">Report {report.id}<br />Sent {stamp(report.createdAt)}<br />Reporter <span className="font-mono font-bold">{report.reporterRef}</span></p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={card}>
          <H>Report</H>
          <dl className="space-y-2 text-sm">
            <div><dt className="text-[10px] font-bold uppercase text-slate-500">Reason</dt><dd className="font-bold">{report.category}</dd></div>
            <div><dt className="text-[10px] font-bold uppercase text-slate-500">Description</dt><dd className="whitespace-pre-wrap">{report.description}</dd></div>
            <div><dt className="text-[10px] font-bold uppercase text-slate-500">Evidence</dt>
              <dd>{evidence.length === 0 ? <span className="text-slate-600">No file attached.</span> : <ul className="space-y-1.5">{evidence.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 rounded-xl bg-violet-50 p-2.5 text-xs"><span className="inline-flex min-w-0 items-center gap-1.5"><FileText className="h-4 w-4 shrink-0" /><span className="truncate">{d.fileName}</span></span>
                  <button className="shrink-0 rounded-lg border border-violet-300 bg-white px-2.5 py-1 font-bold text-violet-800" onClick={() => openFile(d.fileRef)}>Open file</button></li>))}</ul>}
                {fileMsg && <p role="alert" className="mt-1 text-xs text-amber-800">{fileMsg}</p>}</dd></div>
          </dl>
          {(report.thread ?? []).length > 0 && <div className="mt-3 space-y-1.5"><p className="text-[10px] font-bold uppercase text-slate-500">Conversation with the reporter</p>
            {(report.thread ?? []).map((m, i) => <p key={i} className={`rounded-xl p-2.5 text-xs ${m.from === 'admin' ? 'bg-violet-50' : 'bg-sky-50'}`}><b>{m.from === 'admin' ? 'Admin' : `Reporter ${report.reporterRef}`}</b> · {stamp(m.at)}<br />{m.text}</p>)}</div>}
        </section>

        <section className={card}>
          <H>Authorised owner contact</H>
          {owner ? (
            <div className="space-y-1.5 text-sm"><p className="font-bold">{owner.name} {owner.status !== 'active' && <span className="ml-1 text-[10px] font-extrabold uppercase text-rose-700">{owner.status === 'archived' ? 'removed' : owner.status}</span>}</p>
              <p className="flex items-center gap-2 text-xs"><Mail className="h-3.5 w-3.5" /><a className="break-all text-violet-700 underline" href={`mailto:${owner.email}`}>{owner.email}</a></p>
              <p className="flex items-center gap-2 text-xs"><Phone className="h-3.5 w-3.5" />{owner.phone ? <a className="text-violet-700 underline" href={`tel:${owner.phone}`}>{owner.phone}</a> : 'No phone on file'}</p>
              {owner && <Link href="/admin/users" className="inline-block text-xs font-bold text-indigo-600 underline">Manage this account in People</Link>}</div>
          ) : <p className="text-sm text-slate-600">The owner account is not on record.</p>}
          <H>Moderation actions</H>
          <p className="mb-2 text-[11px] text-slate-600">Each action asks for a reason and is saved in the audit trail with your name and the time.</p>
          <div className="flex flex-wrap gap-2">{available.map((a) => (
            <button key={a} aria-pressed={action === a} onClick={() => { setAction(action === a ? null : a); setReason(''); setSure(false); }} className={`rounded-xl border bg-white px-3 py-2 text-xs font-bold ${ACTION_BUTTON[a].cls} ${action === a ? 'ring-2 ring-indigo-300' : ''}`}>{ACTION_BUTTON[a].label}</button>))}</div>
          {action && (
            <form className="mt-3 space-y-2 text-xs" onSubmit={(e) => { e.preventDefault(); submit(); }}>
              <label className="block font-bold">{ACTION_BUTTON[action].label}: reason (required)
                <textarea className="mt-1 w-full rounded-xl border border-violet-200 px-3 py-2 text-sm" rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={ACTION_BUTTON[action].hint} /></label>
              {needsConfirm && <label className="flex items-start gap-2 rounded-xl bg-rose-50 p-2.5 text-rose-900"><input type="checkbox" className="mt-0.5" checked={sure} onChange={(e) => setSure(e.target.checked)} />I confirm the evidence justifies removing this listing from the platform.</label>}
              <p className="flex gap-2"><button className="rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-4 py-2 font-bold text-white disabled:opacity-60" disabled={reason.trim().length < 5 || (needsConfirm && !sure)}>Confirm: {ACTION_BUTTON[action].label}</button>
                <button type="button" className="rounded-xl border border-violet-200 px-3 py-2 font-bold text-violet-800" onClick={() => { setAction(null); setReason(''); }}>Cancel</button></p>
            </form>
          )}
        </section>
      </div>

      <section className={card}>
        <H>Property details</H>
        <div className="grid gap-4 md:grid-cols-[320px_1fr]">
          <div className="space-y-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-violet-100">{p.images[photo] ? <Image src={p.images[photo]} alt={`${p.name} photo ${photo + 1}`} fill sizes="320px" className="object-cover" /> : <p className="p-6 text-xs text-slate-600">No photos uploaded.</p>}</div>
            {p.images.length > 1 && <div className="flex flex-wrap gap-1.5">{p.images.map((src, i) => <button key={src} aria-label={`Photo ${i + 1}`} aria-pressed={photo === i} onClick={() => setPhoto(i)} className={`relative h-12 w-16 overflow-hidden rounded-lg border-2 ${photo === i ? 'border-indigo-500' : 'border-transparent'}`}><Image src={src} alt="" fill sizes="64px" className="object-cover" /></button>)}</div>}
          </div>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {([['Monthly rent', formatINR(p.monthlyRent)], ['Security deposit', formatINR(p.securityDeposit)], ['Beds', `${p.totalBeds - p.availableBeds} occupied of ${p.totalBeds}`], ['Gender', p.genderType], ['Sharing', p.roomTypes.join(', ')],
              ['Food', `${p.foodOptions}${p.mealsIncluded ? ', meals included' : ''}`], ['Listing approval', p.verified ? 'Approved (verified)' : 'Not yet approved'], ['Listed on', p.createdAt ? formatDate(p.createdAt) : '—']] as const).map(([k, v]) => (
              <div key={k}><dt className="text-[10px] font-bold uppercase text-slate-500">{k}</dt><dd className="font-semibold capitalize">{v}</dd></div>))}
            <div className="sm:col-span-2"><dt className="text-[10px] font-bold uppercase text-slate-500">Facilities</dt><dd className="mt-1 flex flex-wrap gap-1.5">{p.amenities.length ? p.amenities.map((a) => <span key={a} className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-800">{a}</span>) : <span className="text-slate-600">None listed</span>}</dd></div>
            <div className="sm:col-span-2"><dt className="text-[10px] font-bold uppercase text-slate-500">Description</dt><dd className="text-xs">{p.description}</dd></div>
            {ls !== 'active' && <div className="sm:col-span-2 rounded-xl bg-rose-50 p-2.5 text-xs text-rose-900"><b className="uppercase">{ls}</b>{p.statusAt ? ` on ${stamp(p.statusAt)}` : ''}{p.statusReason ? `: ${p.statusReason}` : ''}</div>}
          </dl>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={card}>
          <H>Reviews ({revs.length}){revs.length > 0 && <span className="ml-2 inline-flex items-center gap-1 normal-case text-amber-700"><Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />{avg.toFixed(1)}</span>}</H>
          {revs.length === 0 ? <p className="text-sm text-slate-600">No reviews yet.</p> : <ul className="max-h-72 space-y-2 overflow-y-auto">{revs.map((r) => (
            <li key={r.id} className="rounded-xl bg-violet-50 p-2.5 text-xs"><p className="font-bold">{r.rating}/5 · {r.anonymous ? 'Anonymous resident' : r.tenantName} <span className="font-normal text-slate-500">· {formatDate(r.createdAt)}</span></p><p className="mt-0.5">{r.text}</p></li>))}</ul>}
        </section>
        <section className={card}>
          <H>Audit trail for this listing</H>
          {trail.length === 0 ? <p className="text-sm text-slate-600">No moderation actions yet.</p> : (
            <ol className="max-h-72 space-y-2 overflow-y-auto border-l-2 border-violet-200 pl-4">{trail.map((m) => (
              <li key={m.id} className="relative text-xs"><span className="absolute -left-[22px] top-1 h-3 w-3 rounded-full border-2 border-white bg-violet-500" />
                <p className="font-bold">{ACTION_LABEL[m.action]}{m.reportId === report.id ? '' : m.reportId ? ` (report ${m.reportId})` : ''}</p>
                <p className="text-slate-600">{adminName(m.adminId)} · {stamp(m.at)}</p>{m.reason && <p className="mt-0.5">Note: {m.reason}</p>}</li>))}</ol>
          )}
        </section>
      </div>
    </div>
  );
}
