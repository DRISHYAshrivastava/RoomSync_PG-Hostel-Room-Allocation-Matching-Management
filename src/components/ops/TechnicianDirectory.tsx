'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Wrench, Pencil, Trash2, Check, X, Search } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import CallButton from '@/components/common/CallButton';
import type { Technician } from '@/types';

const DOT: Record<Technician['availability'], string> = { available: 'bg-emerald-500', busy: 'bg-amber-400', 'off-duty': 'bg-slate-400' };
const field = 'w-full rounded-lg border border-violet-200 bg-white px-2 py-1.5 text-xs text-slate-900';
const SKILLS = ['Electrician', 'Plumber', 'Carpenter', 'Wi-Fi and network', 'Cleaner', 'Cook', 'Security guard', 'Pest control'];

/** Staff & technicians. Owner and manager can add, edit name / number / skill / availability, and remove people. */
export default function TechnicianDirectory({ propertyIds }: { propertyIds?: string[] }) {
  const { technicians, properties, complaints, currentAccount, addTechnician, updateTechnician, removeTechnician } = useApp();
  const mine = properties.filter((p) => (currentAccount?.role === 'owner' ? p.ownerId === currentAccount.id : (currentAccount?.propertyIds ?? []).includes(p.id)));
  const [form, setForm] = useState({ name: '', skill: '', phone: '', propertyId: propertyIds?.[0] ?? mine[0]?.id ?? '' });
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: '', skill: '', phone: '' });
  const [confirm, setConfirm] = useState<string | null>(null);
  const list = useMemo(() => technicians.filter((t) => t.active && (!propertyIds || t.propertyIds.some((id) => propertyIds.includes(id)))
    && (!q.trim() || `${t.name} ${t.skill} ${t.phone}`.toLowerCase().includes(q.trim().toLowerCase()))), [technicians, propertyIds, q]);
  const nameOf = (id: string) => properties.find((p) => p.id === id)?.name ?? '';
  const openJobs = (id: string) => complaints.filter((c) => c.technicianId === id && !['resolved', 'confirmed', 'closed'].includes(c.status)).length;

  return (
    <section className="space-y-2" aria-label="Staff and technicians">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><Wrench className="h-4 w-4 text-violet-600" />Staff & technicians <span className="text-xs font-semibold text-slate-500">{list.length}</span></h2>
        <div className="flex items-center gap-2">
          <label className="relative"><Search className="pointer-events-none absolute left-2 top-2 h-3 w-3 text-slate-400" /><input aria-label="Search staff" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className="w-32 rounded-lg border border-violet-200 bg-white py-1 pl-6 pr-2 text-xs text-slate-900" /></label>
          <button onClick={() => setAdding(!adding)} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600"><Plus className="h-3 w-3" />Add staff</button>
        </div>
      </div>
      {adding && (
        <form onSubmit={(e) => { e.preventDefault(); const r = addTechnician({ name: form.name, skill: form.skill, phone: form.phone, propertyIds: form.propertyId ? [form.propertyId] : [] }); if (r.ok) { setForm({ ...form, name: '', skill: '', phone: '' }); setAdding(false); } }}
          className="grid gap-1.5 rounded-xl border border-violet-200 bg-white p-2.5 sm:grid-cols-5">
          <input aria-label="Name" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={field} />
          <input aria-label="Skill or role" list="staff-skills" placeholder="Skill / role" value={form.skill} onChange={(e) => setForm({ ...form, skill: e.target.value })} className={field} />
          <datalist id="staff-skills">{SKILLS.map((s) => <option key={s} value={s} />)}</datalist>
          <input aria-label="Phone" placeholder="Phone number" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={field} />
          <select aria-label="Property" value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} className={field}>{mine.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <button className="btn-mini justify-center bg-violet-600">Save</button>
        </form>
      )}
      <ul className="grid gap-1.5 md:grid-cols-2">
        {list.map((t) => (
          <li key={t.id} className="rounded-xl border border-violet-200 bg-white px-2.5 py-2">
            {edit === t.id ? (
              <form onSubmit={(e) => { e.preventDefault(); const r = updateTechnician(t.id, { name: draft.name, skill: draft.skill, phone: draft.phone }); if (r.ok) setEdit(null); }} className="grid gap-1.5 sm:grid-cols-[1fr_1fr_1fr_auto]">
                <input aria-label="Name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={field} />
                <input aria-label="Skill" value={draft.skill} onChange={(e) => setDraft({ ...draft, skill: e.target.value })} className={field} />
                <input aria-label="Phone" value={draft.phone} inputMode="tel" onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className={field} />
                <span className="flex gap-1"><button className="btn-mini bg-emerald-600" aria-label="Save"><Check className="h-3 w-3" /></button><button type="button" onClick={() => setEdit(null)} className="btn-mini bg-slate-500" aria-label="Cancel"><X className="h-3 w-3" /></button></span>
              </form>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[t.availability]}`} aria-hidden />
                <span className="min-w-0 flex-1 text-xs"><b className="block truncate text-slate-900">{t.name}</b>
                  <span className="block truncate text-slate-600">{t.skill} · {t.phone}</span>
                  <span className="block truncate text-[10px] text-slate-500">{t.propertyIds.map(nameOf).filter(Boolean).join(', ')}{openJobs(t.id) ? ` · ${openJobs(t.id)} open job${openJobs(t.id) === 1 ? '' : 's'}` : ''}</span></span>
                <select aria-label={`${t.name} availability`} value={t.availability} onChange={(e) => updateTechnician(t.id, { availability: e.target.value as Technician['availability'] })} className="rounded-md border border-violet-200 bg-white px-1 py-0.5 text-[10px] text-slate-800">
                  <option value="available">Available</option><option value="busy">Busy</option><option value="off-duty">Off duty</option></select>
                <CallButton label="Call" phone={t.phone} name={t.name} compact />
                <button onClick={() => { setEdit(t.id); setDraft({ name: t.name, skill: t.skill, phone: t.phone }); }} aria-label={`Edit ${t.name}`} className="rounded-lg p-1.5 text-violet-700 hover:bg-violet-100"><Pencil className="h-3.5 w-3.5" /></button>
                {confirm === t.id
                  ? <span className="flex items-center gap-1 text-[10px] font-bold text-rose-700">Remove?<button onClick={() => { removeTechnician(t.id); setConfirm(null); }} className="btn-mini bg-rose-600">Yes</button><button onClick={() => setConfirm(null)} className="btn-mini bg-slate-500">No</button></span>
                  : <button onClick={() => setConfirm(t.id)} aria-label={`Remove ${t.name}`} className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>}
              </div>)}
          </li>))}
        {list.length === 0 && <li className="text-xs text-slate-600">{q ? 'No staff match.' : 'No staff yet. Add a technician to start assigning visits.'}</li>}
      </ul>
    </section>
  );
}
