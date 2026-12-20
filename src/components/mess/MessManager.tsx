'use client';

import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import type { MealSlot, MessMenu, Property } from '@/types';
import { useApp } from '@/context/AppContext';
import { DAY_KEYS, DAY_LABEL, DEFAULT_MEALS, MEAL_LABEL, MEAL_SLOTS, defaultMenuFor, emptyMenu } from '@/lib/mess';
import { fmtDate } from '@/lib/workspace';
import { Field, inputCls } from '@/components/workspace/ui';
import { FoodChip, ReviewList, ReviewSummaryBar, messBtn, messBtnGhost, messCard } from './Mess';

const FOOD_CHOICES: { value: Property['foodOptions']; label: string; hint: string }[] = [
  { value: 'vegetarian', label: 'Pure veg', hint: 'Only vegetarian food' },
  { value: 'both-allowed', label: 'Veg & non-veg', hint: 'Both are served' },
  { value: 'non-vegetarian', label: 'Non-veg', hint: 'Non-vegetarian food' },
];

/** The hostel's own mess page: whether there is a mess, what it serves, and the weekly menu. Used by owners and managers. */
export default function MessManager({ property }: { property: Property }) {
  const { saveMess, messMenus, messReviews } = useApp();
  const current = messMenus.find((m) => m.propertyId === property.id);
  const reviews = messReviews.filter((r) => r.propertyId === property.id);
  const [mess, setMess] = useState(property.mealsIncluded);
  const [food, setFood] = useState<Property['foodOptions']>(property.foodOptions === 'self-cooking' ? 'vegetarian' : property.foodOptions);
  const [noMessFood, setNoMessFood] = useState<Property['foodOptions']>(property.mealsIncluded ? 'self-cooking' : property.foodOptions);
  const [meals, setMeals] = useState<MealSlot[]>(property.mess?.meals ?? DEFAULT_MEALS);
  const [charge, setCharge] = useState(property.mess?.monthlyCharge ? String(property.mess.monthlyCharge) : '');
  const [timings, setTimings] = useState(property.mess?.timings ?? '');
  const [note, setNote] = useState(property.mess?.note ?? '');
  const [days, setDays] = useState<MessMenu['days']>(() => structuredClone((current ?? emptyMenu(property.id)).days));

  const setCell = (d: (typeof DAY_KEYS)[number], m: MealSlot, v: string) => setDays((x) => ({ ...x, [d]: { ...x[d], [m]: v } }));
  const toggleMeal = (m: MealSlot) => setMeals((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]));
  const foodForMenu = mess ? food : noMessFood;
  const save = () => saveMess(property.id, {
    mealsIncluded: mess, foodOptions: foodForMenu,
    mess: mess ? { meals, monthlyCharge: charge ? Number(charge) : undefined, timings, note } : undefined,
    menu: mess ? days : undefined,
  });

  return (
    <div className="space-y-5">
      <div className={`${messCard} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-black text-orange-900"><UtensilsCrossed className="h-5 w-5" />Mess &amp; food at {property.name}</h2>
          <FoodChip property={{ mealsIncluded: mess, foodOptions: foodForMenu }} />
        </div>
        <p className="text-xs text-slate-700">Tenants see this while searching for a PG and while exploring this property. Update it whenever the menu changes: your residents are notified.</p>

        <div role="radiogroup" aria-label="Does this property have a mess" className="grid gap-2 sm:grid-cols-2">
          {([[true, 'Mess is provided', 'Residents get meals at the property'], [false, 'No food provided', 'Residents arrange their own food']] as const).map(([v, t, h]) => (
            <button key={String(v)} type="button" role="radio" aria-checked={mess === v} onClick={() => setMess(v)} className={`rounded-xl border-2 p-3 text-left ${mess === v ? 'border-orange-500 bg-white shadow' : 'border-orange-200 bg-white/60 hover:border-orange-300'}`}>
              <p className="text-sm font-extrabold text-slate-900">{t}</p><p className="text-[11px] text-slate-600">{h}</p>
            </button>
          ))}
        </div>

        {mess ? (
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-xs font-bold text-slate-800">What food does the mess serve?</p>
              <div role="radiogroup" aria-label="Food type" className="grid gap-2 sm:grid-cols-3">
                {FOOD_CHOICES.map((c) => (
                  <button key={c.value} type="button" role="radio" aria-checked={food === c.value} onClick={() => setFood(c.value)} className={`rounded-xl border-2 p-2.5 text-left ${food === c.value ? 'border-orange-500 bg-white shadow' : 'border-orange-200 bg-white/60 hover:border-orange-300'}`}>
                    <p className="text-sm font-extrabold text-slate-900">{c.label}</p><p className="text-[11px] text-slate-600">{c.hint}</p>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-bold text-slate-800">Meals served</p>
              <div className="flex flex-wrap gap-2">{MEAL_SLOTS.map((m) => <label key={m} className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${meals.includes(m) ? 'border-orange-500 bg-orange-500 text-white' : 'border-orange-200 bg-white text-orange-800'}`}><input type="checkbox" className="sr-only" checked={meals.includes(m)} onChange={() => toggleMeal(m)} />{MEAL_LABEL[m]}</label>)}</div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Monthly mess charge (₹)" hint="Leave empty if included in the rent."><input className={inputCls} inputMode="numeric" value={charge} onChange={(e) => setCharge(e.target.value.replace(/\D/g, ''))} /></Field>
              <Field label="Meal timings"><input className={inputCls} value={timings} onChange={(e) => setTimings(e.target.value)} placeholder="e.g. 8 to 9:30, 1 to 2:30, 8 to 9:30" /></Field>
              <Field label="Note for tenants"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Sunday dinner is a special thali" /></Field>
            </div>
          </div>
        ) : (
          <Field label="Cooking on the premises" hint="Shown to tenants next to “No food provided”."><select className={inputCls} value={noMessFood} onChange={(e) => setNoMessFood(e.target.value as Property['foodOptions'])}><option value="self-cooking">Residents can cook for themselves</option><option value="vegetarian">Vegetarian-only property</option><option value="both-allowed">Veg and non-veg allowed</option><option value="non-vegetarian">Non-veg allowed</option></select></Field>
        )}
      </div>

      {mess && (
        <div className={`${messCard} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h3 className="text-base font-black text-orange-900">Weekly menu</h3><p className="text-[11px] text-slate-600">{current ? `Last updated ${fmtDate(current.updatedAt)} by ${current.updatedByName}.` : 'No menu uploaded yet.'}</p></div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={messBtnGhost} onClick={() => setDays((x) => Object.fromEntries(DAY_KEYS.map((d) => [d, { ...x.mon }])) as MessMenu['days'])}>Copy Monday to all days</button>
              <button type="button" className={messBtnGhost} onClick={() => setDays(defaultMenuFor(property.id, food, meals).days)}>Fill sample menu</button>
              <button type="button" className={messBtnGhost} onClick={() => setDays(emptyMenu(property.id).days)}>Clear</button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-orange-200 bg-white">
            <table className="w-full min-w-[720px] text-xs">
              <thead className="bg-orange-100 text-left text-orange-900"><tr><th className="px-3 py-2">Day</th>{MEAL_SLOTS.filter((m) => meals.includes(m)).map((m) => <th key={m} className="px-3 py-2">{MEAL_LABEL[m]}</th>)}</tr></thead>
              <tbody>
                {DAY_KEYS.map((d) => (
                  <tr key={d} className="border-t border-orange-100">
                    <td className="px-3 py-1.5 font-bold text-slate-900">{DAY_LABEL[d]}</td>
                    {MEAL_SLOTS.filter((m) => meals.includes(m)).map((m) => <td key={m} className="px-2 py-1"><input aria-label={`${DAY_LABEL[d]} ${MEAL_LABEL[m]}`} className="w-full rounded-lg border border-orange-200 px-2 py-1.5 text-xs placeholder:text-slate-400 focus:border-orange-500 focus:outline-none" maxLength={120} value={days[d]?.[m] ?? ''} onChange={(e) => setCell(d, m, e.target.value)} placeholder="Add item" /></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-end"><button onClick={save} className={`${messBtn} px-6 py-2.5 text-sm`}>Save mess details</button></div>

      {mess && (
        <div className={`${messCard} space-y-3`}>
          <h3 className="text-base font-black text-orange-900">Resident reviews of the mess</h3>
          <ReviewSummaryBar reviews={reviews} />
          <ReviewList reviews={reviews} />
        </div>
      )}
    </div>
  );
}
