'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import ResidentNav from '@/components/ops/ResidentNav';
import NotResident from '@/components/ops/NotResident';
import StatusBadge from '@/components/ops/StatusBadge';
import PhotoPicker from '@/components/common/PhotoPicker';
import { CheckCircle2, RotateCcw } from 'lucide-react';

const CATS = ['Electrical', 'Plumbing', 'Internet', 'Cleanliness', 'Food & Mess', 'Safety & Security', 'Noise / Roommate', 'Other'];

export default function ResidentComplaints() {
  const { residents, complaints, currentAccount, addComplaint, updateComplaint, properties } = useApp();
  const me = residents.find((r) => r.tenantId === currentAccount?.id);
  const prop = properties.find((p) => p.id === me?.propertyId);
  const [cat, setCat] = useState(CATS[0]);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [photos, setPhotos] = useState<string[]>([]);

  if (!me || !prop) return (<div><ResidentNav /><NotResident /></div>);
  const mine = complaints.filter((c) => c.tenantId === me.tenantId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addComplaint({ propertyId: prop.id, propertyName: prop.name, tenantId: me.tenantId!, residentName: me.name, category: cat, title: title.trim(), description: desc.trim(), photos, priority });
    setTitle(''); setDesc(''); setPhotos([]); setPriority('medium');
  };

  return (
    <div className="space-y-5 pb-16">
      <ResidentNav />
      <h1 className="text-2xl font-black text-slate-900">Complaints</h1>
      <p className="text-sm text-slate-600 -mt-3">Private to you, your manager and your owner. Track every update, then confirm when it is fixed.</p>

      <form onSubmit={submit} className="bg-white border border-violet-200 rounded-2xl p-5 space-y-3">
        <h2 className="font-extrabold text-slate-900">Raise a new complaint</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="border border-violet-300 rounded-lg px-3 py-2 text-sm">{CATS.map((c) => <option key={c}>{c}</option>)}</select>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short title (e.g. Fan not working)" className="border border-violet-300 rounded-lg px-3 py-2 text-sm sm:col-span-1" required />
          <select value={priority} onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')} className="border border-violet-300 rounded-lg px-3 py-2 text-sm">
            <option value="low">Low priority</option><option value="medium">Medium priority</option><option value="high">High / urgent</option>
          </select>
        </div>
        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Describe the problem" rows={3} className="w-full border border-violet-300 rounded-lg px-3 py-2 text-sm" />
        <PhotoPicker photos={photos} onChange={setPhotos} />
        <button className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 text-white text-xs font-bold">Submit complaint</button>
      </form>

      <div className="space-y-3">
        {mine.length === 0 && <p className="text-sm text-slate-600">No complaints raised yet.</p>}
        {mine.map((c) => (
          <div key={c.id} className="bg-white border border-violet-200 rounded-2xl p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2"><b className="text-sm">{c.id} · {c.title}</b><StatusBadge value={c.status} /><span className="text-xs text-slate-500">{c.category}</span></div>
            {c.description && <p className="text-xs text-slate-600">{c.description}</p>}
            {c.photos.length > 0 && <div className="flex gap-2">{c.photos.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={p} alt="Evidence" className="w-16 h-16 rounded-lg object-cover" />))}</div>}
            <ol className="text-[11px] text-slate-600 border-l-2 border-violet-200 pl-3 space-y-0.5">
              {c.updates.map((u, i) => <li key={i}><b className="text-slate-700">{u.by}</b> — {u.note}</li>)}
            </ol>
            {c.status === 'resolved' && (
              <div className="flex gap-2 pt-1">
                <button onClick={() => updateComplaint(c.id, { status: 'confirmed' }, 'Resident confirmed the fix', me.name)} className="btn-mini bg-emerald-600"><CheckCircle2 className="w-3 h-3" /> Confirm fixed</button>
                <button onClick={() => updateComplaint(c.id, { status: 'open' }, 'Resident says it is NOT fixed — reopened', me.name)} className="btn-mini bg-rose-600"><RotateCcw className="w-3 h-3" /> Not fixed, reopen</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
