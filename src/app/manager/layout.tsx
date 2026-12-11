'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, BedDouble, Users, Wallet, MessageSquareWarning, Sparkles, Menu, X, KeyRound } from 'lucide-react';
import RoleGuard from '@/components/common/RoleGuard';
import LogoutButton from '@/components/common/LogoutButton';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import { useApp } from '@/context/AppContext';

const LINKS = [
  { href: '/manager/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/manager/rooms', label: 'Room Availability', icon: BedDouble },
  { href: '/manager/residents', label: 'Residents & Rent', icon: Wallet },
  { href: '/manager/complaints', label: 'Complaints', icon: MessageSquareWarning },
  { href: '/manager/allocation', label: 'Roommate Allocation', icon: Sparkles },
];

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const { property, manager } = useManagerProperty();
  const { complaints } = useApp();
  const openCount = complaints.filter((c) => c.propertyId === property?.id && ['open', 'escalated'].includes(c.status)).length;

  const nav = (
    <nav className="space-y-1">
      {LINKS.map((l) => {
        const Icon = l.icon;
        const active = path === l.href;
        return (
          <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold ${active ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
            <span className="flex items-center gap-2.5"><Icon className="w-4 h-4" />{l.label}</span>
            {l.label === 'Complaints' && openCount > 0 && <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 rounded-full">{openCount}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-100 flex">
      <aside className="hidden md:flex w-64 bg-slate-900 text-slate-100 flex-col p-4 sticky top-0 h-screen">
        <Link href="/" className="px-2 mb-6 block">
          <span className="font-extrabold text-lg">Room<span className="text-indigo-400">Sync</span></span>
          <span className="block text-[10px] text-indigo-300 font-semibold uppercase tracking-wider">PG Manager Portal</span>
        </Link>
        {nav}
        <div className="mt-auto text-[11px] text-slate-400 bg-slate-800 rounded-xl p-3 flex gap-2"><KeyRound className="w-3.5 h-3.5 shrink-0 mt-0.5" /> Access limited to your assigned property only.</div>
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <div className="relative w-64 bg-slate-900 p-4 z-10">
            <button onClick={() => setOpen(false)} className="absolute top-3 right-3 text-slate-400"><X className="w-5 h-5" /></button>
            <p className="font-extrabold text-white mb-4">RoomSync Manager</p>{nav}
          </div>
        </div>
      )}
      <div className="flex-1 min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button className="md:hidden" onClick={() => setOpen(true)} aria-label="Menu"><Menu className="w-5 h-5" /></button>
            <div>
              <p className="text-sm font-black text-slate-900">Welcome, {manager?.name}</p>
              <p className="text-xs text-slate-500">{property ? `Managing ${property.name}` : 'No property assigned yet. Ask your owner.'}</p>
            </div>
          </div>
          <LogoutButton dark={false} />
        </header>
        <main className="p-4 sm:p-8 max-w-6xl mx-auto">
          {property ? children : <div className="bg-white rounded-2xl p-8 text-center text-slate-600">No property is assigned to you right now. Your owner can assign one from PG Managers.</div>}
        </main>
      </div>
    </div>
  );
}

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard allow="manager"><Shell>{children}</Shell></RoleGuard>;
}
