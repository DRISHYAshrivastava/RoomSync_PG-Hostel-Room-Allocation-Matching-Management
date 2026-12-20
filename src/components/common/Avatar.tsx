'use client';

import React, { useEffect, useState } from 'react';
import { avatarUrl } from '@/lib/avatar';

const BG = ['bg-violet-600', 'bg-sky-600', 'bg-teal-600', 'bg-indigo-600', 'bg-rose-600'];
const ROLE_BG: Record<string, string> = { owner: 'bg-indigo-600', manager: 'bg-teal-600', tenant: 'bg-violet-600', admin: 'bg-slate-600' };
const initialsOf = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';

/** Profile photo from IndexedDB (avatarRef) → optional external demo photo → initials. */
export default function Avatar({ name, role, avatarRef, fallbackUrl, size = 'h-10 w-10 text-xs' }: { name: string; role?: string; avatarRef?: string; fallbackUrl?: string; size?: string }) {
  const [loaded, setLoaded] = useState<{ ref: string; url: string | null } | null>(null);
  useEffect(() => {
    let live = true;
    if (!avatarRef) return;
    avatarUrl(avatarRef).then((u) => { if (live) setLoaded({ ref: avatarRef, url: u }); });
    return () => { live = false; };
  }, [avatarRef]);
  const src = avatarRef && loaded?.ref === avatarRef ? loaded.url : null;
  const shown = src ?? fallbackUrl ?? null;
  const bg = (role && ROLE_BG[role]) || BG[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % BG.length];
  if (shown) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={shown} alt={`${name} profile photo`} className={`${size} shrink-0 rounded-full object-cover border border-violet-200`} />;
  }
  return <span aria-hidden="true" className={`flex ${size} shrink-0 items-center justify-center rounded-full font-extrabold text-white ${bg}`}>{initialsOf(name)}</span>;
}
