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
    <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit mb-5">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href}
          className={`px-4 py-2 rounded-lg text-xs font-bold ${path === t.href ? 'bg-white shadow text-indigo-700' : 'text-slate-500 hover:text-slate-800'}`}>
          {t.label}
        </Link>
      ))}
    </div>
  );
}
