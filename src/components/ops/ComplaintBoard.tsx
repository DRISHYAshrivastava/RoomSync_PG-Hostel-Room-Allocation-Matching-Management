'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '@/context/AppContext';
import type { Complaint, ComplaintStatus } from '@/types';
import CallButton from '@/components/common/CallButton';
import { BUCKETS, STAFF_NEXT, PRIORITY_BAR, STEPS, ago, bucketOf, searchComplaints, statusLabel, stepIndex, whenLabel, type Bucket } from '@/lib/complaints';
import { Search, ChevronDown, Wrench, CheckCircle2, RotateCcw, Eye, UserCog, CalendarClock, ArrowUpCircle, Lock, MapPin, Flag, Repeat } from 'lucide-react';

type Mode = 'manager' | 'owner' | 'resident';
const CHIP: Record<string, string> = {
  open: 'bg-amber-100 text-amber-800', reopened: 'bg-orange-100 text-orange-800', seen: 'bg-sky-100 text-sky-800', assigned: 'bg-blue-100 text-blue-800',
  'visit-scheduled': 'bg-indigo-100 text-indigo-800', 'in-progress': 'bg-violet-100 text-violet-800', resolved: 'bg-teal-100 text-teal-800',
  confirmed: 'bg-emerald-100 text-emerald-800', closed: 'bg-slate-200 text-slate-700', escalated: 'bg-rose-100 text-rose-800',
};
const ROLE_DOT: Record<string, string> = { tenant: 'bg-violet-500', manager: 'bg-teal-500', owner: 'bg-indigo-500' };
const field = 'w-full rounded-lg border border-violet-200 bg-white px-2 py-1.5 text-xs text-slate-900';

/** Eight small segments, one per lifecycle stage. Filled up to the current one. */
function Stepper({ c }: { c: Complaint }) {
  const at = stepIndex(c.status);
  const side = c.status === 'escalated' ? 'bg-rose-500' : c.status === 'reopened' ? 'bg-orange-400' : 'bg-gradient-to-r from-sky-500 to-violet-500';
  return (
    <div aria-label={`Step ${at + 1} of ${STEPS.length}: ${statusLabel(c.status)}`} className="flex items-center gap-0.5">
      {STEPS.map((s, i) => <span key={s.status} title={s.label} className={`h-1.5 flex-1 rounded-full ${i <= at ? side : 'bg-violet-100'}`} />)}
    </div>
  );
}

function Timeline({ c }: { c: Complaint }) {
  return (
    <ol className="relative space-y-2 border-l-2 border-violet-100 pl-3.5">
      {[...c.updates].reverse().map((u, i) => (
        <li key={i} className="relative text-[11px] leading-snug">
          <span className={`absolute -left-[19px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${ROLE_DOT[u.role ?? ''] ?? 'bg-slate-400'}`} />
          <p className="text-slate-800">{u.note}</p>
          <p className="text-[10px] text-slate-500">{u.by}{u.role ? ` · ${u.role === 'tenant' ? 'resident' : u.role}` : ''} · {whenLabel(u.at)}</p>
        </li>
      ))}
    </ol>
  );
}

function StaffActions({ c }: { c: Complaint }) {
  const { technicians, updateComplaint } = useApp();
  const [note, setNote] = useState('');
  const [tech, setTech] = useState(c.technicianId ?? '');
  const [visit, setVisit] = useState('');
  const next = STAFF_NEXT[c.status];
  const pool = technicians.filter((t) => t.active && t.propertyIds.includes(c.propertyId));
  const go = (patch: Partial<Complaint>, clear = true) => { const r = updateComplaint(c.id, patch, note.trim() || undefined); if (r.ok && clear) { setNote(''); setVisit(''); } };
  if (c.status === 'closed') return <p className="flex items-center gap-1 text-[11px] text-slate-600"><Lock className="h-3 w-3" /> Closed. Only the resident can reopen it.</p>;
  if (c.status === 'resolved') return <p className="text-[11px] text-slate-700">Resolution submitted. Waiting for the resident to confirm or reopen.</p>;
  const asking = next.includes('resolved');
  return (
    <div className="space-y-2">
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={asking ? 'What was done? (required to submit resolution)' : 'Note for the timeline (optional)'} className={field} />
      <div className="flex flex-wrap gap-1.5">
        {next.includes('seen') && <button onClick={() => go({ status: 'seen' })} className="btn-mini bg-sky-600"><Eye className="h-3 w-3" />Mark seen</button>}
        {next.includes('in-progress') && c.status !== 'escalated' && <button onClick={() => go({ status: 'in-progress' })} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600"><Wrench className="h-3 w-3" />Start work</button>}
        {asking && <button onClick={() => go({ status: 'resolved' })} className="btn-mini bg-teal-600"><CheckCircle2 className="h-3 w-3" />Submit resolution</button>}
        {c.status === 'confirmed' && <button onClick={() => go({ status: 'closed' })} className="btn-mini bg-slate-700"><Lock className="h-3 w-3" />Close</button>}
        {c.status === 'escalated' && <button onClick={() => go({ status: 'in-progress' })} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600"><UserCog className="h-3 w-3" />Take over</button>}
        {next.includes('escalated') && <button onClick={() => go({ status: 'escalated' })} className="btn-mini bg-rose-600"><ArrowUpCircle className="h-3 w-3" />Escalate</button>}
      </div>
      {(next.includes('assigned') || next.includes('visit-scheduled')) && (
        <div className="grid gap-1.5 sm:grid-cols-2">
          <div className="flex gap-1">
            <select aria-label="Technician" value={tech} onChange={(e) => setTech(e.target.value)} className={field}>
              <option value="">Technician…</option>
              {pool.map((t) => <option key={t.id} value={t.id} disabled={t.availability === 'off-duty'}>{t.name} · {t.skill} · {t.availability}</option>)}
            </select>
            <button disabled={!tech} onClick={() => go({ technicianId: tech })} className="btn-mini shrink-0 bg-indigo-600 disabled:opacity-40"><UserCog className="h-3 w-3" />Assign</button>
          </div>
          <div className="flex gap-1">
            <input aria-label="Visit date and time" type="datetime-local" value={visit} onChange={(e) => setVisit(e.target.value)} className={field} disabled={!c.technicianId} title={c.technicianId ? undefined : 'Assign a technician first'} />
            <button disabled={!visit || !c.technicianId} onClick={() => go({ visitAt: new Date(visit).toISOString() })} className="btn-mini shrink-0 bg-violet-600 disabled:opacity-40"><CalendarClock className="h-3 w-3" />Schedule</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ResidentActions({ c }: { c: Complaint }) {
  const { updateComplaint } = useApp();
  const [note, setNote] = useState('');
  const can = c.status === 'resolved' || c.status === 'confirmed' || c.status === 'closed';
  if (!can) return <p className="text-[11px] text-slate-600">We will tell you here and in your notifications at every step.</p>;
  return (
    <div className="space-y-2">
      {c.resolutionNote && <p className="rounded-lg bg-teal-50 p-2 text-[11px] text-teal-900"><b>Resolution:</b> {c.resolutionNote}</p>}
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note (required if not fixed)" className={field} />
      <div className="flex flex-wrap gap-1.5">
        {c.status === 'resolved' && <button onClick={() => { const r = updateComplaint(c.id, { status: 'confirmed' }, note.trim() || undefined); if (r.ok) setNote(''); }} className="btn-mini bg-emerald-600"><CheckCircle2 className="h-3 w-3" />Confirm fixed</button>}
        <button onClick={() => { const r = updateComplaint(c.id, { status: 'open' }, note.trim() || undefined); if (r.ok) setNote(''); }} className="btn-mini bg-rose-600"><RotateCcw className="h-3 w-3" />Not fixed, reopen</button>
      </div>
    </div>
  );
}

function Card({ c, mode, open, onToggle }: { c: Complaint; mode: Mode; open: boolean; onToggle: () => void }) {
  const place = [c.propertyName, c.roomNo ? `Room ${c.roomNo}${c.bed ? ` / ${c.bed}` : ''}` : null].filter(Boolean).join(' · ');
  return (
    <article className="overflow-hidden rounded-xl border border-violet-200 bg-white text-slate-800 shadow-sm">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-stretch text-left">
        <span aria-hidden className={`w-1.5 shrink-0 ${PRIORITY_BAR[c.priority]}`} title={`${c.priority} priority`} />
        <span className="min-w-0 flex-1 px-3 py-2">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <b className="truncate text-sm text-slate-900">{c.title}</b>
            <span className="text-[10px] font-semibold text-slate-500">{c.id}</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${CHIP[c.status]}`}>{statusLabel(c.status)}</span>
            {c.priority === 'high' && <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-rose-700"><Flag className="h-3 w-3" />URGENT</span>}
            {c.status === 'reopened' && <Repeat className="h-3 w-3 text-orange-600" aria-label="Reopened" />}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-0.5"><MapPin className="h-3 w-3" />{place}</span>
            {mode !== 'resident' && <span>· {c.residentName}</span>}<span>· {c.category}</span><span>· {ago(c.createdAt)}</span>
            {c.technician && <span className="font-semibold text-indigo-700">· {c.technician.name}</span>}
            {c.visitAt && !['resolved', 'confirmed', 'closed'].includes(c.status) && <span className="font-semibold text-violet-700">· visit {whenLabel(c.visitAt)}</span>}
          </span>
          <span className="mt-1.5 block"><Stepper c={c} /></span>
        </span>
        <ChevronDown className={`m-3 h-4 w-4 shrink-0 text-violet-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="grid gap-3 border-t border-violet-100 bg-violet-50/40 p-3 md:grid-cols-[1.1fr_1fr]">
          <div className="space-y-2">
            {c.description && <p className="text-xs text-slate-700">{c.description}</p>}
            {c.photos.length > 0 && <div className="flex gap-1.5">{c.photos.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={p} alt="Evidence" className="h-14 w-14 rounded-lg object-cover" />))}</div>}
            {c.technician && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-100 bg-white px-2.5 py-1.5">
                <p className="text-[11px]"><b className="text-slate-900">{c.technician.name}</b> <span className="text-slate-600">· {c.technician.skill}</span></p>
                <CallButton label="Call technician" phone={c.technician.phone} name={c.technician.name} compact />
              </div>
            )}
            <p className="pt-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">Timeline</p>
            <Timeline c={c} />
          </div>
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{mode === 'resident' ? 'Your response' : 'Next step'}</p>
            {mode === 'resident' ? <ResidentActions c={c} /> : <StaffActions c={c} />}
          </div>
        </div>
      )}
    </article>
  );
}

/** One complaint board for all three roles. Everyone reads the same record and the same timeline. */
export default function ComplaintBoard({ list, mode }: { list: Complaint[]; actor?: string; mode: Mode }) {
  const [q, setQ] = useState('');
  const [bucket, setBucket] = useState<Bucket>('all');
  const [group, setGroup] = useState<'none' | 'property' | 'resident'>('none');
  const [open, setOpen] = useState<string | null>(null);
  const counts = useMemo(() => { const m: Record<string, number> = { all: list.length }; list.forEach((c) => { const b = bucketOf(c); m[b] = (m[b] ?? 0) + 1; }); return m; }, [list]);
  const shown = useMemo(() => searchComplaints(list, q).filter((c) => bucket === 'all' || bucketOf(c) === bucket)
    .sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority]) * (bucketOf(a) === 'done' || bucketOf(b) === 'done' ? 0 : 1) || b.createdAt.localeCompare(a.createdAt)), [list, q, bucket]);
  const groups = useMemo(() => {
    if (group === 'none') return [['', shown] as const];
    const m = new Map<string, Complaint[]>();
    shown.forEach((c) => { const k = group === 'property' ? c.propertyName : c.residentName; m.set(k, [...(m.get(k) ?? []), c]); });
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [shown, group]);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[160px] flex-1"><Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, room, resident, technician…" className="w-full rounded-lg border border-violet-200 bg-white py-1.5 pl-8 pr-2 text-xs text-slate-900" aria-label="Search complaints" /></label>
        {mode !== 'resident' && (
          <select aria-label="Group by" value={group} onChange={(e) => setGroup(e.target.value as typeof group)} className="rounded-lg border border-violet-200 bg-white px-2 py-1.5 text-xs text-slate-900">
            <option value="none">No grouping</option><option value="property">By property</option><option value="resident">By resident</option>
          </select>)}
      </div>
      <div className="flex gap-1 overflow-x-auto pb-0.5" role="tablist" aria-label="Complaint status">
        {BUCKETS.map((b) => (
          <button key={b.key} role="tab" aria-selected={bucket === b.key} onClick={() => setBucket(b.key)}
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${bucket === b.key ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white' : 'bg-white text-slate-700 ring-1 ring-violet-200 hover:bg-violet-50'}`}>
            {b.label} <span className="opacity-75">{counts[b.key] ?? 0}</span></button>))}
      </div>
      {shown.length === 0 && <p className="rounded-xl border border-dashed border-violet-200 bg-white p-5 text-center text-xs text-slate-600">{list.length ? 'No complaints match.' : 'No complaints yet.'}</p>}
      {groups.map(([name, items]) => (
        <section key={name || 'all'} className="space-y-1.5">
          {name && <h3 className="flex items-center justify-between pt-1 text-xs font-extrabold text-slate-800">{name}<span className="text-[10px] font-semibold text-slate-500">{items.length} · {items.filter((c) => bucketOf(c) !== 'done').length} open</span></h3>}
          {items.map((c) => <Card key={c.id} c={c} mode={mode} open={open === c.id} onToggle={() => setOpen(open === c.id ? null : c.id)} />)}
        </section>
      ))}
    </div>
  );
}
export type { ComplaintStatus };
