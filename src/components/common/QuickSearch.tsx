'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';

export default function QuickSearch({ items }: { items: { label: string; href: string }[] }) {
  const [q, setQ] = useState('');
  const hits = q.trim() ? items.filter((i) => i.label.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : [];
  return (
    <div className="relative w-36 sm:w-56" onKeyDown={(e) => e.key === 'Escape' && setQ('')}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input type="search" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2 text-sm" />
      {q.trim() && (
        <div className="absolute right-0 top-11 z-50 w-64 rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
          {hits.map((i) => <Link key={i.href} href={i.href} onClick={() => setQ('')} className="block rounded-lg px-3 py-2 text-sm text-slate-800 hover:bg-violet-50">{i.label}</Link>)}
          {!hits.length && <p className="px-3 py-2 text-sm text-slate-500">Nothing found</p>}
        </div>
      )}
    </div>
  );
}
