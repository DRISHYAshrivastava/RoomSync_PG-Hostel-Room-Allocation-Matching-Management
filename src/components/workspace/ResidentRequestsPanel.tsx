'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import StatusBadge from '@/components/ops/StatusBadge';
import type { CheckoutRequest, Resident, RoommateChangeRequest } from '@/types';
import { fmtDate } from '@/lib/workspace';
import { btnGhost, btnPrimary, Empty, inputCls } from './ui';

const nameOf = (rs: Resident[], id: string) => rs.find((r) => r.id === id);

/**
 * Checkout and roommate-change requests for the owner or assigned manager. The store only gives staff requests for
 * properties they operate. Rejecting needs a reason; approving a move needs a bed that is free at that moment.
 */
export default function ResidentRequestsPanel({ residentId, propertyIds, basePath }: { residentId?: string; propertyIds?: string[]; basePath?: '/owner' | '/manager' }) {
  const { checkoutRequests, roommateChangeRequests, allResidents, rooms, properties, decideCheckout, decideRoommateChange } = useApp();
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [bed, setBed] = useState<Record<string, string>>({});

  const keep = <T extends { residentId: string; propertyId: string }>(l: T[]) => l.filter((q) => (!residentId || q.residentId === residentId) && (!propertyIds || propertyIds.includes(q.propertyId)));
  const co = keep(checkoutRequests).sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending') || b.createdAt.localeCompare(a.createdAt));
  const rc = keep(roommateChangeRequests).sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending') || b.createdAt.localeCompare(a.createdAt));
  if (co.length + rc.length === 0) return <Empty>No checkout or roommate-change requests.</Empty>;

  const vacant = (propertyId: string) => rooms.filter((r) => r.propertyId === propertyId).flatMap((r) => r.beds.filter((b) => b.status === 'vacant' && !b.archived).map((b) => ({ key: `${r.id}|${b.label}`, label: `Room ${r.roomNo} · Bed ${b.label}` })));
  const who = (q: { residentId: string; propertyId: string }) => {
    const r = nameOf(allResidents, q.residentId);
    const p = properties.find((x) => x.id === q.propertyId);
    return <>{!residentId && (r ? (basePath ? <Link className="text-violet-700 underline" href={`${basePath}/residents/${r.id}`}>{r.name}</Link> : r.name) : 'Resident')}{!residentId && ' · '}{p?.name} · Room {r?.roomNo} / Bed {r?.bed}</>;
  };
  const reject = (kind: 'co' | 'rc', id: string) => {
    const r = kind === 'co' ? decideCheckout(id, 'rejected', note) : decideRoommateChange(id, 'rejected', { note });
    if (r.ok) { setRejecting(null); setNote(''); }
  };
  const rejectBox = (kind: 'co' | 'rc', id: string) => (
    <div className="mt-2 space-y-2"><label className="block text-xs font-bold">Reason (the resident will see this)<textarea className={inputCls} rows={2} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} /></label>
      <p className="flex gap-2"><button className="inline-flex items-center rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-60" disabled={note.trim().length < 3} onClick={() => reject(kind, id)}>Reject request</button><button className={btnGhost} onClick={() => { setRejecting(null); setNote(''); }}>Cancel</button></p></div>
  );

  const coRow = (q: CheckoutRequest) => (
    <li key={q.id} className="rounded-xl border border-violet-200 bg-white p-3 text-xs text-slate-800">
      <p className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm text-slate-900">Checkout on {fmtDate(q.proposedDate)}</b><StatusBadge value={q.status} /></p>
      <p className="mt-0.5 text-slate-600">{who(q)}</p><p className="mt-1">{q.reason}</p>
      {q.decisionNote && <p className="mt-1 text-slate-600">Decision note: {q.decisionNote}</p>}
      {q.status === 'pending' && (rejecting === q.id ? rejectBox('co', q.id) : (
        <p className="mt-2 flex flex-wrap gap-2"><button className={btnPrimary} onClick={() => { if (window.confirm('Approve this checkout? The bed becomes vacant now and the stay is archived. Documents, payments, complaints and reviews are kept.')) decideCheckout(q.id, 'approved'); }}>Approve checkout</button>
          <button className={btnGhost} onClick={() => { setRejecting(q.id); setNote(''); }}>Reject</button></p>))}
    </li>
  );
  const rcRow = (q: RoommateChangeRequest) => {
    const beds = vacant(q.propertyId);
    const asked = q.preferredRoomId ? `${q.preferredRoomId}|${q.preferredBed}` : '';
    const chosen = bed[q.id] ?? (beds.some((b) => b.key === asked) ? asked : '');
    return (
      <li key={q.id} className="rounded-xl border border-violet-200 bg-white p-3 text-xs text-slate-800">
        <p className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm text-slate-900">Roommate change</b><StatusBadge value={q.status} /></p>
        <p className="mt-0.5 text-slate-600">{who(q)}</p><p className="mt-1">{q.reason}</p>
        {q.decisionNote && <p className="mt-1 text-slate-600">Decision note: {q.decisionNote}</p>}
        {q.status === 'pending' && (rejecting === q.id ? rejectBox('rc', q.id) : (
          <div className="mt-2 space-y-2">
            {beds.length === 0 ? <p className="rounded-lg bg-amber-50 p-2 text-amber-900">No bed is vacant right now, so this cannot be approved yet.</p> : (
              <label className="block font-bold">Move to (only beds that are free right now)
                <select className={inputCls} value={chosen} onChange={(e) => setBed({ ...bed, [q.id]: e.target.value })}>
                  <option value="">Choose a bed…</option>{beds.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
                </select></label>)}
            {q.preferredRoomId && !beds.some((b) => b.key === asked) && <p className="text-[11px] text-amber-800">The bed the resident asked for is no longer free.</p>}
            <p className="flex flex-wrap gap-2"><button className={btnPrimary} disabled={!chosen} onClick={() => { const [roomId, bedLabel] = chosen.split('|'); decideRoommateChange(q.id, 'approved', { roomId, bedLabel }); }}>Approve move</button>
              <button className={btnGhost} onClick={() => { setRejecting(q.id); setNote(''); }}>Reject</button></p>
          </div>))}
      </li>
    );
  };

  return (
    <ul className="space-y-2">{co.map(coRow)}{rc.map(rcRow)}</ul>
  );
}
