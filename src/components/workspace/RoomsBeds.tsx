'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BedDouble, Plus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatINR } from '@/lib/utils';
import { bedHistory, fmtDate, sharingLabel } from '@/lib/workspace';
import type { Bed, Property, Resident, Room, StayRecord } from '@/types';
import { Empty, Field, Modal, btnGhost, btnPrimary, inputCls } from './ui';

const BED_STYLE: Record<string, string> = { vacant: 'bg-emerald-100 text-emerald-800', occupied: 'bg-amber-100 text-amber-800', notice: 'bg-orange-100 text-orange-800' };
const BedPill = ({ s }: { s: string }) => <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${BED_STYLE[s] ?? 'bg-slate-100 text-slate-700'}`}>{s === 'notice' ? 'On notice' : s === 'vacant' ? 'Available' : 'Occupied'}</span>;

interface Ctx { property: Property; basePath: '/owner' | '/manager'; allResidents: Resident[]; stays: StayRecord[]; canEdit: boolean }
const liveBeds = (room: Room) => room.beds.filter((b) => !b.archived);
const residentOn = (c: Ctx, room: Room, bed: Bed) => c.allResidents.find((r) => r.id === bed.residentId && (r.status ?? 'active') !== 'checked-out');

export function BedDetail({ room, bed, ctx, onClose }: { room: Room; bed: Bed; ctx: Ctx; onClose: () => void }) {
  const r = residentOn(ctx, room, bed);
  const hist = bedHistory(ctx.stays, ctx.allResidents, room, bed.label);
  return (
    <Modal title={`Room ${room.roomNo} · Bed ${bed.label}`} onClose={onClose}>
      <dl className="grid grid-cols-2 gap-2 text-xs">
        {([['Bed ID', `${room.roomNo}-${bed.label}`], ['Availability', bed.status === 'vacant' ? 'Available' : bed.status === 'notice' ? 'Occupied, on notice' : 'Occupied'],
          ['Rent', r ? `${formatINR(r.rent)} / month` : `${formatINR(ctx.property.monthlyRent)} / month (property rate)`], ['Allocated on', r ? fmtDate(bed.allocatedAt ?? r.checkInDate) : '—']] as [string, string][]).map(([k, v]) => (
          <div key={k} className="rounded-xl border border-violet-200 p-3"><dt className="text-[10px] font-bold uppercase text-slate-600">{k}</dt><dd className="font-semibold text-slate-900">{v}</dd></div>))}
      </dl>
      <div className="mt-3 rounded-xl border border-violet-200 p-3 text-sm">
        <p className="text-[10px] font-bold uppercase text-slate-600">Current resident</p>
        {r ? <Link href={`${ctx.basePath}/residents/${r.id}`} className="font-bold text-violet-800 underline decoration-violet-300 underline-offset-2">{r.name}</Link> : <p className="text-slate-600">Nobody. This bed is free.</p>}
      </div>
      <h3 className="mt-4 text-xs font-extrabold uppercase text-slate-700">Bed history</h3>
      {hist.length === 0 ? <p className="mt-1 text-xs text-slate-600">No earlier allocations are recorded for this bed.</p> : (
        <ul className="mt-2 space-y-1.5">{hist.map((h, i) => (
          <li key={h.stayId + i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-violet-50 px-3 py-2 text-xs text-slate-800">
            <Link className="font-bold text-violet-800 underline" href={`${ctx.basePath}/residents/${h.residentId}`}>{h.residentName}</Link>
            <span>{fmtDate(h.from)} to {h.current ? 'present' : fmtDate(h.to)} · {formatINR(h.rent)}</span>
          </li>))}</ul>
      )}
    </Modal>
  );
}

function RoomDetail({ room, ctx, onClose, onBed }: { room: Room; ctx: Ctx; onClose: () => void; onBed: (b: Bed) => void }) {
  const { addBed } = useApp();
  const beds = liveBeds(room);
  const occ = beds.filter((b) => b.status !== 'vacant').length;
  const rents = beds.map((b) => residentOn(ctx, room, b)?.rent).filter((x): x is number => !!x);
  return (
    <Modal title={`Room ${room.roomNo}`} onClose={onClose} wide>
      <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
        {([['Room number', room.roomNo], ['Type', sharingLabel(beds.length)], ['Capacity', `${beds.length} bed${beds.length === 1 ? '' : 's'}`], ['Occupancy', `${occ} of ${beds.length}`],
          ['Rent', rents.length ? (Math.min(...rents) === Math.max(...rents) ? `${formatINR(rents[0])} / bed` : `${formatINR(Math.min(...rents))} to ${formatINR(Math.max(...rents))}`) : `${formatINR(ctx.property.monthlyRent)} (property rate)`]] as [string, string][]).map(([k, v]) => (
          <div key={k} className="rounded-xl border border-violet-200 p-3"><dt className="text-[10px] font-bold uppercase text-slate-600">{k}</dt><dd className="font-semibold text-slate-900">{v}</dd></div>))}
      </dl>
      <p className="mt-3 text-[10px] font-bold uppercase text-slate-600">Facilities (shared across the property)</p>
      <p className="mt-1 flex flex-wrap gap-1.5">{ctx.property.amenities.length ? ctx.property.amenities.map((a) => <span key={a} className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-800">{a}</span>) : <span className="text-xs text-slate-600">None listed</span>}</p>
      <div className="mt-4 flex items-center justify-between"><h3 className="text-xs font-extrabold uppercase text-slate-700">Beds</h3>{ctx.canEdit && beds.length < 8 && <button className={btnGhost} onClick={() => addBed(room.id)}><Plus className="h-3.5 w-3.5" />Add bed</button>}</div>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">{beds.map((b) => { const r = residentOn(ctx, room, b); return (
        <li key={b.label}><button onClick={() => onBed(b)} className="w-full rounded-xl border border-violet-200 p-3 text-left text-xs hover:bg-violet-50"><span className="flex items-center justify-between"><b className="text-sm text-slate-900">Bed {b.label}</b><BedPill s={b.status} /></span><span className="mt-1 block text-slate-700">{r ? r.name : 'Available'}</span></button></li>); })}</ul>
    </Modal>
  );
}

function useCtx(property: Property, basePath: '/owner' | '/manager', canEdit: boolean): Ctx {
  const { allResidents, stays } = useApp();
  return { property, basePath, allResidents: allResidents.filter((r) => r.propertyId === property.id), stays: stays.filter((s) => s.propertyId === property.id), canEdit };
}

export function RoomsTab({ property, rooms, basePath, canEdit }: { property: Property; rooms: Room[]; basePath: '/owner' | '/manager'; canEdit: boolean }) {
  const { addRoom } = useApp();
  const ctx = useCtx(property, basePath, canEdit);
  const [openRoom, setOpenRoom] = useState<string | null>(null);
  const [openBed, setOpenBed] = useState<{ room: string; label: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ roomNo: '', beds: '2' }); const [err, setErr] = useState('');
  const room = rooms.find((r) => r.id === openRoom);
  const bedRoom = rooms.find((r) => r.id === openBed?.room); const bed = bedRoom?.beds.find((b) => b.label === openBed?.label);
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between"><h2 className="text-lg font-black text-slate-900">Rooms</h2>{canEdit && <button className={btnPrimary} onClick={() => setAdding(true)}><Plus className="h-4 w-4" />Add room</button>}</div>
      {rooms.length === 0 ? <Empty>No rooms have been created for this property yet.</Empty> : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rooms.map((r) => { const beds = liveBeds(r); const occ = beds.filter((b) => b.status !== 'vacant').length; return (
          <li key={r.id}><button onClick={() => setOpenRoom(r.id)} className="w-full rounded-2xl border border-violet-200 bg-white p-4 text-left hover:border-violet-400">
            <span className="flex items-center justify-between"><b className="flex items-center gap-2 text-slate-900"><BedDouble className="h-4 w-4 text-violet-700" />Room {r.roomNo}</b><span className="text-xs font-semibold text-slate-600">{sharingLabel(beds.length)}</span></span>
            <span className="mt-2 block text-xs text-slate-700">{occ} of {beds.length} beds occupied</span>
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-violet-100"><span className="block h-full bg-violet-600" style={{ width: `${beds.length ? (occ / beds.length) * 100 : 0}%` }} /></span>
          </button></li>); })}</ul>
      )}
      {room && <RoomDetail room={room} ctx={ctx} onClose={() => setOpenRoom(null)} onBed={(b) => setOpenBed({ room: room.id, label: b.label })} />}
      {bedRoom && bed && <BedDetail room={bedRoom} bed={bed} ctx={ctx} onClose={() => setOpenBed(null)} />}
      {adding && (
        <Modal title="Add a room" onClose={() => setAdding(false)}>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const r = addRoom({ propertyId: property.id, roomNo: form.roomNo, bedCount: Number(form.beds) }); if (r.ok) { setAdding(false); setForm({ roomNo: '', beds: '2' }); } else setErr(r.error); }}>
            <Field label="Room number"><input className={inputCls} value={form.roomNo} onChange={(e) => { setForm({ ...form, roomNo: e.target.value }); setErr(''); }} required /></Field>
            <Field label="Number of beds"><input className={inputCls} type="number" min={1} max={8} value={form.beds} onChange={(e) => setForm({ ...form, beds: e.target.value })} required /></Field>
            {err && <p role="alert" className="rounded-xl bg-rose-50 p-2 text-xs font-bold text-rose-700">{err}</p>}
            <div className="flex justify-end gap-2"><button type="button" className={btnGhost} onClick={() => setAdding(false)}>Cancel</button><button className={btnPrimary}>Add room</button></div>
          </form>
        </Modal>
      )}
    </section>
  );
}

export function BedsTab({ property, rooms, basePath }: { property: Property; rooms: Room[]; basePath: '/owner' | '/manager' }) {
  const ctx = useCtx(property, basePath, false);
  const [filter, setFilter] = useState<'all' | 'vacant' | 'occupied'>('all');
  const [open, setOpen] = useState<{ room: string; label: string } | null>(null);
  const rows = rooms.flatMap((room) => liveBeds(room).map((bed) => ({ room, bed, resident: residentOn(ctx, room, bed) }))).filter((x) => filter === 'all' || (filter === 'vacant' ? x.bed.status === 'vacant' : x.bed.status !== 'vacant'));
  const bedRoom = rooms.find((r) => r.id === open?.room); const bed = bedRoom?.beds.find((b) => b.label === open?.label);
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-black text-slate-900">Beds</h2>
        <div className="flex gap-1 rounded-xl border border-violet-200 bg-white p-1" role="group" aria-label="Filter beds">{(['all', 'vacant', 'occupied'] as const).map((v) => <button key={v} aria-pressed={filter === v} onClick={() => setFilter(v)} className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize ${filter === v ? 'bg-violet-600 text-white' : 'text-slate-700'}`}>{v === 'vacant' ? 'Available' : v}</button>)}</div></div>
      {rows.length === 0 ? <Empty>No beds match.</Empty> : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-violet-200 bg-white md:block"><table className="w-full text-left text-xs"><thead className="bg-violet-50 text-[10px] uppercase text-slate-600"><tr>{['Bed', 'Availability', 'Resident', 'Allocated on', 'Rent'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
            <tbody>{rows.map(({ room, bed: b, resident }) => (
              <tr key={room.id + b.label} className="cursor-pointer border-t border-violet-100 text-slate-800 hover:bg-violet-50" onClick={() => setOpen({ room: room.id, label: b.label })}>
                <td className="px-3 py-2.5"><button className="font-bold text-violet-800 underline decoration-violet-300 underline-offset-2">Room {room.roomNo} · Bed {b.label}</button></td><td className="px-3"><BedPill s={b.status} /></td>
                <td className="px-3">{resident?.name ?? '—'}</td><td className="px-3">{resident ? fmtDate(b.allocatedAt ?? resident.checkInDate) : '—'}</td><td className="px-3">{resident ? formatINR(resident.rent) : '—'}</td>
              </tr>))}</tbody></table></div>
          <ul className="space-y-2 md:hidden">{rows.map(({ room, bed: b, resident }) => (
            <li key={room.id + b.label}><button onClick={() => setOpen({ room: room.id, label: b.label })} className="w-full rounded-2xl border border-violet-200 bg-white p-3 text-left text-xs text-slate-800">
              <span className="flex items-center justify-between"><b className="text-sm text-slate-900">Room {room.roomNo} · Bed {b.label}</b><BedPill s={b.status} /></span>
              <span className="mt-1 block">{resident ? `${resident.name} · ${formatINR(resident.rent)}` : 'Available'}</span></button></li>))}</ul>
        </>
      )}
      {bedRoom && bed && <BedDetail room={bedRoom} bed={bed} ctx={ctx} onClose={() => setOpen(null)} />}
    </section>
  );
}
