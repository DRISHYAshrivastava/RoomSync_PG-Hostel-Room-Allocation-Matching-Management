'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, BedDouble, Calendar, Check, CheckCircle2, Clock, Download, Eye, FileText, GraduationCap, Image as ImageIcon, MessageSquare, Paperclip, Phone, Send, Undo2, X, XCircle } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { DocumentRecord, Enquiry, EnquiryStatus } from '@/types';
import { enquiryTimeline, isOpenEnquiry } from '@/lib/ops/enquiries';
import { tenantStaysHere } from '@/lib/ops/enquiryFlow';
import { ALLOWED_TYPES, deleteFile, detectMime, formatBytes, newFileRef, putFile, validateFile } from '@/lib/fileStore';
import DocPreviewModal, { downloadDocument } from '@/components/docs/DocPreviewModal';
import CallButton from '@/components/common/CallButton';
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
type StepState = 'done' | 'current' | 'todo' | 'bad';
interface Step { key: string; title: string; detail?: string; at?: string; state: StepState }

/** The journey of an enquiry, drawn like the complaint tracker: every step is derived from what really happened. */
function journey(e: Enquiry, offer: { status: string; createdAt: string; roomNo: string; bedLabel: string; changeRequest?: { resolvedAt?: string } } | undefined, staff: boolean): Step[] {
  const staffMsg = (e.thread ?? []).find((m) => m.role !== 'tenant');
  const replied = !!(e.ownerResponse || staffMsg || ['accepted', 'visit-scheduled', 'rescheduled', 'completed'].includes(e.status));
  const allocated = e.status === 'completed' || offer?.status === 'accepted';
  const steps: Step[] = [
    { key: 'sent', title: 'Enquiry sent', at: e.createdAt, state: 'done' },
    { key: 'seen', title: staff ? 'You viewed it' : 'Seen by the host', at: e.viewedAt, state: e.viewedAt || e.status !== 'pending' ? 'done' : 'current' },
    { key: 'reply', title: staff ? 'You replied' : 'Host replied', detail: e.ownerResponse, at: staffMsg?.at, state: replied ? 'done' : 'todo' },
    { key: 'visit', title: e.visitDate ? `Visit ${e.status === 'rescheduled' ? 'rescheduled' : 'scheduled'}: ${e.visitDate}` : 'Visit (optional)', state: e.visitDate ? 'done' : 'todo' },
    { key: 'bedreq', title: e.bedRequest ? 'Bed allocation requested' : 'Bed allocation request', detail: e.bedRequest?.note, at: e.bedRequest?.at, state: e.bedRequest || offer ? 'done' : 'todo' },
    { key: 'offer', title: offer ? `Bed offered: Room ${offer.roomNo}, Bed ${offer.bedLabel}` : 'Bed offer', at: offer?.createdAt, detail: offer?.changeRequest && !offer.changeRequest.resolvedAt ? 'Changes requested, waiting for the host' : undefined, state: offer ? (offer.status === 'pending' ? 'current' : offer.status === 'accepted' ? 'done' : 'bad') : 'todo' },
    { key: 'alloc', title: 'Bed confirmed and allocated', state: allocated ? 'done' : 'todo' },
  ];
  if (e.status === 'rejected') steps.push({ key: 'end', title: 'Declined by the host', detail: e.rejectionReason, state: 'bad' });
  if (e.status === 'withdrawn') steps.push({ key: 'end', title: 'Revoked by the tenant', at: e.withdrawnAt, detail: e.withdrawReason, state: 'bad' });
  // The first step that is not done and not terminal is "current" when nothing else is.
  if (!steps.some((s) => s.state === 'current') && !['rejected', 'withdrawn', 'completed'].includes(e.status)) { const i = steps.findIndex((s) => s.state === 'todo'); if (i >= 0) steps[i] = { ...steps[i], state: 'current' }; }
  return steps;
}

function JourneyMap({ steps }: { steps: Step[] }) {
  const dot = (s: StepState) => s === 'done' ? 'bg-emerald-600 text-white' : s === 'current' ? 'bg-violet-600 text-white ring-4 ring-violet-200' : s === 'bad' ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-500';
  return (
    <ol aria-label="Enquiry progress" className="space-y-0">
      {steps.map((s, i) => (
        <li key={s.key} className="relative flex gap-3 pb-4 last:pb-0">
          {i < steps.length - 1 && <span aria-hidden className={`absolute left-[13px] top-7 h-[calc(100%-1.5rem)] w-0.5 ${s.state === 'done' ? 'bg-emerald-300' : 'bg-slate-200'}`} />}
          <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${dot(s.state)}`}>{s.state === 'done' ? <Check className="h-3.5 w-3.5" /> : s.state === 'bad' ? <X className="h-3.5 w-3.5" /> : i + 1}</span>
          <div className="min-w-0 pt-0.5">
            <p className={`text-sm font-bold ${s.state === 'todo' ? 'text-slate-500' : 'text-slate-900'}`}>{s.title}</p>
            {(s.at || s.detail) && <p className="text-xs text-slate-600">{s.at ? fmtDateTime(s.at) : ''}{s.at && s.detail ? ' · ' : ''}{s.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * The enquiry page. Tenant, owner and assigned manager open the SAME record: journey map, reply, chat (with attachments
 * and "request a call"), visit, and the bed allocation request and offer.
 */
export default function EnquiryDetail({ enquiryId, mode, backHref }: { enquiryId: string; mode: Mode; backHref: string }) {
  const { enquiries, bedOffers, documents, residents, currentAccount, addToast, markEnquiryViewed, updateEnquiryStatus, cancelEnquiry, sendEnquiryMessage, updateVisitPreference, requestCall, requestBedAllocation, addDocumentRecord, archiveDocument, notifications, markNotificationRead } = useApp();
  const e = enquiries.find((x) => x.id === enquiryId);
  const staff = mode === 'staff';

  useEffect(() => { if (staff && e?.status === 'pending') markEnquiryViewed(e.id); }, [staff, e?.id, e?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Opening an enquiry clears its new-activity notifications (and so the sidebar count).
  useEffect(() => { for (const n of notifications) if (!n.read && n.refType === 'enquiry' && n.refId === enquiryId) markNotificationRead(n.id); }, [enquiryId, notifications.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const [msg, setMsg] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [preview, setPreview] = useState<DocumentRecord | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [panel, setPanel] = useState<StaffPanel>(null);
  const [reply, setReply] = useState('');
  const [reason, setReason] = useState('');
  const [vDate, setVDate] = useState(''); const [vTime, setVTime] = useState('11:00');
  const [editPref, setEditPref] = useState(false);
  const [pDate, setPDate] = useState(''); const [pTime, setPTime] = useState(''); const [pNote, setPNote] = useState(''); const [pMove, setPMove] = useState('');
  const [withdrawing, setWithdrawing] = useState(false); const [wReason, setWReason] = useState('');
  const [bedNote, setBedNote] = useState(''); const [bedOpen, setBedOpen] = useState(false);
  const docById = useMemo(() => new Map(documents.map((d) => [d.id, d])), [documents]);

  if (!e) return (
    <div className={`${card} text-slate-900`}><h1 className="text-xl font-black">Enquiry not available</h1>
      <p className="mt-2 text-sm text-slate-600">It does not exist, or it belongs to someone else.</p><Link href={backHref} className="mt-4 inline-block text-sm font-bold text-violet-700 underline">Back to enquiries</Link></div>
  );

  const open = isOpenEnquiry(e);
  const base = currentAccount?.role === 'manager' ? '/manager' : '/owner';
  const offers = bedOffers.filter((o) => o.tenantId === e.tenantId && o.propertyId === e.propertyId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const offer = offers.find((o) => o.status === 'pending') ?? offers[0];
  // A tenant who already stays at this property: finished business. Staff see them greyed out, with no call or chat.
  const staying = staff && tenantStaysHere({ residents }, e);
  const timeline = enquiryTimeline(e);
  const hasSlot = ['visit-scheduled', 'rescheduled'].includes(e.status);
  const offerHref = `${base}/bed-offers?enquiry=${e.id}`;
  const chatOpen = open && !staying;

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = [...files]; let problem = '';
    for (const f of Array.from(list)) {
      const er = validateFile(f);
      if (er) { problem = `${f.name}: ${er}`; continue; }
      if (next.length >= 5) { problem = 'You can attach up to 5 files per message.'; break; }
      next.push(f);
    }
    setFiles(next); setErr(problem);
    if (fileInput.current) fileInput.current.value = '';
  };
  const send = async () => {
    const text = msg.trim();
    if (busy) return;
    if (!text && files.length === 0) { setErr('Write a message or attach a file.'); return; }
    setBusy(true); setErr('');
    const refs: string[] = []; const ids: string[] = [];
    try {
      for (const f of files) {
        const ref = newFileRef(); await putFile(ref, f); refs.push(ref);
        const res = addDocumentRecord({ category: 'attachment', title: f.name, fileName: f.name, mimeType: detectMime(f), sizeBytes: f.size, enquiryId: e.id, fileRef: ref });
        if (!res.ok) throw new Error(res.error);
        ids.push(res.value);
      }
      const sent = sendEnquiryMessage(e.id, text, ids);
      if (!sent.ok) throw new Error(sent.error);
      setMsg(''); setFiles([]);
    } catch (ex) {
      for (const id of ids) archiveDocument(id);
      for (const r of refs) await deleteFile(r).catch(() => undefined);
      setErr(ex instanceof Error ? ex.message : 'Could not send the message.');
    } finally { setBusy(false); }
  };
  const decide = (status: EnquiryStatus, visit?: string, note?: string) => { const r = updateEnquiryStatus(e.id, status, visit, note); if (r.ok) { setPanel(null); setReply(''); setReason(''); } };
  const startPref = () => { setPDate(e.preferredVisit?.date ?? ''); setPTime(e.preferredVisit?.time ?? ''); setPNote(e.preferredVisit?.note ?? ''); setPMove(e.preferredMoveInDate); setEditPref(true); };
  const savePref = () => {
    const r = updateVisitPreference(e.id, { ...(pDate ? { date: pDate, time: pTime, note: pNote } : {}), ...(pMove && pMove !== e.preferredMoveInDate ? { moveInDate: pMove } : {}) });
    if (r.ok) setEditPref(false);
  };
  const roleLabel = (r: string) => (r === 'tenant' ? (staff ? e.tenantName : 'You') : r === 'owner' ? 'Owner' : 'Manager');
  const fromMe = (role: string, id?: string) => (id ? id === currentAccount?.id : (role === 'tenant') === !staff);
  const canAskBed = !staff && open && !e.bedRequest && !offer?.status.startsWith('pend') && offer?.status !== 'accepted';

  return (
    <div className={`space-y-5 pb-16 text-slate-900 ${staying ? '' : ''}`}>
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700"><ArrowLeft className="h-4 w-4" />All enquiries</Link>

      <header className={`${card} flex flex-wrap items-start gap-4 ${staying ? 'bg-slate-50 opacity-80' : ''}`}>
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-violet-100">{e.propertyImage && <Image src={e.propertyImage} alt={e.propertyName} fill sizes="80px" className={`object-cover ${staying ? 'grayscale' : ''}`} />}</div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex flex-wrap items-center gap-2"><EnquiryStatusBadge status={e.status} tenant={!staff} /><span className="text-[11px] text-slate-600">Sent {fmtDateTime(e.createdAt)}</span></p>
          <h1 className="text-xl font-black">{staff ? `${e.tenantName} → ${e.propertyName}` : e.propertyName}</h1>
          <p className="text-xs text-slate-700">{e.propertyLocality} · {formatINR(e.monthlyRent)}/mo · Host: <b>{e.ownerName}</b></p>
          {staff && !staying && <p className="flex flex-wrap items-center gap-x-3 text-xs text-slate-700"><span className="inline-flex items-center gap-1"><GraduationCap className="h-3.5 w-3.5 text-sky-700" />{e.tenantCollege}</span><span>{e.tenantPhone}</span><span className="break-all">{e.tenantEmail}</span></p>}
        </div>
        {!staff && <Link href={`/tenant/rooms/${e.propertyId}`} className={btnGhost}>View property</Link>}
        {staff && !staying && open && <div className="flex flex-wrap gap-2"><CallButton label="Call tenant" phone={e.tenantPhone} name={e.tenantName} compact /></div>}
      </header>

      {staying && (
        <section className="rounded-2xl border border-slate-300 bg-slate-100 p-4 text-sm text-slate-700" role="status">
          <p className="font-extrabold text-slate-800">{e.tenantName} already stays at this property</p>
          <p className="mt-1">This enquiry is finished, so calling, chat and bed offers are switched off. {e.tenantName.split(' ')[0]} can send a new enquiry whenever they like.</p>
        </section>
      )}

      {e.status === 'rejected' && (
        <section className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900"><p className="flex items-center gap-2 font-extrabold"><XCircle className="h-4 w-4" />Declined</p>
          <p className="mt-1"><b>Reason:</b> {e.rejectionReason || 'No reason was recorded.'}</p></section>
      )}
      {e.status === 'withdrawn' && (
        <section className="rounded-2xl border border-slate-300 bg-slate-50 p-4 text-sm text-slate-800"><p className="font-extrabold">Revoked {e.withdrawnAt ? fmtDateTime(e.withdrawnAt) : ''}</p>{e.withdrawReason && <p className="mt-1">Reason given: {e.withdrawReason}</p>}</section>
      )}
      {e.ownerResponse && e.status !== 'rejected' && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><p className="font-extrabold">Reply from the host</p><p className="mt-1">{e.ownerResponse}</p></section>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className={card}><H>Where this enquiry stands</H><JourneyMap steps={journey(e, offer, staff)} /></section>

        <div className="space-y-5">
          {offer && (
            <section className={`rounded-2xl border p-4 text-sm ${offer.status === 'accepted' ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : offer.status === 'pending' ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-slate-300 bg-slate-50 text-slate-800'}`}>
              <p className="flex items-center gap-2 font-extrabold"><BedDouble className="h-4 w-4" />{offer.status === 'accepted' ? 'Bed allocated' : offer.status === 'pending' ? (staff ? 'Bed offer sent, waiting for the tenant' : 'A bed is held for you') : `Bed offer ${offer.status}`}</p>
              <p className="mt-1">Room {offer.roomNo}, Bed {offer.bedLabel} · {formatINR(offer.rent)}/month · deposit {formatINR(offer.deposit)} · move in {offer.checkInDate}</p>
              {offer.changeRequest && !offer.changeRequest.resolvedAt && <p className="mt-1 rounded-lg bg-white/70 p-2 text-xs"><b>Change requested:</b> {offer.changeRequest.note}</p>}
              <p className="mt-2">{staff ? <Link href={`${base}/bed-offers`} className="font-bold underline">Open bed allocation</Link> : offer.status === 'pending' ? <Link href="/tenant/bed-offers" className="font-bold underline">Review, confirm or ask for changes</Link> : offer.status === 'accepted' ? <Link href="/tenant/resident" className="font-bold underline">Open Staying with PG</Link> : null}</p>
            </section>
          )}

          {staff && open && !staying && (
            <section className={`${card} space-y-3`}>
              <H>Your response</H>
              {e.bedRequest && !offer?.status.startsWith('pend') && offer?.status !== 'accepted' && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900"><b>{e.tenantName.split(' ')[0]} asked for a bed.</b> {e.bedRequest.note}</p>}
              <div className="flex flex-wrap gap-2">
                {['pending', 'viewed'].includes(e.status) && <button className={btnPrimary} onClick={() => setPanel(panel === 'accept' ? null : 'accept')}><CheckCircle2 className="h-3.5 w-3.5" />Accept</button>}
                {['pending', 'viewed', 'accepted', 'visit-scheduled', 'rescheduled'].includes(e.status) && <button className={btnGhost} onClick={() => { setVDate(e.preferredVisit?.date ?? ''); setPanel(panel === 'visit' ? null : 'visit'); }}><Calendar className="h-3.5 w-3.5" />{hasSlot ? 'Reschedule visit' : 'Schedule visit'}</button>}
                {offer?.status !== 'pending' && <Link href={offerHref} className={btnPrimary}><BedDouble className="h-3.5 w-3.5" />{e.bedRequest ? 'Choose a bed and send offer' : 'Offer a bed'}</Link>}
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

          {!staff && open && (
            <section className={`${card} space-y-3`}>
              <H>What would you like to do?</H>
              <div className="flex flex-wrap gap-2">
                {canAskBed && <button className={btnPrimary} onClick={() => setBedOpen((v) => !v)}><BedDouble className="h-3.5 w-3.5" />Request bed allocation</button>}
                <button className={btnGhost} onClick={() => requestCall(e.id)}><Phone className="h-3.5 w-3.5" />Request a call</button>
                <button className={btnDanger} onClick={() => setWithdrawing(true)}><Undo2 className="h-3.5 w-3.5" />Revoke enquiry</button>
              </div>
              {e.bedRequest && !offer && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">You asked for a bed on {fmtDateTime(e.bedRequest.at)}. The owner or manager will choose one and send you an offer.</p>}
              {bedOpen && canAskBed && (
                <div className="space-y-2 text-xs"><label className="block font-bold">Note for the host (optional)<input className={inputCls} maxLength={300} value={bedNote} onChange={(x) => setBedNote(x.target.value)} placeholder="For example: I prefer a double room from the 1st." /></label>
                  <div className="flex gap-2"><button className={btnPrimary} onClick={() => { const r = requestBedAllocation(e.id, bedNote); if (r.ok) { setBedOpen(false); setBedNote(''); } }}>Send request</button><button className={btnGhost} onClick={() => setBedOpen(false)}>Cancel</button></div></div>
              )}
              {withdrawing && (
                <div className="space-y-2 rounded-xl border border-rose-200 p-3 text-xs"><label className="block font-bold">Reason (optional)<input className={inputCls} value={wReason} maxLength={300} onChange={(x) => setWReason(x.target.value)} placeholder="For example: I found a place" /></label>
                  <p className="text-slate-600">It stays in your Enquiry History and the host is told. You can send a new enquiry any time.</p>
                  <div className="flex gap-2"><button className={btnDanger} onClick={() => cancelEnquiry(e.id, wReason)}>Yes, revoke</button><button className={btnGhost} onClick={() => setWithdrawing(false)}>Keep it</button></div></div>
              )}
            </section>
          )}
        </div>
      </div>

      <section className={card}>
        <H>Chat</H>
        <ul className="space-y-2">
          <li className={`flex ${staff ? 'justify-start' : 'justify-end'}`}><div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${staff ? 'bg-violet-50' : 'bg-violet-600 text-white'}`}>
            <p className="text-[10px] font-bold opacity-80">{staff ? e.tenantName : 'You'} · original enquiry · {fmtDateTime(e.createdAt)}</p><p className="mt-0.5 whitespace-pre-wrap">{e.message}</p></div></li>
          {(e.thread ?? []).map((m) => { const mine = fromMe(m.role, m.senderId); const special = m.kind && m.kind !== 'text'; return (
            <li key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${special ? 'border-2 border-amber-300 bg-amber-50 text-amber-950' : mine ? 'bg-violet-600 text-white' : 'bg-violet-50 text-slate-900'}`}>
              <p className="text-[10px] font-bold opacity-80">{special ? (m.kind === 'call-request' ? 'Call requested · ' : m.kind === 'bed-request' ? 'Bed allocation requested · ' : 'Change request · ') : ''}{mine ? 'You' : roleLabel(m.role) + (m.role !== 'tenant' ? ` · ${m.senderName}` : '')} · {fmtDateTime(m.at)}</p>
              {m.body && <p className="mt-0.5 whitespace-pre-wrap">{m.body}</p>}
              {(m.attachmentIds ?? []).length > 0 && (
                <ul className="mt-1.5 space-y-1.5">{(m.attachmentIds ?? []).map((id) => { const d = docById.get(id); return !d
                  ? <li key={id} className="rounded-lg bg-slate-100 px-2 py-1.5 text-[11px] text-slate-600">Attachment is no longer available</li>
                  : (
                    <li key={id} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${mine && !special ? 'bg-white/15' : 'bg-white'} text-slate-900`}>
                      {d.mimeType.startsWith('image/') ? <ImageIcon className="h-4 w-4 shrink-0" /> : <FileText className="h-4 w-4 shrink-0" />}
                      <span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{d.fileName}</span><span className="block text-[10px] text-slate-600">{formatBytes(d.sizeBytes)}</span></span>
                      <button type="button" onClick={() => setPreview(d)} aria-label={`Preview ${d.fileName}`} className="rounded-md p-1.5 text-violet-700 hover:bg-violet-100"><Eye className="h-4 w-4" /></button>
                      <button type="button" onClick={async () => { const er = await downloadDocument(d); if (er) addToast('Could not download', er, 'error'); }} aria-label={`Download ${d.fileName}`} className="rounded-md p-1.5 text-violet-700 hover:bg-violet-100"><Download className="h-4 w-4" /></button>
                    </li>); })}</ul>
              )}
              {staff && m.kind === 'call-request' && !staying && <div className="mt-2"><CallButton label="Call tenant now" phone={e.tenantPhone} name={e.tenantName} compact /></div>}
            </div></li>
          ); })}
        </ul>
        {chatOpen ? (
          <form className="mt-3 space-y-2" onSubmit={(x) => { x.preventDefault(); void send(); }}>
            {files.length > 0 && <ul className="flex flex-wrap gap-1.5">{files.map((f, i) => <li key={`${f.name}-${i}`} className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2 py-1 text-[11px] font-semibold text-violet-900"><Paperclip className="h-3 w-3" />{f.name} · {formatBytes(f.size)}<button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><X className="h-3 w-3" /></button></li>)}</ul>}
            <div className="flex gap-2">
              <input aria-label="Message" className={inputCls} value={msg} maxLength={1000} onChange={(x) => setMsg(x.target.value)} placeholder={staff ? 'Reply to the tenant…' : 'Ask the host a question…'} />
              <input ref={fileInput} type="file" multiple hidden accept={`.pdf,.jpg,.jpeg,.png,${ALLOWED_TYPES.join(',')}`} onChange={(x) => addFiles(x.target.files)} data-testid="enquiry-attach" />
              <button type="button" className={btnGhost} onClick={() => fileInput.current?.click()} aria-label="Attach a file"><Paperclip className="h-3.5 w-3.5" /></button>
              <button className={btnPrimary} disabled={busy || (!msg.trim() && files.length === 0)}><Send className="h-3.5 w-3.5" />{busy ? 'Sending…' : 'Send'}</button>
            </div>
            {err && <p role="alert" className="text-xs font-bold text-rose-700">{err}</p>}
            <p className="text-[11px] text-slate-600">PDF, JPG or PNG up to 5 MB.</p>
          </form>
        ) : <p className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700"><MessageSquare className="h-4 w-4" />{staying ? 'Chat is off because this tenant already stays here.' : 'This enquiry is closed, so the conversation is read-only.'}</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={card}>
          <H>Visit details</H>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-violet-50 p-3"><dt className="text-[10px] font-bold uppercase text-slate-600">Confirmed visit</dt><dd className="mt-0.5 font-bold">{e.visitDate ? <span className="inline-flex items-center gap-1 text-indigo-800"><Calendar className="h-3.5 w-3.5" />{e.visitDate}</span> : <span className="font-normal text-slate-600">Not scheduled yet</span>}</dd></div>
            <div className="rounded-xl bg-violet-50 p-3"><dt className="text-[10px] font-bold uppercase text-slate-600">{staff ? 'Tenant prefers' : 'Your preferred visit'}</dt><dd className="mt-0.5 font-bold">{e.preferredVisit ? `${e.preferredVisit.date}${e.preferredVisit.time ? ` at ${e.preferredVisit.time}` : ''}` : <span className="font-normal text-slate-600">No preference given</span>}</dd>{e.preferredVisit?.note && <dd className="mt-1 text-xs text-slate-700">{e.preferredVisit.note}</dd>}</div>
            <div className="rounded-xl bg-violet-50 p-3 sm:col-span-2"><dt className="text-[10px] font-bold uppercase text-slate-600">Target move-in</dt><dd className="mt-0.5 font-bold">{e.preferredMoveInDate}</dd></div>
          </dl>
          {!staff && open && !editPref && <button className={`${btnGhost} mt-3`} onClick={startPref}><Clock className="h-3.5 w-3.5" />Change visit details</button>}
          {!staff && open && editPref && (
            <div className="mt-3 space-y-2 rounded-xl border border-violet-200 p-3 text-xs">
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
        <section className={card}>
          <H>Full history</H>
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
      </div>
      {preview && <DocPreviewModal doc={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
