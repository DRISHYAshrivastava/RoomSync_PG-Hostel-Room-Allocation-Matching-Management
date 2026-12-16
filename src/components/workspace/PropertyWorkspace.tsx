'use client';

import ComplaintBoard from '@/components/ops/ComplaintBoard';
import { PropertyReviewCard } from '@/components/ops/PropertyReviews';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, MapPin, Star } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import StatusBadge from '@/components/ops/StatusBadge';
import DocumentRow from '@/components/docs/DocumentRow';
import { rentTotals } from '@/lib/rent';
import { scopeToProperty } from '@/lib/propertyScope';
import { formatINR } from '@/lib/utils';
import { fmtDate } from '@/lib/workspace';
import { Empty, Field, Stat, btnPrimary, card, inputCls } from './ui';
import { BedsTab, RoomsTab } from './RoomsBeds';
import ResidentDirectory from './ResidentDirectory';
import RentPaymentsPanel from './RentPaymentsPanel';
import ManagersPanel from './ManagersPanel';

const OWNER_TABS = ['overview', 'rooms', 'beds', 'residents', 'documents', 'rent', 'complaints', 'reviews', 'managers', 'settings'] as const;
const MANAGER_TABS = ['overview', 'rooms', 'beds', 'residents', 'documents', 'rent', 'complaints', 'reviews'] as const;
type Tab = (typeof OWNER_TABS)[number];
const LABEL: Record<Tab, string> = { overview: 'Overview', rooms: 'Rooms', beds: 'Beds', residents: 'Residents', documents: 'Documents', rent: 'Rent & Payments', complaints: 'Complaints', reviews: 'Reviews', managers: 'Managers', settings: 'Property Settings' };

/** One property, ten tabs for the owner and eight for a manager. Every tab reads from scopeToProperty, so a record of
 *  another property can never appear here, whatever the URL says. */
export default function PropertyWorkspace({ propertyId, role }: { propertyId: string; role: 'owner' | 'manager' }) {
  const app = useApp();
  const { currentAccount, properties, rooms, residents, allResidents, payments, stays, documents, complaints, reviews, enquiries, accounts, conversations } = app;
  const router = useRouter(); const path = usePathname(); const params = useSearchParams();
  const basePath = role === 'owner' ? '/owner' : '/manager';
  const tabs = role === 'owner' ? OWNER_TABS : MANAGER_TABS;
  const asked = params.get('tab') as Tab | null;
  const tab: Tab = asked && (tabs as readonly string[]).includes(asked) ? asked : 'overview';
  const property = properties.find((p) => p.id === propertyId && (role === 'owner' ? p.ownerId === currentAccount?.id : (currentAccount?.propertyIds ?? []).includes(p.id)));
  const scope = useMemo(() => scopeToProperty({ rooms, residents, allResidents, payments, stays, documents, complaints, reviews, enquiries, accounts, conversations }, propertyId),
    [rooms, residents, allResidents, payments, stays, documents, complaints, reviews, enquiries, accounts, conversations, propertyId]);

  if (!property) return (
    <div className="rounded-2xl border border-rose-300 bg-white p-8 text-slate-900"><h1 className="text-xl font-black">Property unavailable</h1>
      <p className="mt-2 text-sm text-slate-600">This property is not one of yours, or it no longer exists.</p>
      <Link className="mt-4 inline-block text-violet-700 underline" href={role === 'owner' ? '/owner/rooms' : '/manager/dashboard'}>Go back</Link></div>
  );

  const occupied = scope.beds.filter((x) => x.bed.status !== 'vacant' && !x.bed.archived).length;
  const total = scope.beds.filter((x) => !x.bed.archived).length;
  const totals = rentTotals(scope.payments);
  const go = (t: Tab) => router.replace(`${path}?tab=${t}`, { scroll: false });

  return (
    <div className="space-y-5 text-slate-900">
      {role === 'owner' && <Link href="/owner/rooms" className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700"><ArrowLeft className="h-4 w-4" />My Properties</Link>}
      <header className="rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-700 via-indigo-600 to-sky-600 p-5 text-white sm:p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-white/90">Property workspace</p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">{property.name}</h1>
        <p className="mt-1 flex items-center gap-2 text-sm text-white/90"><MapPin className="h-4 w-4 shrink-0" />{property.address}, {property.locality}, {property.city}</p>
      </header>

      <div className="-mx-1 overflow-x-auto px-1" ><div className="flex w-max gap-1 rounded-xl border border-violet-200 bg-white p-1" role="tablist" aria-label="Property sections">
        {tabs.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => go(t)} className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold ${tab === t ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white' : 'text-slate-700 hover:text-violet-700'}`}>{LABEL[t]}</button>)}
      </div></div>

      <div role="tabpanel" aria-label={LABEL[tab]}>
        {tab === 'overview' && (
          <section className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat label="Rooms" value={scope.rooms.length} /><Stat label="Beds" value={total} sub={`${occupied} occupied · ${total - occupied} available`} />
              <Stat label="Residents" value={scope.residents.length} /><Stat label="Occupancy" value={`${total ? Math.round((occupied / total) * 100) : 0}%`} />
              <Stat label="Rent collected" value={formatINR(totals.collected)} /><Stat label="Rent pending" value={formatINR(totals.pending)} sub={`${formatINR(totals.overdue)} overdue`} />
              <Stat label="Open complaints" value={scope.complaints.filter((c) => !['resolved', 'confirmed', 'closed'].includes(c.status)).length} /><Stat label="Enquiries" value={scope.enquiries.length} />
            </div>
            <p className="text-xs text-slate-600">Figures cover this property only.</p>
          </section>
        )}
        {tab === 'rooms' && <RoomsTab property={property} rooms={scope.rooms} basePath={basePath} canEdit />}
        {tab === 'beds' && <BedsTab property={property} rooms={scope.rooms} basePath={basePath} />}
        {tab === 'residents' && <ResidentDirectory residents={scope.allResidents} basePath={basePath} propertyId={property.id} />}
        {tab === 'documents' && (
          <section className="space-y-3"><h2 className="text-lg font-black">Resident documents</h2><p className="text-xs text-slate-600">Only documents for this property. Documents of past residents are kept.</p>
            {scope.allResidents.length === 0 && <Empty>No residents yet.</Empty>}
            {scope.allResidents.map((r) => { const ds = scope.documents.filter((d) => d.residentId === r.id); return (
              <article key={r.id} className={`${card} space-y-2`}><div className="flex flex-wrap items-center justify-between gap-2"><Link href={`${basePath}/residents/${r.id}#documents`} className="font-bold text-violet-800 underline decoration-violet-300 underline-offset-2">{r.name}</Link><span className="text-xs text-slate-600">Room {r.roomNo} / {r.bed}{(r.status ?? 'active') === 'checked-out' ? ' · checked out' : ''}</span></div>
                {ds.map((d) => <DocumentRow key={d.id} doc={d} staff />)}{ds.length === 0 && <p className="text-xs text-slate-600">No documents yet.</p>}</article>); })}
          </section>
        )}
        {tab === 'rent' && <RentPaymentsPanel propertyId={property.id} />}
        {tab === 'complaints' && (
          <section className="space-y-2"><h2 className="text-lg font-black">Complaints</h2>
            <ComplaintBoard list={scope.complaints} mode={role === 'owner' ? 'owner' : 'manager'} /></section>
        )}
        {tab === 'reviews' && (
          <section className="space-y-2"><h2 className="text-lg font-black">Reviews</h2>
            <PropertyReviewCard reviews={scope.reviews} /></section>
        )}
        {tab === 'managers' && role === 'owner' && <ManagersPanel propertyId={property.id} />}
        {tab === 'settings' && role === 'owner' && <SettingsTab key={property.id} propertyId={property.id} />}
      </div>
    </div>
  );
}

function SettingsTab({ propertyId }: { propertyId: string }) {
  const { properties, updateProperty } = useApp();
  const p = properties.find((x) => x.id === propertyId)!;
  const [f, setF] = useState({ name: p.name, tagline: p.tagline, monthlyRent: String(p.monthlyRent), securityDeposit: String(p.securityDeposit), ownerPhone: p.ownerPhone, quietHours: p.quietHours, description: p.description });
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setF({ ...f, [k]: e.target.value }); setErr(''); };
  return (
    <form className={`${card} max-w-2xl space-y-3`} onSubmit={(e) => { e.preventDefault(); const r = updateProperty(p.id, { name: f.name, tagline: f.tagline, monthlyRent: Number(f.monthlyRent), securityDeposit: Number(f.securityDeposit), ownerPhone: f.ownerPhone, quietHours: f.quietHours, description: f.description }); if (!r.ok) setErr(r.error); }}>
      <h2 className="text-lg font-black">Property settings</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name"><input className={inputCls} value={f.name} onChange={set('name')} required /></Field>
        <Field label="Tagline"><input className={inputCls} value={f.tagline} onChange={set('tagline')} /></Field>
        <Field label="Monthly rent (₹)"><input className={inputCls} type="number" min={1} value={f.monthlyRent} onChange={set('monthlyRent')} required /></Field>
        <Field label="Security deposit (₹)"><input className={inputCls} type="number" min={0} value={f.securityDeposit} onChange={set('securityDeposit')} required /></Field>
        <Field label="Contact phone"><input className={inputCls} value={f.ownerPhone} onChange={set('ownerPhone')} /></Field>
        <Field label="Quiet hours"><input className={inputCls} value={f.quietHours} onChange={set('quietHours')} /></Field>
      </div>
      <Field label="Description"><textarea className={inputCls} rows={3} value={f.description} onChange={set('description')} /></Field>
      {err && <p role="alert" className="rounded-xl bg-rose-50 p-2 text-xs font-bold text-rose-700">{err}</p>}
      <button className={btnPrimary}>Save settings</button>
    </form>
  );
}
