'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, MessageSquare, ShieldCheck, Star } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import CallButton from '@/components/common/CallButton';
import ResidentDocumentsPanel from '@/components/docs/ResidentDocumentsPanel';
import StatusBadge from '@/components/ops/StatusBadge';
import { residentRentStatus } from '@/lib/rent';
import { formatINR } from '@/lib/utils';
import { fmtDate, roommatesOf } from '@/lib/workspace';
import type { PaymentRecord } from '@/types';
import { Avatar, Empty, PayBadge, StayBadge, btnGhost, btnPrimary, card } from './ui';
import { PaymentList, RecordPaymentModal } from './RentPaymentsPanel';

const Section = ({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) => <section id={id} className="space-y-2"><h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-700">{title}</h2>{children}</section>;
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="rounded-xl border border-violet-200 bg-white p-3"><dt className="text-[10px] font-bold uppercase text-slate-600">{k}</dt><dd className="mt-0.5 break-words text-sm font-semibold text-slate-900">{v}</dd></div>;

/** Full resident profile for the owner or an assigned manager. Everything comes from the store's filtered view,
 *  so a resident of another property simply is not found. */
export default function ResidentProfile({ residentId, basePath }: { residentId: string; basePath: '/owner' | '/manager' }) {
  const { allResidents, residents, stays, payments, complaints, reviews, enquiries, properties, checkoutRequests, roommateChangeRequests, startConversation, decideCheckout, decideRoommateChange, checkOutResident, currentAccount, contacts } = useApp();
  const router = useRouter();
  const [paying, setPaying] = useState<PaymentRecord | null>(null);
  const r = allResidents.find((x) => x.id === residentId);
  const back = `${basePath}/${basePath === '/owner' ? 'rooms' : 'residents'}`;
  if (!r) return (
    <div className="rounded-2xl border border-rose-300 bg-white p-8 text-slate-900"><h1 className="text-xl font-black">Resident not available</h1>
      <p className="mt-2 text-sm text-slate-600">This resident does not belong to a property you operate, or no longer exists.</p><Link className="mt-4 inline-block text-violet-700 underline" href={back}>Go back</Link></div>
  );

  const property = properties.find((p) => p.id === r.propertyId);
  const live = (r.status ?? 'active') !== 'checked-out';
  const mates = roommatesOf(r, residents);
  const myStays = stays.filter((s) => s.residentId === r.id || (r.tenantId && s.tenantId === r.tenantId && s.propertyId === r.propertyId)).sort((a, b) => b.checkIn.localeCompare(a.checkIn));
  const pay = payments.filter((p) => p.residentId === r.id);
  const myComplaints = complaints.filter((c) => c.propertyId === r.propertyId && (c.residentId === r.id || (!!r.tenantId && c.tenantId === r.tenantId)));
  // The store already hides anonymous authors; this also keeps them off the profile if one ever slipped through.
  const myReviews = reviews.filter((v) => v.propertyId === r.propertyId && !!r.tenantId && v.tenantId === r.tenantId && !v.anonymous);
  const myEnq = enquiries.filter((e) => e.propertyId === r.propertyId && !!r.tenantId && e.tenantId === r.tenantId);
  const coReq = checkoutRequests.filter((q) => q.residentId === r.id);
  const rcReq = roommateChangeRequests.filter((q) => q.residentId === r.id);
  const status = residentRentStatus(payments, r);

  const message = () => {
    if (!r.tenantId) return;
    const res = startConversation({ propertyId: r.propertyId, otherAccountId: r.tenantId });
    if (res.ok) router.push(`${basePath}/messages?c=${encodeURIComponent(res.value)}`);
  };

  return (
    <div className="space-y-6 pb-16 text-slate-900">
      <Link href={back} className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700"><ArrowLeft className="h-4 w-4" />{basePath === '/owner' ? 'My Properties' : 'Residents'}</Link>

      <header className={`${card} flex flex-wrap items-center gap-4`}>
        <Avatar name={r.name} avatarRef={contacts.find((c) => c.accountId === r.tenantId)?.avatarRef} size="h-16 w-16 text-xl" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-black">{r.name}</h1>
          <p className="text-sm text-slate-700">{property?.name} · Room {r.roomNo} / Bed {r.bed}</p>
          <p className="mt-1.5 flex flex-wrap gap-1.5"><StayBadge s={r.status} /><PayBadge s={status} /></p>
        </div>
        <div className="flex w-full flex-wrap items-start gap-2 sm:w-auto">
          <button className={btnPrimary} onClick={message} disabled={!r.tenantId || !live} title={!r.tenantId ? 'This resident has no account yet' : undefined}><MessageSquare className="h-4 w-4" />Message resident</button>
          <CallButton label="Call Resident" phone={r.phone} name={r.name} />
        </div>
        <p className="w-full text-[11px] text-slate-600">Demo avatar: initials only, no photo is stored.</p>
      </header>

      <Section title="Details">
        <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <Row k="Email" v={r.email || '—'} /><Row k="Phone" v={r.phone || '—'} /><Row k="Occupation" v={`${r.occupation || '—'}${r.institution ? ' · ' + r.institution : ''}`} />
          <Row k="Emergency contact" v={r.emergencyContact || '—'} /><Row k="Property" v={property?.name ?? '—'} /><Row k="Room / bed" v={`${r.roomNo} / ${r.bed}`} />
          <Row k="Check-in" v={fmtDate(r.checkInDate)} /><Row k="Expected checkout" v={fmtDate(r.expectedCheckout)} /><Row k="Status" v={<StayBadge s={r.status} />} />
          <Row k="Monthly rent" v={formatINR(r.rent)} /><Row k="Security deposit" v={r.deposit ? formatINR(r.deposit) : '—'} /><Row k="Rent this month" v={<PayBadge s={status} />} />
        </dl>
        {r.notes && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900"><b>Staff note (private):</b> {r.notes}</p>}
      </Section>

      <Section title="Roommates">
        {mates.length === 0 ? <Empty>{live ? 'No roommates right now.' : 'This stay has ended.'}</Empty> : (
          <ul className="grid gap-2 sm:grid-cols-2">{mates.map((m) => <li key={m.id}><Link href={`${basePath}/residents/${m.id}`} className="flex items-center gap-3 rounded-xl border border-violet-200 bg-white p-3 text-sm font-bold text-violet-800"><Avatar name={m.name} size="h-8 w-8 text-[11px]" />{m.name}<span className="ml-auto text-xs font-normal text-slate-600">Bed {m.bed}</span></Link></li>)}</ul>
        )}
      </Section>

      <Section title="Stay history">
        {myStays.length === 0 ? <Empty>No stay records.</Empty> : (
          <ul className="space-y-2">{myStays.map((s) => (
            <li key={s.id} className="rounded-xl border border-violet-200 bg-white p-3 text-xs text-slate-800">
              <p className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm text-slate-900">Room {s.roomNo} / Bed {s.bed}</b><StayBadge s={s.status} /></p>
              <p className="mt-1">{fmtDate(s.checkIn)} to {s.actualCheckout ? fmtDate(s.actualCheckout) : s.expectedCheckout ? `${fmtDate(s.expectedCheckout)} (expected)` : 'open'} · {formatINR(s.rent)} / month · deposit {formatINR(s.deposit)}</p>
              {s.previousBeds?.length ? <p className="mt-1 text-slate-600">Earlier beds: {s.previousBeds.map((p) => `Room ${p.roomNo} / ${p.bed} until ${fmtDate(p.until)}`).join('; ')}</p> : null}
            </li>))}</ul>
        )}
      </Section>

      <Section title="Rent and payment history"><PaymentList payments={pay} onPay={setPaying} canRecord={live} nameOf={() => r.name} /></Section>
      {paying && <RecordPaymentModal payment={paying} name={r.name} onClose={() => setPaying(null)} />}

      <Section title="Documents" id="documents">
        <p className="flex items-start gap-2 rounded-xl bg-violet-50 p-3 text-xs text-slate-700"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />ID numbers are masked. Only the owner and the assigned manager can see these files.</p>
        <ResidentDocumentsPanel resident={r} staff />
      </Section>

      <Section title="Complaints">
        {myComplaints.length === 0 ? <Empty>No complaints from this resident.</Empty> : (
          <ul className="space-y-2">{myComplaints.map((c) => <li key={c.id} className="rounded-xl border border-violet-200 bg-white p-3 text-xs text-slate-800"><p className="flex items-center justify-between gap-2"><b className="text-sm text-slate-900">{c.title}</b><StatusBadge value={c.status} /></p><p className="mt-1">{c.category} · raised {fmtDate(c.createdAt)} · {c.priority} priority</p></li>)}</ul>
        )}
      </Section>

      <Section title="Reviews">
        {myReviews.length === 0 ? <Empty>No named reviews from this resident. {' '}</Empty> : (
          <ul className="space-y-2">{myReviews.map((v) => <li key={v.id} className="rounded-xl border border-violet-200 bg-white p-3 text-xs text-slate-800"><p className="flex items-center gap-1 text-sm font-bold text-slate-900"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{v.rating}/5 <span className="ml-2 text-xs font-normal text-slate-600">{fmtDate(v.createdAt)}</span></p><p className="mt-1">{v.text}</p></li>)}</ul>
        )}
      </Section>

      <Section title="Enquiry details">
        {myEnq.length === 0 ? <Empty>No enquiry is linked to this resident. They may have been registered directly.</Empty> : (
          <ul className="space-y-2">{myEnq.map((e) => <li key={e.id} className="rounded-xl border border-violet-200 bg-white p-3 text-xs text-slate-800"><p className="flex items-center justify-between gap-2"><b className="text-sm text-slate-900">Enquired {fmtDate(e.createdAt)}</b><StatusBadge value={e.status} /></p><p className="mt-1">Preferred move-in {fmtDate(e.preferredMoveInDate)}{e.visitDate ? ` · visit ${fmtDate(e.visitDate)}` : ''}</p><p className="mt-1 text-slate-700">“{e.message}”</p></li>)}</ul>
        )}
      </Section>

      <Section title="Requests">
        {coReq.length + rcReq.length === 0 ? <Empty>No checkout or roommate-change requests.</Empty> : (
          <ul className="space-y-2">
            {coReq.map((q) => <li key={q.id} className="rounded-xl border border-violet-200 bg-white p-3 text-xs text-slate-800"><p className="flex items-center justify-between gap-2"><b className="text-sm text-slate-900">Checkout on {fmtDate(q.proposedDate)}</b><StatusBadge value={q.status} /></p><p className="mt-1">{q.reason}</p>
              {q.status === 'pending' && <p className="mt-2 flex gap-2"><button className={btnPrimary} onClick={() => decideCheckout(q.id, 'approved')}>Approve</button><button className={btnGhost} onClick={() => decideCheckout(q.id, 'rejected')}>Reject</button></p>}</li>)}
            {rcReq.map((q) => <li key={q.id} className="rounded-xl border border-violet-200 bg-white p-3 text-xs text-slate-800"><p className="flex items-center justify-between gap-2"><b className="text-sm text-slate-900">Roommate change</b><StatusBadge value={q.status} /></p><p className="mt-1">{q.reason}</p>
              {q.status === 'pending' && <p className="mt-2 flex gap-2"><button className={btnPrimary} onClick={() => decideRoommateChange(q.id, 'approved')}>Approve</button><button className={btnGhost} onClick={() => decideRoommateChange(q.id, 'rejected')}>Reject</button></p>}</li>)}
          </ul>
        )}
      </Section>

      {live && currentAccount && (
        <Section title="Stay actions">
          <button className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50" onClick={() => { if (window.confirm(`Check out ${r.name}? The bed becomes vacant and the stay is kept as history.`)) checkOutResident(r.id); }}>Check out resident</button>
        </Section>
      )}
    </div>
  );
}
