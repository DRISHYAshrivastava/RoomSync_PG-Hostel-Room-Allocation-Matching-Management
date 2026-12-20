'use client';

import React from 'react';
import Link from 'next/link';
import { BedDouble, UtensilsCrossed } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { MEAL_LABEL, MEAL_SLOTS, foodBadge, summarizeReviews, todayKey } from '@/lib/mess';
import { FoodChip, messBtn, messBtnGhost, messCard } from './Mess';

/** Shown at the very top when a property is holding a bed for the tenant. */
export function BedOfferBanner() {
  const { bedOffers } = useApp();
  const open = bedOffers.filter((o) => o.status === 'pending');
  if (!open.length) return null;
  const o = open[0];
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-sky-300 bg-sky-50 p-4">
      <p className="flex items-center gap-2 text-sm font-bold text-sky-950"><BedDouble className="h-5 w-5 shrink-0" />{open.length === 1 ? `${o.propertyName} is holding Room ${o.roomNo}, Bed ${o.bedLabel} for you.` : `${open.length} properties are holding beds for you.`} Confirm to take it.</p>
      <Link href="/tenant/bed-offers" className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800">Review bed offer{open.length > 1 ? 's' : ''}</Link>
    </div>
  );
}

/** The orange "Mess & Food" block of the tenant dashboard: today's menu where you live, and mess-friendly places while you search. */
export default function DashboardMess() {
  const { residents, currentAccount, properties, stayProperties, messMenus, messReviews, tenantProfile } = useApp();
  const day = todayKey();
  const stays = residents.filter((r) => r.tenantId === currentAccount?.id);
  const propOf = (id: string) => [...properties, ...stayProperties].find((p) => p.id === id);
  const stayIds = new Set(stays.map((s) => s.propertyId));
  const want = tenantProfile.foodPreference;
  const rating = (id: string) => summarizeReviews(messReviews.filter((r) => r.propertyId === id));
  const suggestions = properties
    .filter((p) => !stayIds.has(p.id) && p.mealsIncluded)
    .sort((a, b) => Number(b.foodOptions === 'vegetarian' && want === 'vegetarian') - Number(a.foodOptions === 'vegetarian' && want === 'vegetarian') || rating(b.id).overall - rating(a.id).overall)
    .slice(0, 3);

  return (
    <section aria-label="Mess and food" className={`${messCard} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-black text-orange-900"><UtensilsCrossed className="h-5 w-5" />Mess &amp; Food</h2>
        <Link href="/tenant/mess" className={messBtnGhost}>Explore all mess menus</Link>
      </div>

      {stays.map((s) => {
        const p = propOf(s.propertyId);
        if (!p) return null;
        const b = foodBadge(p);
        const menu = messMenus.find((m) => m.propertyId === p.id);
        return (
          <div key={s.id} className="rounded-xl border border-orange-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-extrabold text-slate-900">Today at {p.name}</p><FoodChip property={p} /></div>
            {b.mess && menu ? (
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{MEAL_SLOTS.filter((m) => menu.days[day]?.[m]).map((m) => <div key={m} className="rounded-lg bg-orange-50 p-2"><p className="text-[10px] font-extrabold uppercase text-orange-700">{MEAL_LABEL[m]}</p><p className="text-xs font-semibold text-slate-900">{menu.days[day][m]}</p></div>)}</div>
            ) : <p className="mt-1 text-xs text-slate-700">{b.detail}</p>}
            {b.mess && <div className="mt-2 flex flex-wrap gap-2"><Link href="/tenant/resident/mess" className={messBtn}>Rate the mess</Link><Link href="/tenant/resident/mess" className={messBtnGhost}>Full weekly menu</Link></div>}
          </div>
        );
      })}

      {suggestions.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-bold text-slate-800">{stays.length ? 'Other PGs with a mess' : want === 'vegetarian' ? 'PGs with a mess, pure veg first (your food preference)' : 'PGs with a mess'}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {suggestions.map((p) => { const r = rating(p.id); return (
              <Link key={p.id} href={`/tenant/rooms/${p.id}#mess`} className="rounded-xl border border-orange-200 bg-white p-3 hover:border-orange-400">
                <p className="truncate text-sm font-extrabold text-slate-900">{p.name}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5"><FoodChip property={p} />{r.count > 0 && <span className="text-[11px] font-bold text-orange-800">★ {r.overall.toFixed(1)}</span>}</div>
                <p className="mt-1 text-[11px] text-slate-600">See menu &amp; resident reviews</p>
              </Link>); })}
          </div>
        </div>
      )}
    </section>
  );
}
