'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Scale, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { MAX_COMPARE } from '@/lib/compare';

/** Floating bar on every resident page while at least one property is in the compare list. */
export default function CompareTray() {
  const { comparePropertyIds, properties, toggleCompareProperty } = useApp();
  const path = usePathname();
  if (!comparePropertyIds.length || path.startsWith('/tenant/compare') || path.startsWith('/tenant/resident')) return null;
  const items = comparePropertyIds.map((id) => properties.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <div className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3" role="region" aria-label="Compare tray">
      <div className="flex max-w-full items-center gap-2 rounded-2xl border border-violet-200 bg-white/95 p-2 shadow-xl shadow-violet-300/40 backdrop-blur">
        <Scale className="ml-1 h-4 w-4 shrink-0 text-violet-600" />
        <div className="flex min-w-0 gap-1 overflow-x-auto">
          {items.map((p) => (
            <span key={p.id} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2 py-1 text-[11px] font-semibold text-violet-900">
              <span className="max-w-[110px] truncate">{p.name}</span>
              <button onClick={() => toggleCompareProperty(p.id)} aria-label={`Remove ${p.name} from compare`}><X className="h-3 w-3" /></button>
            </span>))}
        </div>
        <Link href="/tenant/compare" className="shrink-0 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-3 py-1.5 text-xs font-bold text-white">Compare {items.length}/{MAX_COMPARE}</Link>
      </div>
    </div>
  );
}
