'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { User, SlidersHorizontal } from 'lucide-react';
import Avatar from '@/components/common/Avatar';

export default function ProfileMenu({ name, sub, avatarRef, fallbackUrl }: { name: string; sub: string; avatarRef?: string; fallbackUrl?: string }) {
  const [open, setOpen] = useState(false);
  const item = 'flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 hover:bg-violet-50';
  return (
    <div className="relative" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Open profile menu" className="flex rounded-full p-1 hover:bg-violet-100">
        <Avatar name={name} role="tenant" avatarRef={avatarRef} fallbackUrl={fallbackUrl} size="h-8 w-8 text-[11px]" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-11 z-50 w-48 rounded-2xl border border-violet-200 bg-white p-2 shadow-xl">
            <p className="px-3 py-1 text-xs font-extrabold text-slate-900">{name}<span className="block font-medium text-slate-500">{sub}</span></p>
            <Link href="/tenant/profile" onClick={() => setOpen(false)} className={item}><User className="h-4 w-4" />My profile</Link>
            <Link href="/tenant/preferences" onClick={() => setOpen(false)} className={item}><SlidersHorizontal className="h-4 w-4" />Match preferences</Link>
          </div>
        </>
      )}
    </div>
  );
}
