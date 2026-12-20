'use client';

import React from 'react';
import Link from 'next/link';
import { Wrench } from 'lucide-react';
import { useApp } from '@/context/AppContext';

/** Dashboard panel: who is on the staff list and who is free right now. */
export default function StaffSummary({ href, propertyIds }: { href: string; propertyIds?: string[] }) {
  const { technicians } = useApp();
  const list = technicians.filter((t) => t.active && (!propertyIds || t.propertyIds.some((id) => propertyIds.includes(id))));
  const by = (a: string) => list.filter((t) => t.availability === a).length;
  return (
    <section className="space-y-2 rounded-2xl border border-violet-200 bg-white p-4">
      <div className="flex items-center justify-between"><h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><Wrench className="h-4 w-4 text-violet-600" />Staff</h2>
        <Link href={href} className="text-xs font-bold text-violet-700 underline">Manage</Link></div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[['Available', by('available'), 'bg-emerald-50 text-emerald-800'], ['Busy', by('busy'), 'bg-amber-50 text-amber-800'], ['Off duty', by('off-duty'), 'bg-slate-100 text-slate-700']].map(([l, v, c]) => (
          <div key={l as string} className={`rounded-xl py-2 ${c}`}><p className="text-lg font-black leading-none">{v}</p><p className="text-[10px] font-bold uppercase">{l}</p></div>))}
      </div>
      <ul className="space-y-1 text-xs text-slate-700">{list.slice(0, 3).map((t) => <li key={t.id} className="flex justify-between"><span className="truncate">{t.name} · {t.skill}</span><span className="text-slate-500">{t.availability}</span></li>)}
        {list.length === 0 && <li className="text-slate-600">No staff added yet.</li>}</ul>
    </section>
  );
}
