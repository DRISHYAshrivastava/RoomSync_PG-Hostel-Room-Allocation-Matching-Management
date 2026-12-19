'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, BedDouble, Users, Wallet, MessageSquareWarning, Sparkles, Menu, X, KeyRound, MessageSquare, Building2, UserCircle, Wrench, DoorOpen } from 'lucide-react';
import Avatar from '@/components/common/Avatar';
import RoleGuard from '@/components/common/RoleGuard';
import ListingNotices from '@/components/common/ListingNotices';
import LogoutButton from '@/components/common/LogoutButton';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import { useApp } from '@/context/AppContext';
import NotificationBell from '@/components/common/NotificationBell';
import { useUnreadMessages } from '@/components/messages/useUnread';

const LINKS = [
  { href: '/manager/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/manager/rooms', label: 'Room Availability', icon: BedDouble },
  { href: '/manager/property', label: 'Property Workspace', icon: Building2 },
  { href: '/manager/residents', label: 'Residents', icon: Wallet },
  { href: '/manager/resident-requests', label: 'Resident Requests', icon: DoorOpen },
  { href: '/manager/complaints', label: 'Complaints', icon: MessageSquareWarning },
  { href: '/manager/allocation', label: 'Roommate Allocation', icon: Sparkles },
  { href: '/manager/messages', label: 'Messages', icon: MessageSquare },
  { href: '/manager/staff', label: 'Staff Details', icon: Wrench },
  { href: '/manager/profile', label: 'My Profile', icon: UserCircle },
];

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const { property, manager, assignedProperties, activePropertyId, setActivePropertyId } = useManagerProperty();
  const { complaints, checkoutRequests, roommateChangeRequests } = useApp();
  const pendingRequests = [...checkoutRequests, ...roommateChangeRequests].filter((q) => q.propertyId === property?.id && q.status === 'pending').length;
  const unreadMessages = useUnreadMessages();
  const openCount = complaints.filter((c) => c.propertyId === property?.id && ['open', 'seen', 'reopened', 'escalated'].includes(c.status)).length;

  const nav = (
    <nav className="space-y-1">
      {LINKS.map((l) => {
        const Icon = l.icon;
        const active = path === l.href;
        return (
          <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${active ? 'bg-white text-violet-700 shadow-md' : 'text-white hover:bg-white/20'}`}>
            <span className="flex items-center gap-2.5"><Icon className="w-4 h-4" />{l.label}</span>
            {l.label === 'Messages' && unreadMessages > 0 && <span className="text-[10px] font-bold bg-white text-violet-700 px-1.5 py-0.5 rounded-full">{unreadMessages}</span>}
            {l.label === 'Resident Requests' && pendingRequests > 0 && <span className="text-[10px] font-bold bg-white text-violet-700 px-1.5 py-0.5 rounded-full">{pendingRequests}</span>}
            {l.label === 'Complaints' && openCount > 0 && <span className="text-[10px] font-bold bg-white text-violet-700 px-1.5 py-0.5 rounded-full">{openCount}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen text-slate-900 flex">
      <aside className="hidden md:flex w-64 bg-gradient-to-b from-sky-700 via-indigo-600 to-violet-700 text-white shadow-xl shadow-violet-300/40 flex-col p-4 sticky top-0 h-screen">
        <Link href="/" className="px-2 mb-6 flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl overflow-hidden bg-white shadow-md block"><Image src="/roomsync-logo.webp" alt="RoomSync" width={80} height={80} className="w-full h-full object-contain" /></span>
          <span><span className="font-extrabold text-lg text-white">Room<span className="text-sky-200">Sync</span></span>
          <span className="block text-[10px] text-white/85 font-semibold uppercase tracking-wider">PG Manager Portal</span></span>
        </Link>
        {nav}
        <div className="mt-auto text-[11px] text-white bg-white/15 border border-white/30 rounded-xl p-3 flex gap-2"><KeyRound className="w-3.5 h-3.5 shrink-0 mt-0.5" /> Access limited to your assigned property only.</div>
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-indigo-950/50" onClick={() => setOpen(false)} />
          <div className="relative w-64 bg-gradient-to-b from-sky-700 via-indigo-600 to-violet-700 p-4 z-10">
            <button onClick={() => setOpen(false)} className="absolute top-3 right-3 text-white"><X className="w-5 h-5" /></button>
            <p className="font-extrabold text-white mb-4">RoomSync Manager</p>{nav}
          </div>
        </div>
      )}
      <div className="flex-1 min-w-0">
        <header className="bg-white/90 backdrop-blur border-b border-violet-200 shadow-sm shadow-violet-200/50 px-4 sm:px-8 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button className="md:hidden text-violet-700" onClick={() => setOpen(true)} aria-label="Menu"><Menu className="w-5 h-5" /></button>
            <div>
              <p className="text-sm font-black text-slate-900">Welcome, {manager?.name}</p>
              <div className="flex flex-wrap items-center gap-2"><p className="text-xs text-slate-600">{property ? `Managing ${property.name}` : 'No property assigned yet. Ask your owner.'}</p>{assignedProperties.length > 1 && <select aria-label="Switch property" value={activePropertyId} onChange={(e) => setActivePropertyId(e.target.value)} className="rounded-lg border border-violet-300 bg-white px-2 py-1 text-xs text-slate-900">{assignedProperties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}</div>
            </div>
          </div>
          <div className="flex items-center gap-2"><NotificationBell /><Link href="/manager/profile" aria-label="My profile"><Avatar name={manager?.name ?? 'Manager'} role="manager" avatarRef={manager?.avatarRef} size="h-8 w-8 text-[11px]" /></Link><LogoutButton /></div>
        </header>
        <main className="p-4 sm:p-8 max-w-6xl mx-auto">
          <ListingNotices />
          {property ? children : <div className="bg-white border border-violet-200 rounded-2xl p-8 text-center text-slate-700">No property is assigned to you right now. Your owner can assign one from PG Managers.</div>}
        </main>
      </div>
    </div>
  );
}

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard allow="manager"><Shell>{children}</Shell></RoleGuard>;
}
