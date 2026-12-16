'use client';
import { useExplore } from '@/lib/useExplore';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useApp } from '@/context/AppContext';
import { formatINR } from '@/lib/utils';
import { METRICS, MAX_COMPARE, SORTS, scoreProperties, sortScored, type SortKey, type Scored } from '@/lib/compare';
import { Scale, Sparkles, X, Plus, Building, Trophy, Eye, EyeOff, ArrowUpDown, ExternalLink, Check } from 'lucide-react';

const BEST = 'bg-emerald-50 ring-1 ring-inset ring-emerald-300';
const LABEL: Record<string, string> = Object.fromEntries(METRICS.map((m) => [m.key, m.label]));

export default function RoomComparisonPage() {
  const { properties: allProperties, comparePropertyIds, toggleCompareProperty, clearCompare, tenantProfile } = useApp();
  const properties = allProperties;
  const fitting = useExplore(allProperties, tenantProfile);
  const [sort, setSort] = useState<SortKey>('suitable');
  const [diffOnly, setDiffOnly] = useState(false);
  const [picker, setPicker] = useState(false);

  const compared = useMemo(() => properties.filter((p) => comparePropertyIds.includes(p.id)), [properties, comparePropertyIds]);
  const rows = useMemo(() => sortScored(scoreProperties(compared, tenantProfile), sort), [compared, tenantProfile, sort]);
  const others = fitting.filter((p) => !comparePropertyIds.includes(p.id));
  const full = comparePropertyIds.length >= MAX_COMPARE;
  const top = rows[0];

  // One table row. `vals` are display strings; `metric` marks which cell is best for that criterion.
  type Cell = { node: React.ReactNode; raw: string };
  const lines: { label: string; metric?: string; cells: (r: Scored) => Cell }[] = [
    { label: 'Match score', metric: 'match', cells: (r) => ({ node: <b>{r.match.totalScore}%</b>, raw: String(r.match.totalScore) }) },
    { label: 'Monthly rent', metric: 'rent', cells: (r) => ({ node: <b>{formatINR(r.property.monthlyRent)}</b>, raw: String(r.property.monthlyRent) }) },
    { label: 'Security deposit', metric: 'deposit', cells: (r) => ({ node: formatINR(r.property.securityDeposit), raw: String(r.property.securityDeposit) }) },
    { label: 'Distance', metric: 'distance', cells: (r) => ({ node: `${r.values.distance} km`, raw: String(r.values.distance) }) },
    { label: 'Beds available', metric: 'beds', cells: (r) => ({ node: `${r.property.availableBeds} of ${r.property.totalBeds}`, raw: String(r.property.availableBeds) }) },
    { label: 'Amenities', metric: 'amenities', cells: (r) => ({ node: `${r.property.amenities.length}`, raw: String(r.property.amenities.length) }) },
    { label: 'Owner rating', metric: 'rating', cells: (r) => ({ node: `${r.property.ownerRating ?? '–'} / 5`, raw: String(r.property.ownerRating) }) },
    { label: 'Meals included', metric: 'meals', cells: (r) => ({ node: r.property.mealsIncluded ? 'Yes' : 'No', raw: String(r.property.mealsIncluded) }) },
    { label: 'Verified listing', metric: 'verified', cells: (r) => ({ node: r.property.verified ? 'Verified' : 'Not yet', raw: String(r.property.verified) }) },
    { label: 'Sharing types', cells: (r) => ({ node: <span className="capitalize">{r.property.roomTypes.join(', ')}</span>, raw: r.property.roomTypes.join() }) },
    { label: 'Property for', cells: (r) => ({ node: r.property.genderType === 'boys' ? 'Boys' : r.property.genderType === 'girls' ? 'Girls' : 'Co-ed', raw: r.property.genderType }) },
    { label: 'Food', cells: (r) => ({ node: <span className="capitalize">{r.property.foodOptions.replace('-', ' ')}</span>, raw: r.property.foodOptions }) },
    { label: 'Quiet hours', cells: (r) => ({ node: r.property.quietHours, raw: r.property.quietHours }) },
    { label: 'Available from', cells: (r) => ({ node: r.property.availableFrom, raw: r.property.availableFrom }) },
    { label: 'Budget fit (of 30)', cells: (r) => ({ node: r.match.budgetScore, raw: String(r.match.budgetScore) }) },
    { label: 'Location fit (of 25)', cells: (r) => ({ node: r.match.locationScore, raw: String(r.match.locationScore) }) },
    { label: 'Lifestyle fit (of 10)', cells: (r) => ({ node: r.match.lifestyleScore, raw: String(r.match.lifestyleScore) }) },
  ];
  const shownLines = lines.filter((l) => !diffOnly || new Set(rows.map((r) => l.cells(r).raw)).size > 1);

  return (
    <div className="space-y-4 pb-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Side-by-side · {compared.length}/{MAX_COMPARE} properties</span>
          <h1 className="text-xl font-black text-slate-900 sm:text-2xl">Compare properties</h1>
          <p className="text-xs text-slate-600">Best value in each row is highlighted. Properties are ranked by how well they suit you.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setPicker(!picker)} disabled={full && !picker}
            className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600 disabled:opacity-40"><Plus className="h-3 w-3" />{full ? 'Compare full' : 'Add property'}</button>
          {compared.length > 0 && <button onClick={clearCompare} className="rounded-[10px] border border-rose-200 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50">Clear all</button>}
        </div>
      </div>

      {picker && (
        <section className="rounded-2xl border border-violet-200 bg-white p-3" aria-label="Add a property to compare">
          <div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-extrabold text-slate-900">Pick a property to add <span className="font-semibold text-slate-500">({MAX_COMPARE - compared.length} slot{MAX_COMPARE - compared.length === 1 ? '' : 's'} left)</span></h2>
            <button onClick={() => setPicker(false)} aria-label="Close" className="text-slate-500"><X className="h-4 w-4" /></button></div>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((p) => (
              <li key={p.id} className="flex items-center gap-2 rounded-xl border border-violet-100 p-2">
                <span className="relative h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-violet-100">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="56px" className="object-cover" />}</span>
                <span className="min-w-0 flex-1 text-xs"><b className="block truncate text-slate-900">{p.name}</b><span className="block truncate text-slate-600">{p.locality} · {formatINR(p.monthlyRent)}/mo</span></span>
                <button onClick={() => { toggleCompareProperty(p.id); }} disabled={full} className="btn-mini shrink-0 bg-gradient-to-r from-sky-600 to-violet-600 disabled:opacity-40"><Plus className="h-3 w-3" />Add</button>
              </li>))}
            {others.length === 0 && <li className="text-xs text-slate-600">Every listed property is already in your comparison.</li>}
          </ul>
        </section>
      )}

      {compared.length === 0 ? (
        <div className="rounded-2xl border border-violet-200 bg-white p-10 text-center">
          <Scale className="mx-auto h-8 w-8 text-indigo-600" />
          <h2 className="mt-2 text-lg font-bold text-slate-900">Nothing to compare yet</h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">Use <b>Add to compare</b> on any property card, or press <b>Add property</b> above. You can compare up to {MAX_COMPARE}.</p>
          <div className="mt-3 flex justify-center gap-2"><button onClick={() => setPicker(true)} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600"><Plus className="h-3 w-3" />Add property</button>
            <Link href="/tenant/rooms" className="btn-mini bg-slate-700"><Building className="h-3 w-3" />Browse</Link></div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"><ArrowUpDown className="h-3.5 w-3.5 text-violet-600" />Sort by
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="rounded-lg border border-violet-200 bg-white px-2 py-1 text-xs text-slate-900">
                {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select></label>
            <button onClick={() => setDiffOnly(!diffOnly)} aria-pressed={diffOnly} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${diffOnly ? 'bg-violet-600 text-white' : 'bg-white text-violet-800 ring-1 ring-violet-300'}`}>
              {diffOnly ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}{diffOnly ? 'Showing differences only' : 'Show differences only'}</button>
          </div>

          {/* Ranking: who suits you most */}
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5" aria-label="Ranking">
            {rows.map((r, i) => (
              <li key={r.property.id} className={`rounded-xl border p-2.5 ${i === 0 ? 'border-emerald-300 bg-emerald-50/60' : 'border-violet-200 bg-white'}`}>
                <div className="flex items-start justify-between gap-1">
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-black ${i === 0 ? 'bg-emerald-500 text-white' : 'bg-violet-100 text-violet-800'}`}>{i === 0 ? <Trophy className="h-3.5 w-3.5" /> : i + 1}</span>
                  <button onClick={() => toggleCompareProperty(r.property.id)} aria-label={`Remove ${r.property.name}`} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button>
                </div>
                <Link href={`/tenant/rooms/${r.property.id}`} className="mt-1 line-clamp-1 text-sm font-extrabold text-slate-900 hover:text-indigo-700">{r.property.name}</Link>
                <p className="text-[11px] text-slate-600">{r.property.locality} · {formatINR(r.property.monthlyRent)}/mo</p>
                <div className="mt-1.5 flex items-center justify-between text-[11px]"><span className="inline-flex items-center gap-1 font-extrabold text-indigo-700"><Sparkles className="h-3 w-3" />{r.suitability}% suitable</span>
                  <span className="font-semibold text-slate-600">{r.wins.length}/{r.differing} best</span></div>
                <div className="mt-1 h-1.5 rounded-full bg-violet-100"><div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-violet-500" style={{ width: `${r.suitability}%` }} /></div>
                <p className="mt-1.5 line-clamp-2 min-h-[1.9rem] text-[10px] text-slate-600">{r.wins.length ? `Best at: ${r.wins.map((k) => LABEL[k]).join(', ')}` : 'No criterion where it is clearly best'}</p>
              </li>))}
          </ol>

          {top && (
            <p className="rounded-xl bg-gradient-to-r from-violet-700 via-indigo-600 to-sky-600 px-3 py-2 text-xs text-white">
              <b>{top.property.name}</b> is your most suitable pick: {top.match.totalScore}% match, best on {top.wins.length} of {top.differing} differing criteria.{' '}
              <Link href={`/tenant/rooms/${top.property.id}`} className="inline-flex items-center gap-0.5 font-bold underline">View <ExternalLink className="h-3 w-3" /></Link></p>
          )}

          {/* Matrix: scrolls sideways on a phone, first column stays in view */}
          <div className="overflow-x-auto rounded-2xl border border-violet-200 bg-white">
            <table className="w-full min-w-[560px] border-collapse text-xs text-slate-800">
              <thead><tr className="bg-violet-50"><th className="sticky left-0 z-10 w-32 bg-violet-50 p-2 text-left text-[10px] uppercase text-slate-500">Criteria</th>
                {rows.map((r) => <th key={r.property.id} className="min-w-[130px] border-l border-violet-100 p-2 text-left align-top"><span className="line-clamp-1 font-extrabold text-slate-900">{r.property.name}</span></th>)}</tr></thead>
              <tbody>
                {shownLines.map((l) => {
                  const best = l.metric ? new Set(rows.filter((r) => r.wins.includes(l.metric!)).map((r) => r.property.id)) : new Set<string>();
                  return (
                    <tr key={l.label} className="border-t border-violet-100">
                      <th scope="row" className="sticky left-0 z-10 bg-white p-2 text-left font-semibold text-slate-600">{l.label}</th>
                      {rows.map((r) => <td key={r.property.id} className={`border-l border-violet-100 p-2 ${best.has(r.property.id) ? BEST : ''}`}>
                        <span className="inline-flex items-center gap-1">{l.cells(r).node}{best.has(r.property.id) && <Check className="h-3 w-3 text-emerald-600" aria-label="Best" />}</span></td>)}
                    </tr>);
                })}
                <tr className="border-t border-violet-100 align-top"><th scope="row" className="sticky left-0 z-10 bg-white p-2 text-left font-semibold text-slate-600">Amenities</th>
                  {rows.map((r) => {
                    return <td key={r.property.id} className="border-l border-violet-100 p-2"><div className="flex flex-wrap gap-1">{r.property.amenities.map((a) => {
                      const unique = rows.filter((x) => x.property.amenities.includes(a)).length === 1 && rows.length > 1;
                      return <span key={a} className={`rounded px-1.5 py-0.5 text-[10px] ${unique ? 'bg-emerald-100 font-bold text-emerald-800' : 'bg-violet-100 text-slate-700'}`} title={unique ? 'Only this property has it' : undefined}>{a}</span>; })}</div></td>; })}</tr>
                <tr className="border-t border-violet-100"><th scope="row" className="sticky left-0 z-10 bg-white p-2" />
                  {rows.map((r) => <td key={r.property.id} className="border-l border-violet-100 p-2"><Link href={`/tenant/rooms/${r.property.id}`} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600">Details</Link></td>)}</tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500">Suitability = 70% your match score + 30% share of criteria where the property is strictly best. Green amenity chips are offered by only one of the compared properties.</p>
        </>
      )}
    </div>
  );
}
