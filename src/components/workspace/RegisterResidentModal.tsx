'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { DEMO_PASSWORD } from '@/data/demoData';
import { formatINR } from '@/lib/utils';
import { Field, Modal, btnGhost, btnPrimary, inputCls } from './ui';

const todayIso = () => new Date().toISOString().slice(0, 10);

/** Owner or manager registers a resident by hand. The store checks duplicates and the bed, and does it all or nothing. */
export default function RegisterResidentModal({ propertyId, onClose, onDone }: { propertyId?: string; onClose: () => void; onDone?: (residentId: string) => void }) {
  const { currentAccount, properties, rooms, registerResident } = useApp();
  const operated = useMemo(
    () => properties.filter((p) => (currentAccount?.role === 'owner' ? p.ownerId === currentAccount.id : (currentAccount?.propertyIds ?? []).includes(p.id))),
    [properties, currentAccount],
  );
  const [pid, setPid] = useState(propertyId ?? operated[0]?.id ?? '');
  const property = operated.find((p) => p.id === pid);
  const propRooms = rooms.filter((r) => r.propertyId === pid);
  const [roomId, setRoomId] = useState('');
  const room = propRooms.find((r) => r.id === roomId);
  const freeBeds = (room?.beds ?? []).filter((b) => !b.archived && b.status === 'vacant');
  const [f, setF] = useState({ name: '', email: '', phone: '', emergencyContact: '', occupation: '', bedLabel: '', rent: '', deposit: '', checkInDate: todayIso(), durationMonths: '6', notes: '' });
  const [error, setError] = useState('');
  const [created, setCreated] = useState<{ id: string; accountCreated: boolean } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { setF({ ...f, [k]: e.target.value }); setError(''); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!room) { setError('Choose a room.'); return; }
    if (!f.bedLabel) { setError('Choose an available bed.'); return; }
    const res = registerResident({
      name: f.name, email: f.email, phone: f.phone, emergencyContact: f.emergencyContact, occupation: f.occupation,
      roomId: room.id, bedLabel: f.bedLabel,
      rent: f.rent === '' ? property?.monthlyRent : Number(f.rent), deposit: f.deposit === '' ? property?.securityDeposit : Number(f.deposit),
      checkInDate: f.checkInDate, durationMonths: Number(f.durationMonths), notes: f.notes.trim() || undefined,
    });
    if (!res.ok) { setError(res.error); return; }
    setCreated({ id: res.value.residentId, accountCreated: res.value.accountCreated });
  };

  if (created) {
    return (
      <Modal title="Resident registered" onClose={onClose}>
        <div className="space-y-3 text-sm text-slate-800">
          <p className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /><span><b>{f.name}</b> now has Room {room?.roomNo}, Bed {f.bedLabel}. Occupancy, the first rent record and the dashboards are updated.</span></p>
          {created.accountCreated
            ? <p className="rounded-xl bg-violet-50 p-3 text-xs">A resident login was created. Email <b>{f.email.trim().toLowerCase()}</b>, demo password <b>{DEMO_PASSWORD}</b>. This is a prototype: share it with the resident yourself.</p>
            : <p className="rounded-xl bg-violet-50 p-3 text-xs">This email already had a resident account, so the new stay was linked to it. Their earlier stays stay on record.</p>}
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={onClose}>Close</button><button className={btnPrimary} onClick={() => { onDone?.(created.id); onClose(); }}>Open resident profile</button></div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Register a resident" onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name"><input className={inputCls} value={f.name} onChange={set('name')} required autoComplete="off" /></Field>
          <Field label="Email (their login)"><input className={inputCls} type="email" value={f.email} onChange={set('email')} required autoComplete="off" /></Field>
          <Field label="Phone"><input className={inputCls} value={f.phone} onChange={set('phone')} inputMode="tel" required /></Field>
          <Field label="Emergency contact" hint="Name and phone number"><input className={inputCls} value={f.emergencyContact} onChange={set('emergencyContact')} required /></Field>
          <Field label="Occupation"><input className={inputCls} value={f.occupation} onChange={set('occupation')} placeholder="Student, IT professional…" /></Field>
          <Field label="Property">
            <select className={inputCls} value={pid} onChange={(e) => { setPid(e.target.value); setRoomId(''); setF({ ...f, bedLabel: '' }); setError(''); }} disabled={!!propertyId || operated.length <= 1}>
              {operated.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Room">
            <select className={inputCls} value={roomId} onChange={(e) => { setRoomId(e.target.value); setF({ ...f, bedLabel: '' }); setError(''); }} required>
              <option value="">Select a room</option>
              {propRooms.map((r) => { const n = r.beds.filter((b) => !b.archived && b.status === 'vacant').length; return <option key={r.id} value={r.id} disabled={n === 0}>Room {r.roomNo} ({n} free)</option>; })}
            </select>
          </Field>
          <Field label="Available bed" hint={room && freeBeds.length === 0 ? 'No free bed in this room.' : undefined}>
            <select className={inputCls} value={f.bedLabel} onChange={set('bedLabel')} disabled={!room} required>
              <option value="">Select a bed</option>
              {freeBeds.map((b) => <option key={b.label} value={b.label}>Bed {b.label}</option>)}
            </select>
          </Field>
          <Field label="Monthly rent (₹)" hint={property ? `Property rate ${formatINR(property.monthlyRent)}` : undefined}><input className={inputCls} type="number" min={1} value={f.rent} onChange={set('rent')} placeholder={property ? String(property.monthlyRent) : ''} /></Field>
          <Field label="Security deposit (₹)" hint={property ? `Property rate ${formatINR(property.securityDeposit)}` : undefined}><input className={inputCls} type="number" min={0} value={f.deposit} onChange={set('deposit')} placeholder={property ? String(property.securityDeposit) : ''} /></Field>
          <Field label="Check-in date"><input className={inputCls} type="date" value={f.checkInDate} onChange={set('checkInDate')} required /></Field>
          <Field label="Expected stay (months)"><input className={inputCls} type="number" min={1} max={60} value={f.durationMonths} onChange={set('durationMonths')} required /></Field>
        </div>
        <Field label="Notes (private to staff)"><textarea className={inputCls} rows={2} value={f.notes} onChange={set('notes')} /></Field>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" className={btnGhost} onClick={onClose}>Cancel</button><button type="submit" className={btnPrimary}>Register resident</button></div>
      </form>
    </Modal>
  );
}
