'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AlertTriangle, BedDouble, Bell, CalendarDays, CheckCircle2, Info, ShieldCheck, Users, Wallet } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import Avatar from '@/components/common/Avatar';
import CallButton from '@/components/common/CallButton';
import { activeStayOf, roommatesOf, stayNotices } from '@/lib/resident';
import { formatINR, formatDate } from '@/lib/utils';

const TONE = { info: 'bg-sky-50 text-sky-900 border-sky-200', warn: 'bg-amber-50 text-amber-900 border-amber-200', bad: 'bg-rose-50 text-rose-900 border-rose-200', good: 'bg-emerald-50 text-emerald-900 border-emerald-200' } as const;
const ICON = { info: Info, warn: AlertTriangle, bad: AlertTriangle, good: CheckCircle2 } as const;

/**
 * The resident's current stay, shown at the top of the home page. It renders only for a real, live stay
 * (see activeStayOf) and returns null otherwise, so a checked-out resident never sees a false active stay.
 */
export default function ActiveStayCard() {
  const { currentAccount, residents, stays, properties: listed, stayProperties, payments, documents, complaints, checkoutRequests, roommateChangeRequests, notifications, contacts } = useApp();
  const active = activeStayOf(currentAccount?.id, { residents, stays, properties: [...listed, ...stayProperties] });
  if (!active) return null;
  const { resident: me, stay, property: p } = active;
  const mates = roommatesOf(me, residents);
  const team = contacts.filter((c) => c.propertyId === me.propertyId && (c.role === 'owner' || c.role === 'manager'));
  const notices = stayNotices(me, { payments, documents, complaints, checkoutRequests, roommateChangeRequests, notifications }, new Date().toISOString().slice(0, 10));
  const rent = stay?.rent ?? me.rent;
  const deposit = stay?.deposit ?? me.deposit;
  const checkIn = stay?.checkIn ?? me.checkInDate;
  const until = stay?.expectedCheckout ?? me.expectedCheckout;

  return (
    <section aria-label="Your current stay" className="overflow-hidden rounded-3xl border border-violet-200 bg-white shadow-sm">
      <div className="grid md:grid-cols-[260px_1fr]">
        <div className="relative min-h-44 bg-violet-100">
          {p.images[0] && <Image src={p.images[0]} alt={p.name} fill sizes="(min-width: 768px) 260px, 100vw" className="object-cover" />}
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white shadow"><CheckCircle2 className="h-3 w-3" />{me.status === 'notice' ? 'On notice' : 'Active stay'}</span>
        </div>
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Your current stay</p>
              <h2 className="text-2xl font-black text-slate-900">{p.name}</h2><p className="text-sm text-slate-600">{p.address}, {p.locality}, {p.city}</p></div>
            <Link href="/tenant/resident" className="inline-flex items-center rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow">Open My PG</Link>
          </div>

          <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {[
              [BedDouble, 'Room and bed', `Room ${me.roomNo} · Bed ${me.bed}`],
              [Wallet, 'Monthly rent', formatINR(rent)],
              [ShieldCheck, 'Security deposit', deposit ? formatINR(deposit) : 'None recorded'],
              [CalendarDays, 'Stay dates', `${checkIn ? formatDate(checkIn) : '—'} to ${until ? formatDate(until) : 'open'}`],
            ].map(([Icon, k, v]) => { const I = Icon as typeof BedDouble; return (
              <div key={k as string} className="rounded-xl bg-violet-50 p-3"><dt className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-600"><I className="h-3.5 w-3.5 text-indigo-600" />{k as string}</dt><dd className="mt-0.5 text-sm font-extrabold text-slate-900">{v as string}</dd></div>
            ); })}
          </dl>

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-700"><Users className="h-3.5 w-3.5" />Roommates</h3>
              {mates.length === 0 ? <p className="text-sm text-slate-600">You have the room to yourself right now.</p> : (
                <ul className="space-y-1.5">{mates.map((m) => (
                  <li key={m.id} className="flex items-center gap-2.5 rounded-xl border border-violet-100 p-2 text-sm"><Avatar name={m.firstName} role="tenant" size="h-8 w-8 text-[11px]" />
                    <div className="min-w-0"><p className="truncate font-bold text-slate-900">{m.firstName}</p><p className="truncate text-[11px] text-slate-600">{[m.occupation, m.institution].filter(Boolean).join(' · ') || 'Resident'} · Bed {m.bed}</p></div></li>
                ))}</ul>
              )}
              <p className="mt-1.5 text-[10px] text-slate-500">For privacy only first names and study or work details are shown. Contact details stay private.</p>
            </div>
            <div>
              <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-700">Owner and manager</h3>
              {team.length === 0 ? <p className="text-sm text-slate-600">No contact is listed for this property yet.</p> : (
                <ul className="space-y-2">{team.map((c) => (
                  <li key={c.accountId} className="flex flex-wrap items-center gap-2.5"><Avatar name={c.name} role={c.role} avatarRef={c.avatarRef} size="h-9 w-9 text-xs" />
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-900">{c.name}</p><p className="text-[11px] capitalize text-slate-600">{c.role}</p></div>
                    <CallButton label={c.role === 'owner' ? 'Call Owner' : 'Call Manager'} phone={c.phone} name={c.name} compact /></li>
                ))}</ul>
              )}
              <Link href="/tenant/resident/messages" className="mt-2 inline-block text-xs font-bold text-indigo-600 underline">Message your property team</Link>
            </div>
          </div>

          <div>
            <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-700"><Bell className="h-3.5 w-3.5" />Notices</h3>
            {notices.length === 0 ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Nothing needs your attention right now.</p> : (
              <ul className="space-y-1.5">{notices.slice(0, 5).map((n) => { const I = ICON[n.tone]; return (
                <li key={n.id} className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs ${TONE[n.tone]}`}><I className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {n.href ? <Link href={n.href} className="underline-offset-2 hover:underline">{n.text}</Link> : <span>{n.text}</span>}</li>
              ); })}</ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
