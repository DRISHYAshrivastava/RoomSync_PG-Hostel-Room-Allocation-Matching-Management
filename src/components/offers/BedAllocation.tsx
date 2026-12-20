'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BedDouble, CheckCircle2, Clock, MessageSquare, Pencil, Search, ShieldAlert, Users } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import CallButton from '@/components/common/CallButton';
import type { BedOffer, MatchProfile, Property } from '@/types';
import { useApp } from '@/context/AppContext';
import { bedChoices, candidateFromAccount, fitLabel, type BedChoice } from '@/lib/bedFit';
import { OFFER_HOURS } from '@/lib/ops/offers';
import { fmtDate } from '@/lib/workspace';
import { formatINR } from '@/lib/utils';
import { Field, btnGhost, btnPrimary, card, inputCls } from '@/components/workspace/ui';

interface TenantPick { id: string; name: string; email: string; phone: string; matchProfile?: MatchProfile }

export const OFFER_STATUS: Record<BedOffer['status'], { label: string; cls: string }> = {
  pending: { label: 'Waiting for tenant', cls: 'bg-amber-100 text-amber-900' },
  accepted: { label: 'Confirmed · allocated', cls: 'bg-emerald-100 text-emerald-900' },
  declined: { label: 'Declined', cls: 'bg-rose-100 text-rose-800' },
  expired: { label: 'Expired', cls: 'bg-slate-200 text-slate-700' },
  cancelled: { label: 'Withdrawn', cls: 'bg-slate-200 text-slate-700' },
};
export const timeLeft = (iso: string) => {
  const ms = Date.parse(iso) - Date.now();
  if (ms <= 0) return 'expired';
  const h = Math.floor(ms / 3600000);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h left` : `${Math.max(1, h)}h left`;
};
const today = () => new Date().toISOString().slice(0, 10);

function Step({ n, title, done, children, locked }: { n: number; title: string; done?: boolean; locked?: boolean; children: React.ReactNode }) {
  return (
    <section className={`${card} ${locked ? 'opacity-60' : ''}`} aria-label={`Step ${n}: ${title}`}>
      <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${done ? 'bg-emerald-600 text-white' : 'bg-violet-600 text-white'}`}>{done ? '✓' : n}</span>{title}
      </h2>
      {children}
    </section>
  );
}

/** One offer in the list. Staff can revise the terms (the usual answer to a change request), call the tenant, or open the enquiry chat. */
function OfferRow({ o, basePath }: { o: BedOffer; basePath: '/owner' | '/manager' }) {
  const { cancelBedOffer, reviseBedOffer, lookupTenant } = useApp();
  const [editing, setEditing] = useState(false);
  const [t, setT] = useState({ rent: String(o.rent), deposit: String(o.deposit), checkIn: o.checkInDate < today() ? today() : o.checkInDate, months: String(o.durationMonths), note: o.note ?? '' });
  const phone = lookupTenant(o.tenantId)?.phone;
  const asked = o.changeRequest && !o.changeRequest.resolvedAt;
  const chat = o.enquiryId ? (basePath === '/owner' ? `/owner/requests/${o.enquiryId}` : `/manager/enquiries/${o.enquiryId}`) : null;
  const save = () => {
    const r = reviseBedOffer(o.id, { rent: Number(t.rent), deposit: Number(t.deposit), checkInDate: t.checkIn, durationMonths: Number(t.months), note: t.note });
    if (r.ok) setEditing(false);
  };
  return (
    <li className={`space-y-2 rounded-xl border p-3 ${asked ? 'border-amber-300 bg-amber-50/60' : 'border-violet-100'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm"><p className="font-extrabold text-slate-900">{o.tenantName} · Room {o.roomNo}, Bed {o.bedLabel} <span className="font-semibold text-slate-600">at {o.propertyName}</span></p>
          <p className="text-xs text-slate-600">{formatINR(o.rent)}/month · check-in {fmtDate(o.checkInDate)} · sent {fmtDate(o.createdAt)}{o.status === 'pending' ? <> · <Clock className="inline h-3 w-3" /> {timeLeft(o.expiresAt)}</> : ''}{o.declineReason ? ` · Reason: ${o.declineReason}` : ''}</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase ${OFFER_STATUS[o.status].cls}`}>{OFFER_STATUS[o.status].label}</span>
          {o.status === 'pending' && <><CallButton label="Call tenant" phone={phone} name={o.tenantName} compact />
            {chat && <Link className={btnGhost} href={chat}><MessageSquare className="h-3.5 w-3.5" />Chat</Link>}
            <button className={btnGhost} onClick={() => setEditing((v) => !v)}><Pencil className="h-3.5 w-3.5" />Revise offer</button>
            <button className={btnGhost} onClick={() => cancelBedOffer(o.id)}>Withdraw</button></>}
          {o.status === 'accepted' && o.residentId && <Link className={btnGhost} href={`${basePath}/residents/${o.residentId}`}>View resident</Link>}
        </div>
      </div>
      {asked && <p className="rounded-lg bg-white p-2.5 text-xs text-amber-900"><b>Tenant asked for changes:</b> {o.changeRequest!.note}</p>}
      {editing && (
        <div className="space-y-2 rounded-lg border border-violet-200 bg-white p-3">
          <div className="grid gap-2 sm:grid-cols-4">
            <Field label="Monthly rent (₹)"><input className={inputCls} inputMode="numeric" value={t.rent} onChange={(e) => setT({ ...t, rent: e.target.value.replace(/\D/g, '') })} /></Field>
            <Field label="Deposit (₹)"><input className={inputCls} inputMode="numeric" value={t.deposit} onChange={(e) => setT({ ...t, deposit: e.target.value.replace(/\D/g, '') })} /></Field>
            <Field label="Check-in"><input className={inputCls} type="date" min={today()} value={t.checkIn} onChange={(e) => setT({ ...t, checkIn: e.target.value })} /></Field>
            <Field label="Months"><input className={inputCls} inputMode="numeric" value={t.months} onChange={(e) => setT({ ...t, months: e.target.value.replace(/\D/g, '') })} /></Field>
          </div>
          <Field label="Message to the tenant"><input className={inputCls} maxLength={300} value={t.note} onChange={(e) => setT({ ...t, note: e.target.value })} /></Field>
          <div className="flex gap-2"><button className={btnPrimary} onClick={save}>Send updated offer</button><button className={btnGhost} onClick={() => setEditing(false)}>Cancel</button></div>
        </div>
      )}
    </li>
  );
}

/**
 * Offer a bed to a tenant in three clear steps: find the tenant, see every vacant bed ranked by how well the tenant fits,
 * then confirm the exact bed. The tenant gets the offer and the bed is only allocated when they confirm.
 */
export default function BedAllocation({ basePath, properties }: { basePath: '/owner' | '/manager'; properties: Property[] }) {
  const { rooms, residents, bedOffers, enquiries, createBedOffer, lookupTenant } = useApp();
  const enquiryParam = useSearchParams().get('enquiry');
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? '');
  const property = properties.find((p) => p.id === propertyId);
  const [query, setQuery] = useState('');
  const [tenant, setTenant] = useState<TenantPick | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [pick, setPick] = useState<{ roomId: string; bed: string } | null>(null);
  const [terms, setTerms] = useState({ rent: '', deposit: '', checkIn: today(), months: '6', note: '' });
  const [sure, setSure] = useState(false);
  const [filter, setFilter] = useState<'open' | 'done'>('open');

  const find = (q: string) => { const t = lookupTenant(q); setTenant(t); setNotFound(!t); setPick(null); setSure(false); return t; };
  // Tenants who enquired here. Anyone who already stays at THIS property is greyed out and cannot be picked; nothing about
  // any other property is ever shown. Tenants who asked for a bed are marked so they are easy to find.
  const shortlist = useMemo(() => {
    const seen = new Set<string>(); const out: { id: string; name: string; email: string; stays: boolean; asked: boolean }[] = [];
    for (const e of enquiries) if (e.propertyId === propertyId && e.tenantId && !seen.has(e.tenantId) && !['rejected', 'withdrawn'].includes(e.status)) {
      seen.add(e.tenantId);
      out.push({ id: e.tenantId, name: e.tenantName, email: e.tenantEmail, stays: residents.some((r) => r.tenantId === e.tenantId && r.propertyId === propertyId), asked: !!e.bedRequest });
    }
    return out.sort((a, b) => Number(a.stays) - Number(b.stays) || Number(b.asked) - Number(a.asked));
  }, [enquiries, residents, propertyId]);

  // Coming from an enquiry ("Offer a bed" / a bed request notification): open the right property and tenant once.
  const fromEnq = enquiries.find((e) => e.id === enquiryParam);
  /* eslint-disable react-hooks/set-state-in-effect -- one-time prefill from the link */
  useEffect(() => {
    if (!fromEnq || tenant || !properties.some((p) => p.id === fromEnq.propertyId)) return;
    if (propertyId !== fromEnq.propertyId) { setPropertyId(fromEnq.propertyId); return; }
    const t = lookupTenant(fromEnq.tenantId);
    if (t && !residents.some((r) => r.tenantId === t.id && r.propertyId === fromEnq.propertyId)) { setTenant(t); setQuery(t.email); }
  }, [fromEnq?.id, propertyId]); // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */

  const candidate = tenant ? candidateFromAccount({ id: tenant.id, name: tenant.name, matchProfile: tenant.matchProfile }) : null;
  const choices: BedChoice[] = useMemo(() => (property && tenant ? bedChoices(property, rooms, residents, candidate) : []), [property, tenant, rooms, residents, candidate]);
  const free = choices.filter((c) => c.state === 'free');
  const heldBy = (c: BedChoice) => bedOffers.find((o) => o.status === 'pending' && o.roomId === c.room.id && o.bedLabel === c.bed.label);
  const chosen = pick ? choices.find((c) => c.room.id === pick.roomId && c.bed.label === pick.bed) : undefined;
  const alreadyHere = !!tenant && !!property && residents.some((r) => r.tenantId === tenant.id && r.propertyId === property.id);
  const best = free.find((c) => c.score?.eligible);

  const send = () => {
    if (!chosen || !tenant) return;
    const r = createBedOffer({
      roomId: chosen.room.id, bedLabel: chosen.bed.label, tenantId: tenant.id,
      rent: terms.rent ? Number(terms.rent) : undefined, deposit: terms.deposit ? Number(terms.deposit) : undefined,
      checkInDate: terms.checkIn, durationMonths: Number(terms.months), note: terms.note,
    });
    if (r.ok) { setPick(null); setSure(false); setTenant(null); setQuery(''); setFilter('open'); }
  };

  const offers = bedOffers.filter((o) => properties.some((p) => p.id === o.propertyId)).filter((o) => (filter === 'open' ? o.status === 'pending' : o.status !== 'pending'));
  const pendingCount = bedOffers.filter((o) => o.status === 'pending' && properties.some((p) => p.id === o.propertyId)).length;

  if (!property) return <div className={card}>No property to allocate beds in yet.</div>;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-slate-900">Bed Allocation</h1>
        <p className="text-sm text-slate-600">Offer a bed to a tenant. The bed is held for them, and it is allocated only when the tenant confirms.</p>
      </div>

      {properties.length > 1 && (
        <label className="block text-xs font-bold text-slate-700">Property
          <select className={`${inputCls} mt-1 max-w-sm`} value={propertyId} onChange={(e) => { setPropertyId(e.target.value); setPick(null); setSure(false); }}>{properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        </label>
      )}

      <Step n={1} title="Choose the tenant" done={!!tenant}>
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); find(query); }}>
          <input className={inputCls} type="email" value={query} onChange={(e) => { setQuery(e.target.value); setNotFound(false); }} placeholder="Tenant's RoomSync email" aria-label="Tenant email" />
          <button className={btnPrimary} type="submit"><Search className="h-4 w-4" />Find tenant</button>
        </form>
        {notFound && <p role="alert" className="mt-2 text-xs font-bold text-rose-700">No active tenant account with that email. Ask them to create a tenant account on RoomSync first.</p>}
        {shortlist.length > 0 && (
          <div className="mt-3"><p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-600">Enquired at this property</p>
            <div className="flex flex-wrap gap-2">{shortlist.map((s) => s.stays
              ? <span key={s.id} title="Already staying here" aria-disabled="true" className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-400">{s.name}<span className="text-[10px] font-semibold">Already staying here</span></span>
              : <button key={s.id} className={btnGhost} onClick={() => { setQuery(s.email); find(s.id); }}>{s.name}{s.asked && <span className="ml-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-900">asked for a bed</span>}</button>)}</div></div>
        )}
        {tenant && (
          <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50/60 p-3 text-sm">
            <p className="font-extrabold text-slate-900">{tenant.name} <span className="font-normal text-slate-600">· {tenant.email}</span></p>
            {tenant.matchProfile
              ? <p className="mt-1 text-xs text-slate-700">Budget up to {formatINR(tenant.matchProfile.budgetMonthly)} · {tenant.matchProfile.foodPreference} · {tenant.matchProfile.sleepSchedule.replace('-', ' ')} · {tenant.matchProfile.cleanliness.replace(/-/g, ' ')} · prefers {tenant.matchProfile.sharingPreference} sharing</p>
              : <p className="mt-1 text-xs text-amber-800">This tenant has not completed the match quiz, so beds cannot be ranked by fit. You can still offer a bed.</p>}
            {alreadyHere && <p role="alert" className="mt-2 text-xs font-bold text-rose-700">{tenant.name} already stays at {property.name}. Pick a different property: one person can stay at several properties, but in one bed per property.</p>}
          </div>
        )}
      </Step>

      <Step n={2} title="Pick a bed: vacant beds ranked by fit" done={!!chosen} locked={!tenant || alreadyHere}>
        {!tenant || alreadyHere ? <p className="text-xs text-slate-600">Choose a tenant first.</p> : choices.length === 0 ? <p className="text-sm text-slate-700">There are no vacant beds in {property.name} right now.</p> : (
          <>
            <p className="mb-3 text-xs text-slate-700">{free.length} vacant bed{free.length === 1 ? '' : 's'}{choices.length > free.length ? ` · ${choices.length - free.length} on hold for other offers` : ''}.{best && candidate ? ` Best fit for ${tenant.name}: Room ${best.room.roomNo}, Bed ${best.bed.label}.` : ''}</p>
            <div className="grid gap-3 lg:grid-cols-2">
              {choices.map((c) => {
                const held = heldBy(c);
                const sel = pick?.roomId === c.room.id && pick.bed === c.bed.label;
                const sc = c.score;
                return (
                  <button key={`${c.room.id}-${c.bed.label}`} type="button" disabled={c.state === 'held'} onClick={() => { setPick({ roomId: c.room.id, bed: c.bed.label }); setSure(false); }}
                    className={`rounded-2xl border-2 p-3 text-left transition ${c.state === 'held' ? 'cursor-not-allowed border-sky-200 bg-sky-50 opacity-80' : sel ? 'border-violet-600 bg-violet-50 shadow' : 'border-violet-100 bg-white hover:border-violet-300'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><BedDouble className="h-4 w-4 text-violet-600" />Room {c.room.roomNo} · Bed {c.bed.label}<span className="text-[11px] font-semibold text-slate-500">({c.room.beds.filter((b) => !b.archived).length}-bed room)</span></p>
                      {c.state === 'held' ? <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-extrabold text-sky-900">On hold{held ? ` for ${held.tenantName}` : ''}</span>
                        : sc ? <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${!sc.eligible ? 'bg-rose-100 text-rose-800' : sc.total >= 65 ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>{sc.eligible ? `${sc.total}% · ${fitLabel(sc.total)}` : 'Not recommended'}</span>
                        : <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-700">Fit unknown</span>}
                    </div>
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-700"><Users className="h-3.5 w-3.5" />{c.roommates.length ? `Shares with ${c.roommates.map((r) => r.name.split(' ')[0]).join(', ')}` : 'Empty room: no roommates yet'}</p>
                    {c.state === 'free' && sc && (
                      <ul className="mt-1.5 space-y-0.5 text-[11px]">
                        {sc.blockers.map((b) => <li key={b} className="flex gap-1 font-bold text-rose-700"><ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" />{b}</li>)}
                        {sc.pros.slice(0, 2).map((p) => <li key={p} className="text-emerald-800">+ {p}</li>)}
                        {sc.concerns.slice(0, 2).map((p) => <li key={p} className="text-amber-800">! {p}</li>)}
                      </ul>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </Step>

      <Step n={3} title="Confirm the bed and send the offer" locked={!chosen}>
        {!chosen || !tenant ? <p className="text-xs text-slate-600">Pick a bed above to review and confirm it.</p> : (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-violet-300 bg-violet-50/60 p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-violet-700">You are about to hold</p>
              <p className="mt-0.5 text-lg font-black text-slate-900">Room {chosen.room.roomNo}, Bed {chosen.bed.label} at {property.name}</p>
              <p className="text-sm text-slate-800">for <b>{tenant.name}</b>{chosen.score ? <> · {chosen.score.total}% fit ({fitLabel(chosen.score.total)})</> : null}</p>
              <p className="mt-1 text-xs text-slate-700">{chosen.roommates.length ? `Roommates: ${chosen.roommates.map((r) => `${r.name.split(' ')[0]} (${r.foodPreference}, ${r.sleepSchedule.replace('-', ' ')})`).join('; ')}.` : 'This room has no roommates yet.'}</p>
              {chosen.score && !chosen.score.eligible && <p role="alert" className="mt-2 text-xs font-bold text-rose-700">Heads up: {chosen.score.blockers.join('; ')}.</p>}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Monthly rent (₹)" hint={`Default ${formatINR(property.monthlyRent)}`}><input className={inputCls} inputMode="numeric" value={terms.rent} onChange={(e) => setTerms({ ...terms, rent: e.target.value.replace(/\D/g, '') })} placeholder={String(property.monthlyRent)} /></Field>
              <Field label="Security deposit (₹)" hint={`Default ${formatINR(property.securityDeposit)}`}><input className={inputCls} inputMode="numeric" value={terms.deposit} onChange={(e) => setTerms({ ...terms, deposit: e.target.value.replace(/\D/g, '') })} placeholder={String(property.securityDeposit)} /></Field>
              <Field label="Check-in date"><input className={inputCls} type="date" min={today()} value={terms.checkIn} onChange={(e) => setTerms({ ...terms, checkIn: e.target.value })} /></Field>
              <Field label="Stay (months)"><input className={inputCls} inputMode="numeric" value={terms.months} onChange={(e) => setTerms({ ...terms, months: e.target.value.replace(/\D/g, '') })} /></Field>
            </div>
            <Field label="Message to the tenant (optional)"><input className={inputCls} maxLength={300} value={terms.note} onChange={(e) => setTerms({ ...terms, note: e.target.value })} placeholder="e.g. Please confirm so we can prepare the room" /></Field>
            <label className="flex items-start gap-2 text-sm text-slate-900"><input type="checkbox" className="mt-1 h-4 w-4" checked={sure} onChange={(e) => setSure(e.target.checked)} /><span>I confirm this is the bed I want to offer to <b>{tenant.name}</b>. It will be held for {OFFER_HOURS / 24} days and allocated only when they confirm.</span></label>
            <button disabled={!sure} onClick={send} className={`${btnPrimary} px-6 py-2.5 text-sm`}><CheckCircle2 className="h-4 w-4" />Send bed offer to {tenant.name.split(' ')[0]}</button>
          </div>
        )}
      </Step>

      <section className={card} aria-label="Bed offers">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-900">Bed offers</h2>
          <div className="flex gap-2">
            <button className={filter === 'open' ? btnPrimary : btnGhost} onClick={() => setFilter('open')}>Waiting for tenant ({pendingCount})</button>
            <button className={filter === 'done' ? btnPrimary : btnGhost} onClick={() => setFilter('done')}>Confirmed &amp; closed</button>
          </div>
        </div>
        {offers.length === 0 ? <p className="text-sm text-slate-600">{filter === 'open' ? 'No offers are waiting for a tenant.' : 'No confirmed or closed offers yet.'}</p> : (
          <ul className="space-y-2">
            {offers.map((o) => <OfferRow key={o.id} o={o} basePath={basePath} />)}
          </ul>
        )}
      </section>
    </div>
  );
}
