import React from 'react';

const MAP: Record<string, string> = {
  open: 'bg-amber-100 text-amber-800', seen: 'bg-sky-100 text-sky-800', 'visit-scheduled': 'bg-indigo-100 text-indigo-800', closed: 'bg-slate-200 text-slate-700', reopened: 'bg-orange-100 text-orange-800', assigned: 'bg-blue-100 text-blue-800', 'in-progress': 'bg-indigo-100 text-indigo-800',
  resolved: 'bg-sky-100 text-sky-800', confirmed: 'bg-emerald-100 text-emerald-800', escalated: 'bg-rose-100 text-rose-800',
  high: 'bg-rose-100 text-rose-800', medium: 'bg-amber-100 text-amber-800', low: 'bg-violet-200 text-slate-700',
  paid: 'bg-emerald-100 text-emerald-800', partial: 'bg-amber-100 text-amber-800', due: 'bg-rose-100 text-rose-800',
  active: 'bg-emerald-100 text-emerald-800', suspended: 'bg-rose-100 text-rose-800',
};
export default function StatusBadge({ value }: { value: string }) {
  return (
    <span className={`inline-block text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-full ${MAP[value] || 'bg-violet-200 text-slate-700'}`}>
      {value.replace('-', ' ')}
    </span>
  );
}
