'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Calendar, CheckCircle2, Clock, GraduationCap, MessageSquare, Send, XCircle } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { EnquiryStatus } from '@/types';
import { enquiryTimeline, isOpenEnquiry } from '@/lib/ops/enquiries';
import { formatINR } from '@/lib/utils';
import { EnquiryStatusBadge, fmtDateTime, visitSlot } from './enquiryUi';

const inputCls = 'w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-violet-500 focus:outline-none';
const btnPrimary = 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow hover:opacity-95 disabled:opacity-60';
const btnGhost = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-violet-800 hover:bg-violet-50 disabled:opacity-60';
const btnDanger = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60';
const card = 'rounded-2xl border border-violet-200 bg-white p-4 sm:p-5';
const H = ({ children }: { children: React.ReactNode }) => <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-slate-700">{children}</h2>;

type Mode = 'tenant' | 'staff';
type StaffPanel = null | 'accept' | 'visit' | 'reject';

/**
 * The enquiry detail page. The tenant, the owner and the assigned manager all open the SAME Enquiry record:
 * status, timeline, conversation, visit details, owner response and rejection reason.
 */
export default function EnquiryDetail({ enquiryId, mode, backHref }: { enquiryId: string; mode: Mode; backHref: string }) {
  const { enquiries, currentAccount, markEnquiryViewed, updateEnquiryStatus, cancelEnquiry, sendEnquiryMessage, updateVisitPreference } = useApp();
  const e = enquiries.find((x) => x.id === enquiryId);
  const staff = mode === 'staff';

  // Opening an enquiry as staff marks it viewed (once; the status change stops the effect).
  useEffect(() => { if (staff && e?.status === 'pending') markEnquiryViewed(e.id); }, [staff, e?.id, e?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const [msg, setMsg] = useState('');
  const [panel, setPanel] = useState<StaffPanel>(null);
  const [reply, setReply] = useState('');
  const [reason, setReason] = useState('');
  const [vDate, setVDate] = useState(''); const [vTime, setVTime] = useState('11:00');
  const [editPref, setEditPref] = useState(false);
  const [pDate, setPDate] = useState(''); const [pTime, setPTime] = useState(''); const [pNote, setPNote] = useState(''); const [pMove, setPMove] = useState('');
  const [withdrawing, setWithdrawing] = useState(false); const [wReason, setWReason] = useState('');

  if (!e) return (
    <div className={`${card} text-slate-900`}><h1 className="text-xl font-black">Enquiry not available</h1>
      <p className="mt-2 text-sm text-slate-600">It does not exist, or it belongs to someone else.</p><Link href={backHref} className="mt-4 inline-block text-sm font-bold text-violet-700 underline">Back to enquiries</Link></div>
  );

  const open = isOpenEnquiry(e);
  const timeline = enquiryTimeline(e);
  const hasSlot = ['visit-scheduled', 'rescheduled'].includes(e.status);
  const send = () => { if (!msg.trim()) return; const r = sendEnquiryMessage(e.id, msg); if (r.ok) setMsg(''); };
  const decide = (status: EnquiryStatus, visit?: string, note?: string) => { const r = updateEnquiryStatus(e.id, status, visit, note); if (r.ok) { setPanel(null); setReply(''); setReason(''); } };
  const startPref = () => { setPDate(e.preferredVisit?.date ?? ''); setPTime(e.preferredVisit?.time ?? ''); setPNote(e.preferredVisit?.note ?? ''); setPMove(e.preferredMoveInDate); setEditPref(true); };
  const savePref = () => {
    const r = updateVisitPreference(e.id, { ...(pDate ? { date: pDate, time: pTime, note: pNote } : {}), ...(pMove && pMove !== e.preferredMoveInDate ? { moveInDate: pMove } : {}) });
    if (r.ok) setEditPref(false);
  };
  const roleLabel = (r: string) => (r === 'tenant' ? (staff ? e.tenantName : 'You') : r === 'owner' ? 'Owner' : 'Manager');
  const fromMe = (role: string, id?: string) => (id ? id === currentAccount?.id : (role === 'tenant') === !staff);

  return (
    <div className="space-y-5 pb-16 text-slate-900">
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700"><ArrowLeft className="h-4 w-4" />All enquiries</Link>

      <header className={`${card} flex flex-wrap items-start gap-4`}>
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-violet-100">{e.propertyImage && <Image src={e.propertyImage} alt={e.propertyName} fill sizes="80px" className="object-cover" />}</div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex flex-wrap items-center gap-2"><EnquiryStatusBadge status={e.status} tenant={!staff} /><span className="text-[11px] text-slate-600">Sent {fmtDateTime(e.createdAt)}</span></p>
          <h1 className="text-xl font-black">{staff ? `${e.tenantName} → ${e.propertyName}` : e.propertyName}</h1>
          <p className="text-xs text-slate-700">{e.propertyLocality} · {formatINR(e.monthlyRent)}/mo · Host: <b>{e.ownerName}</b></p>
          {staff && <p className="flex flex-wrap items-center gap-x-3 text-xs text-slate-700"><span className="inline-flex items-center gap-1"><GraduationCap className="h-3.5 w-3.5 text-sky-700" />{e.tenantCollege}</span><span>{e.tenantPhone}</span><span className="break-all">{e.tenantEmail}</span></p>}
        </div>
        {!staff && <Link href={`/tenant/rooms/${e.propertyId}`} className={btnGhost}>View property</Link>}
      </header>

      {e.status === 'rejected' && (
        <section className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900"><p className="flex items-center gap-2 font-extrabold"><XCircle className="h-4 w-4" />Declined</p>
          <p className="mt-1"><b>Reason:</b> {e.rejectionReason || 'No reason was recorded.'}</p></section>
      )}
      {e.status === 'withdrawn' && (
        <section className="rounded-2xl border border-slate-300 bg-slate-50 p-4 text-sm text-slate-800"><p className="font-extrabold">Withdrawn {e.withdrawnAt ? fmtDateTime(e.withdrawnAt) : ''}</p>{e.withdrawReason && <p className="mt-1">Reason given: {e.withdrawReason}</p>}</section>
      )}
      {e.ownerResponse && e.status !== 'rejected' && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><p className="font-extrabold">Owner response</p><p className="mt-1">{e.ownerResponse}</p></section>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={card}>
          <H>Status timeline</H>
          <ol className="space-y-3 border-l-2 border-violet-200 pl-4">
            {timeline.map((t, i) => (
              <li key={`${t.at}-${i}`} className="relative text-sm">
                <span className={`absolute -left-[22px] top-1 h-3 w-3 rounded-full border-2 border-white ${i === timeline.length - 1 ? 'bg-violet-600' : 'bg-violet-300'}`} />
                <p className="flex flex-wrap items-center gap-2 font-bold text-slate-900">{t.status ? <EnquiryStatusBadge status={t.status} tenant={!staff} /> : <span className="text-xs text-slate-700">Update</span>}<span className="text-[11px] font-normal text-slate-600">{fmtDateTime(t.at)}</span></p>
                <p className="mt-0.5 text-xs text-slate-700">{t.note} <span className="text-slate-500">· {t.role === 'tenant' && !staff ? 'You' : t.by}</span></p>
              </li>
            ))}
          </ol>
        </section>

        <section className={`${card} space-y-3`}>
          <H>Visit details</H>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-violet-50 p-3"><dt className="text-[10px] font-bold uppercase text-slate-600">Confirmed visit</dt><dd className="mt-0.5 font-bold">{e.visitDate ? <span className="inline-flex items-center gap-1 text-indigo-800"><Calendar className="h-3.5 w-3.5" />{e.visitDate}</span> : <span className="font-normal text-slate-600">Not scheduled yet</span>}</dd></div>
            <div className="rounded-xl bg-violet-50 p-3"><dt className="text-[10px] font-bold uppercase text-slate-600">{staff ? 'Tenant prefers' : 'Your preferred visit'}</dt><dd className="mt-0.5 font-bold">{e.preferredVisit ? `${e.preferredVisit.date}${e.preferredVisit.time ? ` at ${e.preferredVisit.time}` : ''}` : <span className="font-normal text-slate-600">No preference given</span>}</dd>{e.preferredVisit?.note && <dd className="mt-1 text-xs text-slate-700">{e.preferredVisit.note}</dd>}</div>
            <div className="rounded-xl bg-violet-50 p-3 sm:col-span-2"><dt className="text-[10px] font-bold uppercase text-slate-600">Target move-in</dt><dd className="mt-0.5 font-bold">{e.preferredMoveInDate}</dd></div>
          </dl>
          {!staff && open && !editPref && <button className={btnGhost} onClick={startPref}><Clock className="h-3.5 w-3.5" />Change visit details</button>}
          {!staff && open && editPref && (
            <div className="space-y-2 rounded-xl border border-violet-200 p-3 text-xs">
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="font-bold">Preferred visit date<input type="date" className={inputCls} value={pDate} onChange={(x) => setPDate(x.target.value)} /></label>
                <label className="font-bold">Preferred time<input type="time" className={inputCls} value={pTime} onChange={(x) => setPTime(x.target.value)} /></label>
              </div>
              <label className="block font-bold">Note for the host<input className={inputCls} value={pNote} maxLength={300} onChange={(x) => setPNote(x.target.value)} placeholder="For example: after 5 pm, I will come with a parent" /></label>
              <label className="block font-bold">Target move-in date<input type="date" className={inputCls} value={pMove} onChange={(x) => setPMove(x.target.value)} /></label>
              {hasSlot && <p className="text-[11px] text-amber-800">A visit is already confirmed. Saving tells the host you want a different slot; they will reschedule it.</p>}
              <div className="flex gap-2"><button className={btnPrimary} onClick={savePref}>Save</button><button className={btnGhost} onClick={() => setEditPref(false)}>Cancel</button></div>
            </div>
          )}
        </section>
      </div>

      {staff && open && (
        <section className={`${card} space-y-3`}>
          <H>Your response</H>
          <div className="flex flex-wrap gap-2">
            {['pending', 'viewed'].includes(e.status) && <button className={btnPrimary} onClick={() => setPanel(panel === 'accept' ? null : 'accept')}><CheckCircle2 className="h-3.5 w-3.5" />Accept</button>}
            {['pending', 'viewed', 'accepted', 'visit-scheduled', 'rescheduled'].includes(e.status) && <button className={btnGhost} onClick={() => { setVDate(e.preferredVisit?.date ?? ''); setPanel(panel === 'visit' ? null : 'visit'); }}><Calendar className="h-3.5 w-3.5" />{hasSlot ? 'Reschedule visit' : 'Schedule visit'}</button>}
            {hasSlot && <button className={btnPrimary} onClick={() => { if (window.confirm('Confirm that this tenant is joining? The enquiry will be closed as "bed allocated". Allocate the bed from Rooms or Residents.')) decide('completed'); }}>Confirm bed allocation</button>}
            <button className={btnDanger} onClick={() => setPanel(panel === 'reject' ? null : 'reject')}><XCircle className="h-3.5 w-3.5" />Decline</button>
          </div>
          {panel === 'accept' && (
            <div className="space-y-2 text-xs"><label className="block font-bold">Reply to the tenant (optional)<textarea className={inputCls} rows={2} value={reply} maxLength={1000} onChange={(x) => setReply(x.target.value)} placeholder="For example: A bed is available from the 1st. Happy to show you around." /></label>
              <button className={btnPrimary} onClick={() => decide('accepted', undefined, reply)}>Send acceptance</button></div>
          )}
          {panel === 'visit' && (
            <div className="space-y-2 text-xs">
              <div className="grid gap-2 sm:grid-cols-2"><label className="font-bold">Visit date<input type="date" className={inputCls} value={vDate} onChange={(x) => setVDate(x.target.value)} /></label><label className="font-bold">Time<input type="time" className={inputCls} value={vTime} onChange={(x) => setVTime(x.target.value)} /></label></div>
              <label className="block font-bold">Note to the tenant (optional)<input className={inputCls} value={reply} maxLength={1000} onChange={(x) => setReply(x.target.value)} placeholder="Ask for the manager at the gate" /></label>
              <button className={btnPrimary} disabled={!vDate} onClick={() => decide('visit-scheduled', visitSlot(vDate, vTime), reply)}>{hasSlot ? 'Confirm new slot' : 'Confirm slot'}</button>
            </div>
          )}
          {panel === 'reject' && (
            <div className="space-y-2 text-xs"><label className="block font-bold">Reason for declining (the tenant will see this)<textarea className={inputCls} rows={2} value={reason} maxLength={1000} onChange={(x) => setReason(x.target.value)} placeholder="For example: No bed is free before March." /></label>
              <button className={btnDanger} disabled={reason.trim().length < 3} onClick={() => decide('rejected', undefined, reason)}>Decline enquiry</button></div>
          )}
        </section>
      )}

      <section className={card}>
        <H>Conversation</H>
        <ul className="space-y-2">
          <li className={`flex ${staff ? 'justify-start' : 'justify-end'}`}><div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${staff ? 'bg-violet-50' : 'bg-violet-600 text-white'}`}>
            <p className="text-[10px] font-bold opacity-80">{staff ? e.tenantName : 'You'} · original enquiry · {fmtDateTime(e.createdAt)}</p><p className="mt-0.5 whitespace-pre-wrap">{e.message}</p></div></li>
          {(e.thread ?? []).map((m) => { const mine = fromMe(m.role, m.senderId); return (
            <li key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${mine ? 'bg-violet-600 text-white' : 'bg-violet-50 text-slate-900'}`}>
              <p className="text-[10px] font-bold opacity-80">{mine ? 'You' : roleLabel(m.role) + (m.role !== 'tenant' ? ` · ${m.senderName}` : '')} · {fmtDateTime(m.at)}</p><p className="mt-0.5 whitespace-pre-wrap">{m.body}</p></div></li>
          ); })}
        </ul>
        {open ? (
          <form className="mt-3 flex gap-2" onSubmit={(x) => { x.preventDefault(); send(); }}>
            <input aria-label="Message" className={inputCls} value={msg} maxLength={1000} onChange={(x) => setMsg(x.target.value)} placeholder={staff ? 'Reply to the tenant…' : 'Ask the host a question…'} />
            <button className={btnPrimary} disabled={!msg.trim()}><Send className="h-3.5 w-3.5" />Send</button>
          </form>
        ) : <p className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700"><MessageSquare className="h-4 w-4" />This enquiry is closed, so the conversation is read-only.</p>}
      </section>

      {!staff && open && (
        <section className={`${card} space-y-2`}>
          <H>Withdraw enquiry</H>
          {!withdrawing ? <button className={btnDanger} onClick={() => setWithdrawing(true)}>Withdraw this enquiry</button> : (
            <div className="space-y-2 text-xs"><label className="block font-bold">Reason (optional)<input className={inputCls} value={wReason} maxLength={300} onChange={(x) => setWReason(x.target.value)} placeholder="For example: I found a place" /></label>
              <p className="text-slate-600">It stays in your Enquiry History. The host is told.</p>
              <div className="flex gap-2"><button className={btnDanger} onClick={() => cancelEnquiry(e.id, wReason)}>Yes, withdraw</button><button className={btnGhost} onClick={() => setWithdrawing(false)}>Keep it</button></div></div>
          )}
        </section>
      )}
    </div>
  );
}
