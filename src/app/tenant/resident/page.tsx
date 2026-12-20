'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { useMyStay } from '@/lib/useMyStay';
import { calculateRoommateMatch } from '@/lib/matchingEngine';
import { residentToRoommate } from '@/data/demoData';
import { formatINR, formatDate } from '@/lib/utils';
import ResidentNav from '@/components/ops/ResidentNav';
import NotResident from '@/components/ops/NotResident';
import StayRequests from '@/components/resident/StayRequests';
import StatusBadge from '@/components/ops/StatusBadge';
import Avatar from '@/components/common/Avatar';
import CallButton from '@/components/common/CallButton';
import { BedDouble, Users, Wallet, FileCheck2, Upload } from 'lucide-react';

export default function ResidentHome() {
  const { residents, properties: listed, stayProperties, tenantProfile, currentAccount, updateResident, addToast, contacts } = useApp();
  const { current: me } = useMyStay();
  const properties = [...listed, ...stayProperties]; // your own home stays visible even if its public listing is hidden
  const prop = properties.find((p) => p.id === me?.propertyId);

  if (!me || !prop) return (<div><ResidentNav /><NotResident /></div>);

  const roommates = residents.filter((r) => r.roomId === me.roomId && r.id !== me.id);
  const balance = me.rent - me.paid;
  const status = balance <= 0 ? 'paid' : me.paid > 0 ? 'partial' : 'due';
  const docs: [string, keyof typeof me.docs][] = [['Rental agreement', 'agreement'], ['ID proof', 'idProof'], ['Security deposit receipt', 'deposit'], ['Emergency contact', 'emergency']];

  return (
    <div className="space-y-5 pb-16">
      <ResidentNav />
      <div>
        <h1 className="text-2xl font-black text-slate-900">Welcome home, {me.name}</h1>
        <p className="text-sm text-slate-600">{prop.name} · {prop.locality}, {prop.city}</p>
      </div>

      <section aria-label="Contact your property" className="bg-white border border-violet-200 rounded-2xl p-4 flex flex-wrap items-start gap-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-600 w-full">Contact your property</p>
        {contacts.filter((c) => c.propertyId === me.propertyId && (c.role === 'owner' || c.role === 'manager')).map((c) => (
          <div key={c.accountId} className="flex items-center gap-3">
            <Avatar name={c.name} role={c.role} avatarRef={c.avatarRef} size="h-9 w-9 text-xs" />
            <div><p className="text-sm font-bold text-slate-900">{c.name}</p><p className="text-[11px] text-slate-600 capitalize">{c.role}</p></div>
            <CallButton label={c.role === 'owner' ? 'Call Owner' : 'Call Manager'} phone={c.phone} name={c.name} compact />
          </div>
        ))}
        <p className="w-full text-[11px] text-slate-600">Call buttons open your phone app with a fictional demo number. RoomSync has no in-app calling.</p>
      </section>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="bg-white border border-violet-200 rounded-2xl p-5 space-y-1">
          <BedDouble className="w-5 h-5 text-indigo-600" />
          <p className="text-xs text-slate-600 font-semibold uppercase">My room</p>
          <p className="text-xl font-black text-slate-900">Room {me.roomNo} / Bed {me.bed}</p>
          <p className="text-xs text-slate-600">Quiet hours: {prop.quietHours}</p>
          <p className="text-xs text-slate-600">{me.checkInDate ? `Since ${formatDate(me.checkInDate)}` : ''}{me.expectedCheckout ? ` · until ${formatDate(me.expectedCheckout)}` : ''}{me.deposit ? ` · deposit ${formatINR(me.deposit)}` : ''}</p>
        </div>
        <div className="bg-white border border-violet-200 rounded-2xl p-5 space-y-1">
          <Wallet className="w-5 h-5 text-sky-700" />
          <p className="text-xs text-slate-600 font-semibold uppercase">Rent this month <StatusBadge value={status} /></p>
          <p className="text-xl font-black text-slate-900">{formatINR(me.rent)}</p>
          <p className="text-xs text-slate-600">Paid {formatINR(me.paid)} · Balance <b className="text-rose-600">{formatINR(Math.max(balance, 0))}</b></p>
        </div>
        <div className="bg-white border border-violet-200 rounded-2xl p-5 space-y-1">
          <FileCheck2 className="w-5 h-5 text-amber-700" />
          <p className="text-xs text-slate-600 font-semibold uppercase">Documents</p>
          <p className="text-xl font-black text-slate-900">{Object.values(me.docs).filter(Boolean).length} of 4 complete</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <section className="bg-white border border-violet-200 rounded-2xl p-5 space-y-3">
          <h2 className="font-extrabold text-slate-900 flex items-center gap-2"><Wallet className="w-4 h-4" /> Rent & payments</h2>
          {me.proof === 'verified' && balance <= 0 && <p className="text-xs bg-emerald-50 text-emerald-800 rounded-lg p-3">Receipt issued. Rent for this month is fully paid. Thank you!</p>}
          {me.proof === 'uploaded' && <p className="text-xs bg-amber-50 text-amber-800 rounded-lg p-3">Payment proof uploaded. Waiting for your manager to verify and issue a receipt.</p>}
          {balance > 0 && me.proof !== 'uploaded' && (
            <button onClick={() => { updateResident(me.id, { proof: 'uploaded' }); addToast('Payment proof uploaded', `Screenshot of ${formatINR(balance)} sent to your manager.`, 'success'); }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 text-white text-xs font-bold">
              <Upload className="w-3.5 h-3.5" /> Upload payment proof ({formatINR(balance)})
            </button>
          )}
          <Link href="/tenant/resident/payments" className="inline-block text-xs font-bold text-violet-700 underline">View full payment history</Link>
          <p className="text-xs text-slate-500">Demo: proof is simulated; the manager verifies it from their Rent Status page.</p>
        </section>

        <section className="bg-white border border-violet-200 rounded-2xl p-5 space-y-3">
          <h2 className="font-extrabold text-slate-900 flex items-center gap-2"><FileCheck2 className="w-4 h-4" /> My documents</h2>
          {docs.map(([label, key]) => (
            <div key={key} className="flex items-center justify-between text-sm">
              <span className="text-slate-700">{label}</span>
              {me.docs[key] ? <span className="text-xs font-bold text-emerald-700">Received</span> : <span className="text-xs font-bold text-amber-700">Pending</span>}
            </div>
          ))}
          <Link href="/tenant/resident/documents" className="inline-block text-xs font-bold text-indigo-600 border border-indigo-200 rounded-lg px-3 py-1.5">Open document vault</Link>
        </section>
      </div>

      <StayRequests me={me} />

      <section className="bg-white border border-violet-200 rounded-2xl p-5 space-y-3">
        <h2 className="font-extrabold text-slate-900 flex items-center gap-2"><Users className="w-4 h-4" /> My roommate{roommates.length === 1 ? '' : 's'}</h2>
        {roommates.length === 0 && <p className="text-sm text-slate-600">You have the room to yourself right now.</p>}
        {roommates.map((r) => {
          const s = calculateRoommateMatch(residentToRoommate(r), tenantProfile);
          return (
            <div key={r.id} className="border border-violet-200 rounded-xl p-3 text-sm">
              <div className="flex items-center justify-between">
                <b>{r.name}</b>
                <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">{Math.round(s.totalScore)}% compatible</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">{s.pros.slice(0, 2).join(' · ')}{s.concerns.length ? ` — differs: ${s.concerns[0]}` : ''}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
