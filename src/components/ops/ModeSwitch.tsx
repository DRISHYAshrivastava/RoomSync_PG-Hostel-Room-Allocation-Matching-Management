'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, Home } from 'lucide-react';

// One tenant account, two stages: finding a PG and living in it. A single pill switch replaces the old dropdown.
export default function ModeSwitch() {
  const inResident = usePathname().startsWith('/tenant/resident');
  const base = 'relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap';
  return (
    <nav aria-label="Switch between finding a PG and living in your PG" className="relative inline-grid grid-cols-2 rounded-full border border-violet-300 bg-white p-1 shadow-sm">
      <span aria-hidden="true" className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-gradient-to-r from-sky-600 to-violet-600 shadow transition-transform duration-300 ease-out ${inResident ? 'translate-x-full' : 'translate-x-0'}`} />
      <Link href="/tenant/dashboard" aria-current={inResident ? undefined : 'page'} className={`${base} ${inResident ? 'text-slate-700 hover:text-violet-700' : 'text-white'}`}><Search className="h-3.5 w-3.5" /> Find a PG</Link>
      <Link href="/tenant/resident" aria-current={inResident ? 'page' : undefined} className={`${base} ${inResident ? 'text-white' : 'text-slate-700 hover:text-violet-700'}`}><Home className="h-3.5 w-3.5" /> My PG</Link>
    </nav>
  );
}
