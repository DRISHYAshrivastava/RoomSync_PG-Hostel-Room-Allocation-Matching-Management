'use client';

import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import ResidentNav from '@/components/ops/ResidentNav';
import NotResident from '@/components/ops/NotResident';
import PhotoPicker from '@/components/common/PhotoPicker';

function Stars({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-slate-700">{label}</span>
      <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => (
        <button type="button" key={n} onClick={() => onChange(n)} aria-label={`${n} stars`}>
          <Star className={`w-5 h-5 ${n <= value ? 'fill-amber-400 text-amber-700' : 'text-slate-700'}`} />
        </button>))}</div>
    </div>
  );
}

export default function ResidentReview() {
  const { residents, properties, reviews, currentAccount, addReview } = useApp();
  const me = residents.find((r) => r.tenantId === currentAccount?.id);
  const prop = properties.find((p) => p.id === me?.propertyId);
  const existing = reviews.find((r) => r.tenantId === me?.tenantId && r.propertyId === me?.propertyId);
  const [overall, setOverall] = useState(existing?.rating || 4);
  const [clean, setClean] = useState(existing?.cleanliness || 4);
  const [food, setFood] = useState(existing?.food || 4);
  const [safety, setSafety] = useState(existing?.safety || 4);
  const [text, setText] = useState(existing?.text || '');
  const [photos, setPhotos] = useState<string[]>(existing?.photos || []);

  if (!me || !prop) return (<div><ResidentNav /><NotResident /></div>);
  const all = reviews.filter((r) => r.propertyId === prop.id);

  return (
    <div className="space-y-5 pb-16">
      <ResidentNav />
      <h1 className="text-2xl font-black text-slate-900">Review {prop.name}</h1>
      <p className="text-sm text-slate-600 -mt-3">Only people who actually live here can review, so future tenants can trust it.</p>

      <form onSubmit={(e) => { e.preventDefault(); addReview({ propertyId: prop.id, tenantId: me.tenantId!, tenantName: 'Verified resident', rating: overall, cleanliness: clean, food, safety, text: text.trim(), photos }); }}
        className="bg-white border border-violet-200 rounded-2xl p-5 space-y-3 max-w-2xl">
        <Stars label="Overall" value={overall} onChange={setOverall} />
        <Stars label="Cleanliness & hygiene" value={clean} onChange={setClean} />
        <Stars label="Food quality" value={food} onChange={setFood} />
        <Stars label="Safety" value={safety} onChange={setSafety} />
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="What should future tenants know?" className="w-full border border-violet-300 rounded-lg px-3 py-2 text-sm" required />
        <div><p className="text-xs font-bold text-slate-600 mb-1">Add photos of the room, food or common areas</p><PhotoPicker photos={photos} onChange={setPhotos} /></div>
        <button className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 text-white text-xs font-bold">{existing ? 'Update my review' : 'Publish review'}</button>
      </form>

      <h2 className="font-extrabold text-slate-900">What residents say ({all.length})</h2>
      <div className="grid md:grid-cols-2 gap-3">
        {all.map((r) => (
          <div key={r.id} className="bg-white border border-violet-200 rounded-2xl p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between"><b>{r.tenantId === me.tenantId ? 'You' : r.tenantName}</b><span className="flex items-center gap-1 text-amber-700 font-bold"><Star className="w-4 h-4 fill-amber-400 text-amber-700" />{r.rating}</span></div>
            <p className="text-xs text-slate-600">{r.text}</p>
            {r.photos.length > 0 && <div className="flex gap-2">{r.photos.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={p} alt="Resident photo" className="w-16 h-16 rounded-lg object-cover" />))}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
