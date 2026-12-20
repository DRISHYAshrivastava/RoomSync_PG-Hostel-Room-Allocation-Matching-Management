'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Star, UtensilsCrossed, Leaf, Drumstick, Ban, Clock, IndianRupee } from 'lucide-react';
import type { MessMenu, MessReview, Property } from '@/types';
import { useApp } from '@/context/AppContext';
import { DAY_KEYS, DAY_LABEL, MEAL_LABEL, MEAL_SLOTS, FOOD_TONE_CLASS, foodBadge, summarizeReviews, todayKey, reviewScore } from '@/lib/mess';
import { fmtDate } from '@/lib/workspace';
import { formatINR } from '@/lib/utils';

/** The look of everything about food: orange, so it stands apart from the violet RoomSync screens. */
export const messCard = 'rounded-2xl border border-orange-200 bg-orange-50/70 p-4 sm:p-5';
export const messBtn = 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2 text-xs font-bold text-white shadow hover:opacity-95 disabled:opacity-60';
export const messBtnGhost = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-bold text-orange-800 hover:bg-orange-50 disabled:opacity-60';

export function FoodChip({ property, className = '' }: { property: Pick<Property, 'mealsIncluded' | 'foodOptions'>; className?: string }) {
  const b = foodBadge(property);
  const Icon = b.tone === 'veg' ? Leaf : b.tone === 'nonveg' ? Drumstick : b.tone === 'both' ? UtensilsCrossed : Ban;
  return <span title={b.detail} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${FOOD_TONE_CLASS[b.tone]} ${className}`}><Icon className="h-3 w-3" />{b.label}</span>;
}

export function Stars({ value, size = 'h-4 w-4' }: { value: number; size?: string }) {
  return <span className="inline-flex" aria-label={`${value} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`${size} ${n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />)}</span>;
}

function StarInput({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs font-bold text-slate-700">{label}</span>
      <span className="inline-flex" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)} className="p-0.5">
            <Star className={`h-6 w-6 ${n <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300 hover:text-amber-300'}`} />
          </button>
        ))}
      </span>
    </div>
  );
}

export function MessMenuView({ menu }: { menu?: MessMenu }) {
  const [day, setDay] = useState(todayKey());
  if (!menu) return <p className="text-xs text-slate-600">The menu has not been uploaded yet.</p>;
  const slots = MEAL_SLOTS.filter((m) => DAY_KEYS.some((d) => menu.days[d]?.[m]));
  const today = todayKey();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Day of the week">
        {DAY_KEYS.map((d) => (
          <button key={d} role="tab" aria-selected={day === d} onClick={() => setDay(d)} className={`rounded-full border px-3 py-1 text-[11px] font-bold ${day === d ? 'border-orange-500 bg-orange-500 text-white' : 'border-orange-200 bg-white text-orange-800 hover:bg-orange-100'}`}>
            {DAY_LABEL[d].slice(0, 3)}{d === today ? ' · Today' : ''}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {slots.map((m) => (
          <div key={m} className="rounded-xl border border-orange-200 bg-white p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-orange-700">{MEAL_LABEL[m]}</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{menu.days[day]?.[m] || <span className="font-normal text-slate-500">Not served</span>}</p>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-slate-600">Updated {fmtDate(menu.updatedAt)} by {menu.updatedByName}.</p>
    </div>
  );
}

export function ReviewSummaryBar({ reviews }: { reviews: MessReview[] }) {
  const s = summarizeReviews(reviews);
  if (!s.count) return <p className="text-xs text-slate-600">No mess reviews yet. Residents of this property can rate the food.</p>;
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <div className="flex items-center gap-2"><span className="text-3xl font-black text-orange-700">{s.overall.toFixed(1)}</span><div><Stars value={s.overall} /><p className="text-[11px] text-slate-600">{s.count} resident review{s.count === 1 ? '' : 's'}</p></div></div>
      <div className="grid grid-cols-3 gap-4 text-center text-[11px] text-slate-700">
        {([['Taste', s.taste], ['Hygiene', s.hygiene], ['Quantity', s.quantity]] as const).map(([k, v]) => <div key={k}><p className="text-sm font-extrabold text-slate-900">{v.toFixed(1)}</p>{k}</div>)}
      </div>
    </div>
  );
}

export function ReviewList({ reviews }: { reviews: MessReview[] }) {
  const sorted = [...reviews].sort((a, b) => (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt));
  if (!sorted.length) return null;
  return (
    <ul className="space-y-2">
      {sorted.map((r) => (
        <li key={r.id} className="rounded-xl border border-orange-200 bg-white p-3">
          <div className="flex items-center justify-between gap-2"><span className="text-xs font-extrabold text-slate-900">{r.authorName} <span className="font-semibold text-orange-700">· Resident</span></span><span className="text-[11px] text-slate-500">{fmtDate(r.updatedAt ?? r.createdAt)}</span></div>
          <div className="mt-1 flex items-center gap-2"><Stars value={reviewScore(r)} size="h-3.5 w-3.5" /><span className="text-[11px] text-slate-600">Taste {r.taste} · Hygiene {r.hygiene} · Quantity {r.quantity}</span></div>
          {r.comment && <p className="mt-1.5 text-sm text-slate-800">{r.comment}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Only a current resident of the property sees this. Submitting again updates their review. */
export function MessReviewForm({ propertyId, existing }: { propertyId: string; existing?: MessReview }) {
  const { addMessReview } = useApp();
  const [taste, setTaste] = useState(existing?.taste ?? 0);
  const [hygiene, setHygiene] = useState(existing?.hygiene ?? 0);
  const [quantity, setQuantity] = useState(existing?.quantity ?? 0);
  const [comment, setComment] = useState(existing?.comment ?? '');
  const ready = taste > 0 && hygiene > 0 && quantity > 0;
  return (
    <div className="space-y-3 rounded-xl border border-orange-300 bg-white p-4">
      <p className="text-sm font-extrabold text-slate-900">{existing ? 'Update your mess review' : 'Review the mess'}</p>
      <StarInput label="Taste" value={taste} onChange={setTaste} />
      <StarInput label="Hygiene" value={hygiene} onChange={setHygiene} />
      <StarInput label="Quantity" value={quantity} onChange={setQuantity} />
      <textarea className="w-full rounded-xl border border-orange-200 px-3 py-2 text-sm placeholder:text-slate-500 focus:border-orange-500 focus:outline-none" rows={3} maxLength={400} placeholder="What is the food like? (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
      <button disabled={!ready} onClick={() => addMessReview(propertyId, { taste, hygiene, quantity, comment })} className={messBtn}>{existing ? 'Update review' : 'Post review'}</button>
      {!ready && <p className="text-[11px] text-slate-600">Give a star rating for taste, hygiene and quantity to post.</p>}
    </div>
  );
}

/** Everything a tenant wants to know about food at one property. Shown while exploring a property and in the resident's Mess page. */
export default function MessPanel({ property, showReviewForm = true, compactHeader = false }: { property: Property; showReviewForm?: boolean; compactHeader?: boolean }) {
  const { messMenus, messReviews, residents, currentAccount } = useApp();
  const b = foodBadge(property);
  const menu = messMenus.find((m) => m.propertyId === property.id);
  const reviews = messReviews.filter((r) => r.propertyId === property.id);
  const mine = reviews.find((r) => currentAccount && r.tenantId === currentAccount.id);
  const staysHere = !!currentAccount && residents.some((r) => r.tenantId === currentAccount.id && r.propertyId === property.id);
  return (
    <section id="mess" className={`${messCard} space-y-4`}>
      {!compactHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-black text-orange-900"><UtensilsCrossed className="h-5 w-5" />Mess &amp; Food</h2>
          <FoodChip property={property} />
        </div>
      )}
      <p className="text-sm text-slate-800">{b.detail}</p>
      {b.mess ? (
        <>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-700">
            <span>Meals: <b>{(property.mess?.meals ?? ['breakfast', 'lunch', 'dinner']).map((m) => MEAL_LABEL[m]).join(', ')}</b></span>
            {property.mess?.monthlyCharge ? <span className="inline-flex items-center gap-1"><IndianRupee className="h-3 w-3" />Mess charge: <b>{formatINR(property.mess.monthlyCharge)}/month</b></span> : <span>Included in the rent</span>}
            {property.mess?.timings && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{property.mess.timings}</span>}
          </div>
          {property.mess?.note && <p className="text-xs italic text-slate-700">{property.mess.note}</p>}
          <div><h3 className="mb-2 text-sm font-extrabold text-orange-900">Weekly menu</h3><MessMenuView menu={menu} /></div>
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-orange-900">What residents say</h3>
            <ReviewSummaryBar reviews={reviews} />
            <ReviewList reviews={reviews} />
            {showReviewForm && staysHere && <MessReviewForm key={mine?.id ?? 'new'} propertyId={property.id} existing={mine} />}
            {showReviewForm && !staysHere && <p className="text-[11px] text-slate-600">Only people who stay here can review the mess.</p>}
          </div>
        </>
      ) : (
        <p className="rounded-xl border border-dashed border-orange-300 bg-white p-3 text-xs text-slate-700">If you move in here you will need to arrange your own meals.</p>
      )}
    </section>
  );
}

export const messLink = (id: string) => <Link href={`/tenant/rooms/${id}#mess`} className="text-xs font-bold text-orange-800 underline">See menu &amp; reviews</Link>;
