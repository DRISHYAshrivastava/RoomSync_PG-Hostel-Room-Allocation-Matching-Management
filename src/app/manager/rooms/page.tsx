'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import { BedStatus } from '@/types';

const COLOR: Record<BedStatus, string> = { occupied: 'bg-indigo-100 text-indigo-900 border-indigo-200', vacant: 'bg-emerald-100 text-emerald-900 border-emerald-300', notice: 'bg-amber-100 text-amber-900 border-amber-300', held: 'bg-sky-100 text-sky-900 border-sky-300' };

export default function ManagerRooms() {
  const { property } = useManagerProperty();
  const { rooms, residents, setBedStatus } = useApp();
  if (!property) return null;
  const mine = rooms.filter((r) => r.propertyId === property.id);
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-black text-slate-900">Room & bed availability</h1>
        <p className="text-sm text-slate-600">Beds are occupied only through allocation and freed through check-out, so availability always matches the residents list.</p></div>
      <div className="flex gap-3 text-xs font-bold">{(['occupied', 'vacant', 'notice'] as BedStatus[]).map((s) => <span key={s} className={`px-2 py-1 rounded-lg border ${COLOR[s]}`}>{s}</span>)}</div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {mine.map((r) => (
          <div key={r.id} className="bg-white border border-violet-200 rounded-2xl p-4 space-y-2">
            <p className="font-black text-slate-900">Room {r.roomNo}</p>
            {r.beds.map((b) => {
              const who = residents.find((x) => x.id === b.residentId);
              return (
                <div key={b.label} className={`flex items-center justify-between border rounded-xl px-3 py-2 text-xs ${COLOR[b.status]}`}>
                  <span><b>Bed {b.label}</b> · {b.status === 'vacant' ? 'Vacant' : who ? who.name : 'Occupied'}</span>
                  {b.status === 'vacant'
                    ? <span className="text-[11px] font-bold">Free to allocate</span>
                    : <select value={b.status} onChange={(e) => setBedStatus(r.id, b.label, e.target.value as BedStatus)} className="bg-white/70 rounded px-1 py-0.5 text-[11px]" aria-label={`Status of bed ${b.label}`}>
                        <option value="occupied">occupied</option><option value="notice">on notice</option>
                      </select>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
