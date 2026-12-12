'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { calculateRoommateMatch } from '@/lib/matchingEngine';
import { residentToTenant } from '@/data/demoData';
import { Sparkles, BedDouble } from 'lucide-react';

const pct = (n: number) => `${Math.round(n)}%`;

// AI roommate allocation: for every vacant bed, rank candidates by lifestyle compatibility with the current roommate(s).
export default function AllocationPanel({ propertyId }: { propertyId: string }) {
  const { rooms, residents, roommates, allocateBed } = useApp();
  const [openBed, setOpenBed] = useState<string | null>(null);

  const vacant = useMemo(
    () => rooms.filter((r) => r.propertyId === propertyId).flatMap((r) => r.beds.filter((b) => b.status === 'vacant').map((b) => ({ room: r, bed: b }))),
    [rooms, propertyId]
  );
  const candidates = roommates.filter((rm) => !residents.some((r) => r.sourceId === rm.id));

  if (!vacant.length) return <p className="text-sm text-slate-600 py-6 text-center">All beds are filled in this property.</p>;

  return (
    <div className="space-y-3">
      {vacant.slice(0, 8).map(({ room, bed }) => {
        const key = room.id + bed.label;
        const roomies = residents.filter((r) => r.roomId === room.id);
        const ref = roomies[0];
        const ranked = candidates
          .map((c) => ({ c, s: ref ? calculateRoommateMatch(c, residentToTenant(ref)) : null }))
          .sort((a, b) => (b.s?.totalScore || 0) - (a.s?.totalScore || 0))
          .slice(0, 3);
        return (
          <div key={key} className="bg-white border border-violet-200 rounded-2xl p-4 text-slate-800">
            <button className="w-full flex items-center justify-between text-left" onClick={() => setOpenBed(openBed === key ? null : key)}>
              <span className="flex items-center gap-2 text-sm font-bold"><BedDouble className="w-4 h-4 text-indigo-600" /> Room {room.roomNo} / Bed {bed.label}</span>
              <span className="text-xs text-slate-600">{ref ? `Current roommate: ${roomies.map((r) => r.name).join(', ')}` : 'Empty room'}</span>
            </button>
            {openBed === key && (
              <div className="mt-3 space-y-2">
                {ranked.map(({ c, s }) => (
                  <div key={c.id} className="border border-violet-200 rounded-xl p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <b className="text-sm">{c.name}</b>
                        <span className="text-slate-600"> · {c.occupation} · budget ₹{c.budgetMonthly.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {s && <span className="inline-flex items-center gap-1 font-extrabold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full"><Sparkles className="w-3 h-3" /> {pct(s.totalScore)} match</span>}
                        <button onClick={() => allocateBed(room.id, bed.label, c)} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600">Allocate bed</button>
                      </div>
                    </div>
                    {s && (
                      <p className="mt-1.5 text-slate-600">
                        {s.pros.slice(0, 2).join(' · ')}{s.concerns.length ? ` — watch: ${s.concerns[0]}` : ''}
                      </p>
                    )}
                    {!s && <p className="mt-1.5 text-slate-600">No current roommate — bed can be filled by anyone matching the budget.</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {vacant.length > 8 && <p className="text-xs text-slate-600">Showing 8 of {vacant.length} vacant beds.</p>}
    </div>
  );
}
