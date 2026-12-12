'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { BedDouble, Users, ArrowLeft, MapPin } from 'lucide-react';
import { formatINR } from '@/lib/utils';

export default function OwnerPropertyWorkspace() {
  const params = useParams<{ id: string }>();
  const { currentAccount, properties, rooms, residents, complaints, enquiries } = useApp();
  const property = properties.find((p) => p.id === params.id && p.ownerId === currentAccount?.id);

  if (!property) return <div className="rounded-2xl border border-rose-300 bg-white p-8 text-slate-900"><h1 className="text-xl font-black">Property unavailable</h1><p className="mt-2 text-sm text-slate-500">This property does not belong to the signed-in owner, or it no longer exists.</p><Link className="mt-4 inline-block text-violet-700" href="/owner/rooms">Back to My Properties</Link></div>;

  const propertyRooms = rooms.filter((r) => r.propertyId === property.id);
  const propertyResidents = residents.filter((r) => r.propertyId === property.id);
  const beds = propertyRooms.flatMap((r) => r.beds);
  const occupied = beds.filter((b) => b.status !== 'vacant').length;

  return <div className="space-y-6 text-slate-900">
    <Link href="/owner/rooms" className="inline-flex items-center gap-2 text-sm text-violet-700"><ArrowLeft className="h-4 w-4"/> My Properties</Link>
    <header className="rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-700 via-indigo-600 to-sky-600 p-6 text-white">
      <p className="text-xs font-bold uppercase tracking-wider text-white/90">Property workspace</p>
      <h1 className="mt-2 text-3xl font-black">{property.name}</h1>
      <p className="mt-2 flex items-center gap-2 text-sm text-white/85"><MapPin className="h-4 w-4"/>{property.address}, {property.locality}, {property.city}</p>
      <div className="mt-5 flex flex-wrap gap-3 text-sm"><span className="rounded-xl bg-white/20 px-3 py-2">{propertyRooms.length} rooms</span><span className="rounded-xl bg-white/20 px-3 py-2">{beds.length} beds</span><span className="rounded-xl bg-white/20 px-3 py-2">{occupied} occupied</span><span className="rounded-xl bg-white/20 px-3 py-2">{beds.length-occupied} vacant</span><span className="rounded-xl bg-white/20 px-3 py-2">{propertyResidents.length} residents</span></div>
    </header>
    <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-violet-200 bg-white p-4"><p className="text-xs text-slate-500">Monthly rent</p><p className="mt-1 text-xl font-black">{formatINR(property.monthlyRent)}</p></div><div className="rounded-2xl border border-violet-200 bg-white p-4"><p className="text-xs text-slate-500">Enquiries</p><p className="mt-1 text-xl font-black">{enquiries.filter(e=>e.propertyId===property.id).length}</p></div><div className="rounded-2xl border border-violet-200 bg-white p-4"><p className="text-xs text-slate-500">Open complaints</p><p className="mt-1 text-xl font-black">{complaints.filter(c=>c.propertyId===property.id && !['resolved','confirmed'].includes(c.status)).length}</p></div></div>
    <section className="space-y-3"><h2 className="text-xl font-black">Rooms → Beds → Residents</h2>
      {propertyRooms.map(room=><article key={room.id} className="rounded-2xl border border-violet-200 bg-white p-4">
        <h3 className="flex items-center gap-2 font-bold"><BedDouble className="h-4 w-4 text-violet-700"/> Room {room.roomNo} <span className="text-xs font-normal text-slate-500">({room.beds.length} beds)</span></h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{room.beds.map(bed=>{const resident=propertyResidents.find(r=>r.id===bed.residentId);return <div key={bed.label} className="rounded-xl border border-violet-200 bg-white p-3 text-sm"><div className="flex items-center justify-between"><b>Bed {bed.label}</b><span className={bed.status==='vacant'?'text-emerald-700':'text-amber-700'}>{bed.status}</span></div>{resident?<div className="mt-2 text-xs text-slate-700"><p className="flex items-center gap-1"><Users className="h-3 w-3"/>{resident.name}</p><p className="mt-1 text-slate-500">{resident.occupation} · {formatINR(resident.rent)}/month</p><p className="mt-1 text-slate-600">Stay/contact details remain available only in authorised resident workflows.</p></div>:<p className="mt-2 text-xs text-slate-600">No resident assigned</p>}</div>})}</div>
      </article>)}
      {!propertyRooms.length&&<p className="rounded-xl bg-white p-5 text-sm text-slate-500">No rooms have been created for this property yet.</p>}
    </section>
  </div>;
}
