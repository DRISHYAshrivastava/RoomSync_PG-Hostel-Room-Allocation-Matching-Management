'use client';

import React, { useState } from 'react';
import { ArrowRightLeft, DoorOpen } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import StatusBadge from '@/components/ops/StatusBadge';
import { moveOptions } from '@/lib/resident';
import { formatDate } from '@/lib/utils';
import type { Resident } from '@/types';

const field = 'w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-violet-500 focus:outline-none';
const primary = 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow disabled:opacity-60';
const ghost = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-violet-800 hover:bg-violet-50';
const box = 'bg-white border border-violet-200 rounded-2xl p-5 space-y-3';
const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

/** Checkout and roommate-change requests for the signed-in resident. Staff decide them; nothing changes until they approve. */
export default function StayRequests({ me }: { me: Resident }) {
  const { checkoutRequests, roommateChangeRequests, rooms, requestCheckout, cancelCheckout, requestRoommateChange, cancelRoommateChange } = useApp();
  const [coOpen, setCoOpen] = useState(false); const [coReason, setCoReason] = useState(''); const [coDate, setCoDate] = useState(tomorrow());
  const [rcOpen, setRcOpen] = useState(false); const [rcReason, setRcReason] = useState(''); const [rcBed, setRcBed] = useState('');

  const myCo = checkoutRequests.filter((q) => q.residentId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const myRc = roommateChangeRequests.filter((q) => q.residentId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pendingCo = myCo.find((q) => q.status === 'pending');
  const pendingRc = myRc.find((q) => q.status === 'pending');
  const moves = moveOptions(me, { rooms, checkoutRequests, roommateChangeRequests });
  const roomNo = (id?: string) => rooms.find((r) => r.id === id)?.roomNo;

  const submitCo = () => { const r = requestCheckout({ reason: coReason, proposedDate: coDate }); if (r.ok) { setCoOpen(false); setCoReason(''); } };
  const submitRc = () => {
    const [roomId, bed] = rcBed ? rcBed.split('|') : [undefined, undefined];
    const r = requestRoommateChange({ reason: rcReason, preferredRoomId: roomId, preferredBed: bed });
    if (r.ok) { setRcOpen(false); setRcReason(''); setRcBed(''); }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={box} aria-label="Checkout request">
        <h2 className="flex items-center gap-2 font-extrabold text-slate-900"><DoorOpen className="h-4 w-4" />Checkout</h2>
        {pendingCo ? (
          <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-bold">Waiting for approval · proposed {formatDate(pendingCo.proposedDate)}</p><p className="mt-1 text-xs">{pendingCo.reason}</p>
            <button className={`${ghost} mt-2`} onClick={() => cancelCheckout(pendingCo.id)}>Cancel request</button>
          </div>
        ) : !coOpen ? (
          <><p className="text-xs text-slate-600">Planning to leave? Send a request with your reason and a date. Your owner or manager approves it. Your bed is released only after approval, and your documents, payments, complaints and reviews are kept.</p>
            <button className={ghost} onClick={() => setCoOpen(true)}>Request checkout</button></>
        ) : (
          <form className="space-y-2 text-xs" onSubmit={(e) => { e.preventDefault(); submitCo(); }}>
            <label className="block font-bold">Proposed checkout date<input type="date" className={field} min={new Date().toISOString().slice(0, 10)} value={coDate} onChange={(e) => setCoDate(e.target.value)} required /></label>
            <label className="block font-bold">Why are you leaving?<textarea className={field} rows={3} maxLength={500} value={coReason} onChange={(e) => setCoReason(e.target.value)} placeholder="For example: my course ends in December." required /></label>
            <div className="flex gap-2"><button className={primary} disabled={coReason.trim().length < 5}>Send request</button><button type="button" className={ghost} onClick={() => setCoOpen(false)}>Cancel</button></div>
          </form>
        )}
        {myCo.filter((q) => q.status !== 'pending').slice(0, 3).map((q) => (
          <p key={q.id} className="rounded-xl border border-violet-100 p-2.5 text-xs text-slate-700"><span className="mr-1.5"><StatusBadge value={q.status} /></span>Checkout on {formatDate(q.proposedDate)}{q.decisionNote ? ` · ${q.decisionNote}` : ''}</p>
        ))}
      </section>

      <section className={box} aria-label="Roommate change request">
        <h2 className="flex items-center gap-2 font-extrabold text-slate-900"><ArrowRightLeft className="h-4 w-4" />Roommate change</h2>
        {pendingRc ? (
          <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-bold">Waiting for approval{pendingRc.preferredRoomId ? ` · asked for Room ${roomNo(pendingRc.preferredRoomId) ?? ''}, Bed ${pendingRc.preferredBed}` : ''}</p><p className="mt-1 text-xs">{pendingRc.reason}</p>
            <button className={`${ghost} mt-2`} onClick={() => cancelRoommateChange(pendingRc.id)}>Cancel request</button>
          </div>
        ) : !rcOpen ? (
          <><p className="text-xs text-slate-600">Not getting along with your room? Ask for a change. Your owner or manager must approve it, and no bed is taken until they do.</p>
            {!moves.allowed && <p className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700">{moves.reason}</p>}
            <button className={ghost} disabled={!moves.allowed} onClick={() => setRcOpen(true)}>Request a roommate change</button></>
        ) : (
          <form className="space-y-2 text-xs" onSubmit={(e) => { e.preventDefault(); submitRc(); }}>
            <label className="block font-bold">Reason<textarea className={field} rows={3} maxLength={500} value={rcReason} onChange={(e) => setRcReason(e.target.value)} placeholder="For example: my sleep schedule does not match." required /></label>
            {moves.options.length > 0 ? (
              <label className="block font-bold">Beds that are free right now (optional)
                <select className={field} value={rcBed} onChange={(e) => setRcBed(e.target.value)}>
                  <option value="">No preference. Let the team choose.</option>
                  {moves.options.map((o) => <option key={`${o.roomId}|${o.bed}`} value={`${o.roomId}|${o.bed}`}>Room {o.roomNo} · Bed {o.bed} ({o.filled} of {o.total} beds filled)</option>)}
                </select></label>
            ) : <p className="rounded-xl bg-slate-50 p-2.5 text-slate-700">No bed is free in this property right now. You can still send the request; the team will look at it when a bed opens up.</p>}
            <div className="flex gap-2"><button className={primary} disabled={rcReason.trim().length < 5}>Send request</button><button type="button" className={ghost} onClick={() => setRcOpen(false)}>Cancel</button></div>
          </form>
        )}
        {myRc.filter((q) => q.status !== 'pending').slice(0, 3).map((q) => (
          <p key={q.id} className="rounded-xl border border-violet-100 p-2.5 text-xs text-slate-700"><span className="mr-1.5"><StatusBadge value={q.status} /></span>{formatDate(q.createdAt)}{q.decisionNote ? ` · ${q.decisionNote}` : ''}</p>
        ))}
      </section>
    </div>
  );
}
