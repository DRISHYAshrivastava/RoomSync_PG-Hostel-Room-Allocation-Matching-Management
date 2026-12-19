'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { rankAllBeds, suggestAssignments, scoreLabel, currentRoommates, type AllocationScore } from '@/lib/allocationEngine';
import { Sparkles, BedDouble, AlertTriangle, CheckCircle2, Wand2 } from 'lucide-react';

const TONE: Record<string, string> = {
  great: 'text-emerald-700 bg-emerald-50', good: 'text-sky-700 bg-sky-50', fair: 'text-amber-700 bg-amber-50', poor: 'text-rose-700 bg-rose-50',
};
const FACTOR_LABEL: Record<string, string> = { sleep: 'Sleep', cleanliness: 'Cleanliness', food: 'Food', noise: 'Noise', social: 'Social', smoking: 'Smoking' };

function ScoreBadge({ total }: { total: number }) {
  const l = scoreLabel(total);
  return <span className={`inline-flex items-center gap-1 font-extrabold px-2 py-1 rounded-full text-xs ${TONE[l.tone]}`}><Sparkles className="w-3 h-3" /> {total}% · {l.label}</span>;
}

function FactorBars({ s }: { s: AllocationScore }) {
  const rows: [string, number][] = [...Object.entries(s.factors).map(([k, v]) => [FACTOR_LABEL[k], v] as [string, number]), ['Budget', s.budgetFit], ['Room size', s.sharingFit]];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1.5 mt-2">
      {rows.map(([label, v]) => (
        <div key={label}>
          <div className="flex justify-between text-[11px] text-slate-600"><span>{label}</span><span>{v}%</span></div>
          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-violet-500" style={{ width: `${v}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

// Smart roommate allocation (rule-based weighted scoring, not an external AI): every vacant bed is ranked against ALL current roommates.
export default function AllocationPanel({ propertyId }: { propertyId: string }) {
  const { rooms, residents, roommates, properties, allocateBed } = useApp();
  const property = properties.find((p) => p.id === propertyId);
  const [openBed, setOpenBed] = useState<string | null>(null);
  const [minScore, setMinScore] = useState(60);
  const [showBlocked, setShowBlocked] = useState(false);
  const [confirmPlan, setConfirmPlan] = useState(false);

  const slots = useMemo(
    () => rooms.filter((r) => r.propertyId === propertyId && !r.archived)
      .flatMap((r) => r.beds.filter((b) => b.status === 'vacant' && !b.archived).map((b) => ({ room: r, bed: b }))),
    [rooms, propertyId]
  );
  const candidates = useMemo(() => roommates.filter((rm) => !residents.some((r) => r.sourceId === rm.id && r.status !== 'checked-out')), [roommates, residents]);
  const rankings = useMemo(() => rankAllBeds(slots, candidates, residents, property), [slots, candidates, residents, property]);
  const plan = useMemo(() => suggestAssignments(slots, candidates, residents, property, minScore), [slots, candidates, residents, property, minScore]);

  if (!slots.length) return <p className="text-sm text-slate-600 py-6 text-center">All beds are filled in this property.</p>;

  const runPlan = () => {
    if (!confirmPlan) { setConfirmPlan(true); return; }
    // Allocate in plan order; a refused row (already allocated etc.) is reported by the store and skipped.
    plan.forEach((row) => allocateBed(row.roomId, row.bedLabel, row.candidate));
    setConfirmPlan(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-sky-50 to-violet-50 border border-violet-200 rounded-2xl p-4 text-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold flex items-center gap-2"><Wand2 className="w-4 h-4 text-violet-600" /> Best-fit plan</h3>
            <p className="text-xs text-slate-600 mt-1">{slots.length} vacant bed{slots.length === 1 ? '' : 's'} · {candidates.length} candidate{candidates.length === 1 ? '' : 's'} · scoring uses lifestyle fit with every roommate, budget vs rent, room size and property rules.</p>
          </div>
          <label className="text-xs text-slate-700 flex items-center gap-2">Min match
            <input type="range" min={40} max={90} step={5} value={minScore} onChange={(e) => { setMinScore(Number(e.target.value)); setConfirmPlan(false); }} className="accent-violet-600" />
            <b className="w-9">{minScore}%</b>
          </label>
        </div>
        {plan.length ? (
          <ul className="mt-3 space-y-1.5">
            {plan.map((row) => (
              <li key={row.roomId + row.bedLabel} className="bg-white border border-violet-200 rounded-xl px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                <span><b>Room {row.roomNo} / Bed {row.bedLabel}</b> → {row.candidate.name} <span className="text-slate-500">· {row.candidate.occupation}</span></span>
                <span className="flex items-center gap-2"><ScoreBadge total={row.score.total} />
                  <button onClick={() => allocateBed(row.roomId, row.bedLabel, row.candidate)} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600">Allocate</button></span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-xs text-slate-600">No eligible pairing reaches {minScore}%. Lower the minimum or review the beds below.</p>}
        {plan.length > 1 && (
          <div className="mt-3 flex items-center gap-2">
            <button onClick={runPlan} className="btn-mini bg-gradient-to-r from-violet-600 to-indigo-600">{confirmPlan ? `Confirm: allocate ${plan.length} beds` : `Allocate all ${plan.length}`}</button>
            {confirmPlan && <button onClick={() => setConfirmPlan(false)} className="text-xs font-semibold text-slate-600 underline">Cancel</button>}
          </div>
        )}
      </div>

      <label className="flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" checked={showBlocked} onChange={(e) => setShowBlocked(e.target.checked)} className="accent-violet-600" /> Show candidates blocked by property rules or budget</label>

      <div className="space-y-3">
        {rankings.map(({ slot, ranked }) => {
          const { room, bed } = slot;
          const key = room.id + bed.label;
          const roomies = currentRoommates(residents, room.id);
          const list = ranked.filter((r) => showBlocked || r.score.eligible).slice(0, 5);
          return (
            <div key={key} className="bg-white border border-violet-200 rounded-2xl p-4 text-slate-800">
              <button className="w-full flex flex-wrap items-center justify-between gap-1 text-left" onClick={() => setOpenBed(openBed === key ? null : key)}>
                <span className="flex items-center gap-2 text-sm font-bold"><BedDouble className="w-4 h-4 text-indigo-600" /> Room {room.roomNo} / Bed {bed.label}</span>
                <span className="text-xs text-slate-600">{roomies.length ? `Roommate${roomies.length > 1 ? 's' : ''}: ${roomies.map((r) => r.name).join(', ')}` : 'Empty room'}{list[0] ? ` · best ${list[0].score.total}%` : ''}</span>
              </button>
              {openBed === key && (
                <div className="mt-3 space-y-2">
                  {!list.length && <p className="text-xs text-slate-600">No eligible candidate for this bed.</p>}
                  {list.map(({ candidate: c, score: s }) => (
                    <div key={c.id} className={`border rounded-xl p-3 text-xs ${s.eligible ? 'border-violet-200' : 'border-rose-200 bg-rose-50/40'}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div><b className="text-sm">{c.name}</b><span className="text-slate-600"> · {c.occupation} · budget ₹{c.budgetMonthly.toLocaleString('en-IN')}</span></div>
                        <div className="flex items-center gap-2">
                          <ScoreBadge total={s.total} />
                          <button disabled={!s.eligible} onClick={() => allocateBed(room.id, bed.label, c)} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600 disabled:opacity-40 disabled:cursor-not-allowed">Allocate bed</button>
                        </div>
                      </div>
                      {s.blockers.map((b) => <p key={b} className="mt-1.5 text-rose-700 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> {b}</p>)}
                      {s.pros.length > 0 && <p className="mt-1.5 text-slate-700 flex gap-1"><CheckCircle2 className="w-3 h-3 mt-0.5 text-emerald-600 shrink-0" /> {s.pros.slice(0, 3).join(' · ')}</p>}
                      {s.concerns.length > 0 && <p className="mt-1 text-amber-700 flex gap-1"><AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" /> {s.concerns.slice(0, 2).join(' · ')}</p>}
                      {s.perRoommate.length > 1 && <p className="mt-1 text-slate-500">Per roommate: {s.perRoommate.map((p) => `${p.name} ${p.total}%`).join(' · ')}</p>}
                      <FactorBars s={s} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
