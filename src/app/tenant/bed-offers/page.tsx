'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BedDouble, Clock, Users, CheckCircle2 } from 'lucide-react';
import type { BedOffer } from '@/types';
import { useApp } from '@/context/AppContext';
import { fmtDate } from '@/lib/workspace';
import { formatINR } from '@/lib/utils';
import { Field, Modal, btnGhost, btnPrimary, inputCls } from '@/components/workspace/ui';
import { OFFER_STATUS, timeLeft } from '@/components/offers/BedAllocation';

/** Beds that a property has held for this tenant. Nothing is allocated until they confirm here. */
export default function TenantBedOffers() {
  const { bedOffers, currentAccount, acceptBedOffer, declineBedOffer, requestOfferChange } = useApp();
  const [changing, setChanging] = useState<BedOffer | null>(null);
  const [changeNote, setChangeNote] = useState('');
  const [accepting, setAccepting] = useState<BedOffer | null>(null);
  const [declining, setDeclining] = useState<BedOffer | null>(null);
  const [form, setForm] = useState({ emergency: '', occupation: currentAccount?.matchProfile?.occupation ?? '', institution: currentAccount?.matchProfile?.collegeOrWorkplace ?? '' });
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const pending = bedOffers.filter((o) => o.status === 'pending');
  const history = bedOffers.filter((o) => o.status !== 'pending');

  return (
    <div className="space-y-5 pb-16">
      <div><h1 className="text-2xl font-black text-slate-900">Bed Offers</h1><p className="text-sm text-slate-600">When a PG holds a bed for you, it appears here. The bed becomes yours only when you confirm it.</p></div>

      {confirmed && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
          <span className="flex items-center gap-2 font-bold"><CheckCircle2 className="h-5 w-5" />Bed confirmed. It now shows under Staying at PG.</span>
          <Link href="/tenant/resident" className={btnPrimary}>Open My Stay</Link>
        </div>
      )}

      <section aria-label="Open offers" className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-600">Waiting for your confirmation ({pending.length})</h2>
        {pending.length === 0 && <div className="rounded-2xl border border-violet-200 bg-white p-6 text-sm text-slate-700">No beds are held for you right now. When an owner or manager offers you a bed, you will get a notification and it will show up here.</div>}
        {pending.map((o) => (
          <article key={o.id} className="rounded-2xl border-2 border-sky-300 bg-sky-50/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="text-[11px] font-extrabold uppercase tracking-wide text-sky-800">Bed held for you</p>
                <h3 className="flex items-center gap-2 text-lg font-black text-slate-900"><BedDouble className="h-5 w-5 text-sky-700" />Room {o.roomNo}, Bed {o.bedLabel} at {o.propertyName}</h3></div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-900"><Clock className="h-3 w-3" />{timeLeft(o.expiresAt)}</span>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              {([['Monthly rent', formatINR(o.rent)], ['Security deposit', formatINR(o.deposit)], ['Check-in', fmtDate(o.checkInDate)], ['Stay', `${o.durationMonths} months`]] as const).map(([k, v]) => <div key={k}><dt className="text-[11px] font-bold uppercase text-slate-600">{k}</dt><dd className="font-extrabold text-slate-900">{v}</dd></div>)}
            </dl>
            <div className="mt-3 rounded-xl bg-white p-3 text-xs text-slate-800">
              <p className="flex items-center gap-1.5 font-extrabold text-slate-900"><Users className="h-3.5 w-3.5" />{o.roommates.length ? 'Your roommates would be' : 'This room has no roommates yet'}</p>
              {o.roommates.length > 0 && <ul className="mt-1 space-y-0.5">{o.roommates.map((r, i) => <li key={i}>{r.firstName} · {r.occupation} · {r.food} · {r.sleep.replace('-', ' ')} · {r.cleanliness.replace(/-/g, ' ')}</li>)}</ul>}
              {o.fitScore !== undefined && <p className="mt-2 font-bold text-emerald-800">{o.offeredByName} rated this bed a {o.fitScore}% fit for you.</p>}
              {o.fitNotes.length > 0 && <p className="text-slate-700">{o.fitNotes.join(' · ')}</p>}
            </div>
            {o.note && <p className="mt-2 text-sm italic text-slate-800">“{o.note}” <span className="not-italic text-slate-600">· {o.offeredByName}</span></p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <button className={`${btnPrimary} px-5 py-2.5 text-sm`} onClick={() => setAccepting(o)}>Confirm this bed</button>
              <button className={btnGhost} onClick={() => { setChangeNote(''); setChanging(o); }}>Request changes</button>
              <button className={btnGhost} onClick={() => { setReason(''); setDeclining(o); }}>Decline</button>
            </div>
            {o.changeRequest && !o.changeRequest.resolvedAt && <p className="mt-3 rounded-xl bg-amber-100 p-3 text-xs text-amber-900"><b>You asked for changes:</b> {o.changeRequest.note}. The owner and manager have been told. Your bed stays held.</p>}
            {o.revisedAt && !(o.changeRequest && !o.changeRequest.resolvedAt) && <p className="mt-3 rounded-xl bg-emerald-100 p-3 text-xs text-emerald-900">The property updated this offer. Please check the terms above.</p>}
          </article>
        ))}
      </section>

      {history.length > 0 && (
        <section aria-label="Past offers" className="space-y-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-600">Past offers</h2>
          <ul className="space-y-2">{history.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-100 bg-white p-3 text-sm">
              <span><b>{o.propertyName}</b> · Room {o.roomNo}, Bed {o.bedLabel} · {formatINR(o.rent)}/month <span className="text-xs text-slate-500">({fmtDate(o.decidedAt ?? o.createdAt)})</span></span>
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase ${OFFER_STATUS[o.status].cls}`}>{o.status === 'accepted' ? 'You confirmed' : OFFER_STATUS[o.status].label}</span>
            </li>))}</ul>
        </section>
      )}

      {accepting && (
        <Modal title="Confirm your bed" onClose={() => setAccepting(null)}>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const r = acceptBedOffer(accepting.id, { emergencyContact: form.emergency, occupation: form.occupation, institution: form.institution }); if (r.ok) { setAccepting(null); setConfirmed(true); } }}>
            <p className="text-sm text-slate-800">You are confirming <b>Room {accepting.roomNo}, Bed {accepting.bedLabel}</b> at <b>{accepting.propertyName}</b> from {fmtDate(accepting.checkInDate)} at {formatINR(accepting.rent)}/month. The owner and manager will be told right away.</p>
            <Field label="Emergency contact number"><input className={inputCls} required inputMode="tel" value={form.emergency} onChange={(e) => setForm({ ...form, emergency: e.target.value })} placeholder="A parent or guardian" /></Field>
            <Field label="Occupation"><input className={inputCls} value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} placeholder="Student / Working professional" /></Field>
            <Field label="College or workplace"><input className={inputCls} value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} /></Field>
            <div className="flex justify-end gap-2"><button type="button" className={btnGhost} onClick={() => setAccepting(null)}>Not yet</button><button className={btnPrimary}>Yes, confirm this bed</button></div>
          </form>
        </Modal>
      )}
      {changing && (
        <Modal title="Request changes to this offer" onClose={() => setChanging(null)}>
          <div className="space-y-3">
            <p className="text-sm text-slate-800">Tell the owner what you would like changed (rent, move-in date, a different bed). They can update the offer, call you, or reply in chat. Your bed stays held meanwhile.</p>
            <Field label="What should change?"><textarea className={inputCls} rows={3} maxLength={400} value={changeNote} onChange={(e) => setChangeNote(e.target.value)} placeholder="e.g. Can I move in on the 10th? Is a single room possible?" /></Field>
            <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setChanging(null)}>Cancel</button><button className={btnPrimary} disabled={changeNote.trim().length < 5} onClick={() => { const r = requestOfferChange(changing.id, changeNote); if (r.ok) setChanging(null); }}>Send request</button></div>
          </div>
        </Modal>
      )}
      {declining && (
        <Modal title="Decline this bed" onClose={() => setDeclining(null)}>
          <div className="space-y-3">
            <p className="text-sm text-slate-800">The bed will be released and the property will be told.</p>
            <Field label="Reason (optional)"><input className={inputCls} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Found another place" /></Field>
            <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setDeclining(null)}>Keep it</button><button className={btnPrimary} onClick={() => { const r = declineBedOffer(declining.id, reason); if (r.ok) setDeclining(null); }}>Decline bed</button></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
