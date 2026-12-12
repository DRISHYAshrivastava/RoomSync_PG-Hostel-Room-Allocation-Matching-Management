'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/tenant/resident', label: 'My Stay' },
  { href: '/tenant/resident/complaints', label: 'Complaints' },
  { href: '/tenant/resident/review', label: 'Review & Photos' },
];
export default function ResidentNav() {
  const path = usePathname();
  return (
    <div className="flex gap-1 bg-white border border-violet-200 p-1 rounded-xl w-fit mb-5">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href}
          className={`px-4 py-2 rounded-lg text-xs font-bold ${path === t.href ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white shadow' : 'text-slate-700 hover:text-violet-700'}`}>
          {t.label}
        </Link>
      ))}
    </div>
  );
}
