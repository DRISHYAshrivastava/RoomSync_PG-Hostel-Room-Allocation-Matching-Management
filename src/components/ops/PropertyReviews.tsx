'use client';

import React from 'react';
import { Star, UserRound } from 'lucide-react';
import type { Property, Review } from '@/types';
import { reviewStats } from '@/lib/reviews';

const Bar = ({ label, v }: { label: string; v: number }) => (
  <div className="text-[10px] text-slate-600"><div className="flex justify-between"><span>{label}</span><b className="text-slate-800">{v || '–'}</b></div>
    <div className="h-1 rounded-full bg-violet-100"><div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-violet-500" style={{ width: `${(v / 5) * 100}%` }} /></div></div>
);

/** Reviews of ONE property with averages from the actual records. Reads only fields the store already redacted. */
export function PropertyReviewCard({ property, reviews }: { property?: Pick<Property, 'name'>; reviews: Review[] }) {
  const s = reviewStats(reviews);
  return (
    <section className="rounded-xl border border-violet-200 bg-white p-3 text-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {property && <h3 className="text-sm font-extrabold text-slate-900">{property.name}</h3>}
        <span className="flex items-center gap-1 text-sm font-black text-amber-700"><Star className="h-4 w-4 fill-amber-400 text-amber-500" />{s.count ? s.rating : '–'}<span className="text-[11px] font-semibold text-slate-500">from {s.count} review{s.count === 1 ? '' : 's'}</span></span>
      </div>
      {s.count > 0 && <div className="mt-2 grid grid-cols-3 gap-3"><Bar label="Cleanliness" v={s.cleanliness} /><Bar label="Food" v={s.food} /><Bar label="Safety" v={s.safety} /></div>}
      <ul className="mt-2 space-y-1.5">
        {reviews.filter((r) => !r.archived).map((r) => (
          <li key={r.id} className="flex gap-2 rounded-lg bg-violet-50/60 p-2 text-xs">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-200 text-violet-700" aria-hidden><UserRound className="h-3.5 w-3.5" /></span>
            <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><b className="truncate text-slate-900">{r.anonymous ? 'Anonymous resident' : r.tenantName}</b><span className="shrink-0 font-bold text-amber-700">{r.rating}/5</span></span>
              <span className="block text-slate-700">{r.text}</span></span>
          </li>))}
        {s.count === 0 && <li className="text-xs text-slate-600">No reviews yet.</li>}
      </ul>
    </section>
  );
}
