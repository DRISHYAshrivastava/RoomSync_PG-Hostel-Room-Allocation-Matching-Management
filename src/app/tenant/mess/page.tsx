'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { UtensilsCrossed } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { MEAL_LABEL, MEAL_SLOTS, foodBadge, summarizeReviews, todayKey, type FoodTone } from '@/lib/mess';
import { formatINR } from '@/lib/utils';
import { FoodChip, messBtn, messCard } from '@/components/mess/Mess';

const FILTERS: { key: 'all' | FoodTone; label: string }[] = [
  { key: 'all', label: 'All' }, { key: 'veg', label: 'Pure veg mess' }, { key: 'both', label: 'Veg & non-veg mess' }, { key: 'nonveg', label: 'Non-veg mess' }, { key: 'none', label: 'No mess' },
];

/** Search by food: every listed PG with what its mess serves, today's menu and resident ratings. */
export default function MessExplorer() {
  const { properties, messMenus, messReviews } = useApp();
  const [filter, setFilter] = useState<'all' | FoodTone>('all');
  const day = todayKey();
  const rows = properties
    .map((p) => ({ p, b: foodBadge(p), r: summarizeReviews(messReviews.filter((x) => x.propertyId === p.id)), menu: messMenus.find((m) => m.propertyId === p.id) }))
    .filter((x) => filter === 'all' || x.b.tone === filter)
    .sort((a, b) => Number(b.b.mess) - Number(a.b.mess) || b.r.overall - a.r.overall || a.p.name.localeCompare(b.p.name));
  return (
    <div className="space-y-5 pb-16">
      <div><h1 className="flex items-center gap-2 text-2xl font-black text-orange-900"><UtensilsCrossed className="h-6 w-6" />Mess &amp; Food</h1><p className="text-sm text-slate-600">Food matters when you pick a PG. See which ones have a mess, whether it is veg or non-veg, today&apos;s menu and what residents say.</p></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by food">
        {FILTERS.map((f) => <button key={f.key} onClick={() => setFilter(f.key)} aria-pressed={filter === f.key} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${filter === f.key ? 'border-orange-500 bg-orange-500 text-white' : 'border-orange-200 bg-white text-orange-800 hover:bg-orange-100'}`}>{f.label}</button>)}
      </div>
      {rows.length === 0 && <div className={messCard}>No PGs match this food filter.</div>}
      <div className="grid gap-4 md:grid-cols-2">
        {rows.map(({ p, b, r, menu }) => (
          <article key={p.id} className={`${messCard} space-y-2`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><h2 className="text-base font-black text-slate-900">{p.name}</h2><p className="text-xs text-slate-600">{p.locality} · from {formatINR(p.monthlyRent)}/month</p></div>
              <FoodChip property={p} />
            </div>
            {b.mess && menu ? (
              <div className="grid grid-cols-2 gap-2">{MEAL_SLOTS.filter((m) => menu.days[day]?.[m]).map((m) => <div key={m} className="rounded-lg bg-white p-2"><p className="text-[10px] font-extrabold uppercase text-orange-700">{MEAL_LABEL[m]} today</p><p className="text-xs font-semibold text-slate-900">{menu.days[day][m]}</p></div>)}</div>
            ) : <p className="text-xs text-slate-700">{b.detail}</p>}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs font-bold text-orange-800">{r.count > 0 ? `★ ${r.overall.toFixed(1)} · ${r.count} resident review${r.count === 1 ? '' : 's'}` : b.mess ? 'No reviews yet' : ''}</span>
              <Link href={`/tenant/rooms/${p.id}#mess`} className={messBtn}>{b.mess ? 'Menu & reviews' : 'View property'}</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
