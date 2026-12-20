'use client';

import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useMyStay } from '@/lib/useMyStay';
import ResidentNav from '@/components/ops/ResidentNav';
import NotResident from '@/components/ops/NotResident';
import ComplaintBoard from '@/components/ops/ComplaintBoard';
import PhotoPicker from '@/components/common/PhotoPicker';

const CATS = ['Electrical', 'Plumbing', 'Internet', 'Cleanliness', 'Food & Mess', 'Safety & Security', 'Noise / Roommate', 'Other'];
const field = 'w-full rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-sm text-slate-900';

export default function ResidentComplaints() {
  const { residents, complaints, currentAccount, addComplaint, properties: listed, stayProperties } = useApp();
  const { current: me } = useMyStay();
  const prop = [...listed, ...stayProperties].find((p) => p.id === me?.propertyId);
  const [adding, setAdding] = useState(false);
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
    const r = addComplaint({ propertyId: prop.id, propertyName: prop.name, tenantId: me.tenantId!, residentName: me.name, category: cat, title: title.trim(), description: desc.trim(), photos, priority });
    if (r.ok) { setTitle(''); setDesc(''); setPhotos([]); setPriority('medium'); setAdding(false); }
  };

  return (
    <div className="space-y-3 pb-12">
      <ResidentNav />
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><h1 className="text-xl font-black text-slate-900">My complaints</h1>
          <p className="text-xs text-slate-600">Visible to you, your manager and your owner. Follow each step, then confirm when it is fixed.</p></div>
        <button onClick={() => setAdding(!adding)} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600">{adding ? <><X className="h-3 w-3" />Cancel</> : <><Plus className="h-3 w-3" />New complaint</>}</button>
      </div>
      {adding && (
        <form onSubmit={submit} className="space-y-2 rounded-xl border border-violet-200 bg-white p-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} className={field}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
            <input aria-label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short title (e.g. Fan not working)" className={field} required />
            <select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')} className={field}>
              <option value="low">Low priority</option><option value="medium">Medium priority</option><option value="high">High / urgent</option></select>
          </div>
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Describe the problem" rows={2} className={field} />
          <PhotoPicker photos={photos} onChange={setPhotos} />
          <button className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600">Submit complaint</button>
        </form>
      )}
      <ComplaintBoard list={mine} mode="resident" />
    </div>
  );
}
