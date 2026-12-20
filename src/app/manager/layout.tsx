'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { LayoutDashboard, BedDouble, Wallet, MessageSquareWarning, Sparkles, Menu, KeyRound, MessageSquare, Building2, UserCircle, Wrench, DoorOpen, UtensilsCrossed } from 'lucide-react';
import Avatar from '@/components/common/Avatar';
import RoleGuard from '@/components/common/RoleGuard';
import ListingNotices from '@/components/common/ListingNotices';
import LogoutButton from '@/components/common/LogoutButton';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import { useApp } from '@/context/AppContext';
import NotificationBell from '@/components/common/NotificationBell';
import { useUnreadMessages } from '@/components/messages/useUnread';
import { useAttention } from '@/lib/useAttention';
import { Inbox, Briefcase, UsersRound } from 'lucide-react';
import SidebarNav, { type NavGroup } from '@/components/nav/SidebarNav';
import MobileDrawer from '@/components/nav/MobileDrawer';

function Shell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { property, manager, assignedProperties, activePropertyId, setActivePropertyId } = useManagerProperty();
  const { complaints, checkoutRequests, roommateChangeRequests, bedOffers } = useApp();
  const { staffEnquiries, staffBedActions } = useAttention();
  const pendingOffers = staffBedActions;
  void bedOffers;
  const pendingRequests = [...checkoutRequests, ...roommateChangeRequests].filter((q) => q.propertyId === property?.id && q.status === 'pending').length;
  const unreadMessages = useUnreadMessages();
  const openCount = complaints.filter((c) => c.propertyId === property?.id && ['open', 'seen', 'reopened', 'escalated'].includes(c.status)).length;

  // Related options under one heading. Nothing was removed or renamed.
  const groups: NavGroup[] = [
    { title: 'Overview', icon: LayoutDashboard, items: [
      { label: 'Dashboard', href: '/manager/dashboard', icon: LayoutDashboard },
      { label: 'Property Workspace', href: '/manager/property', icon: Building2 },
    ] },
    { title: 'Property', icon: Briefcase, items: [
      { label: 'Room Availability', href: '/manager/rooms', icon: BedDouble },
      { label: 'Mess & Menu', href: '/manager/mess', icon: UtensilsCrossed },
      { label: 'Staff Details', href: '/manager/staff', icon: Wrench },
    ] },
    { title: 'Enquiries & Allocation', icon: Inbox, items: [
      { label: 'Enquiries', href: '/manager/enquiries', icon: Inbox, badge: staffEnquiries > 0 ? `${staffEnquiries}` : null, prefixes: ['/manager/enquiries/'] },
      { label: 'Bed Allocation', href: '/manager/bed-offers', icon: BedDouble, badge: pendingOffers > 0 ? `${pendingOffers}` : null },
      { label: 'Roommate Allocation', href: '/manager/allocation', icon: Sparkles },
    ] },
    { title: 'Residents', icon: UsersRound, items: [
      { label: 'Residents', href: '/manager/residents', icon: Wallet, prefixes: ['/manager/residents/'] },
      { label: 'Resident Requests', href: '/manager/resident-requests', icon: DoorOpen, badge: pendingRequests > 0 ? `${pendingRequests}` : null },
      { label: 'Complaints', href: '/manager/complaints', icon: MessageSquareWarning, badge: openCount > 0 ? `${openCount}` : null },
    ] },
    { title: 'Inbox & Account', icon: MessageSquare, items: [
      { label: 'Messages', href: '/manager/messages', icon: MessageSquare, badge: unreadMessages > 0 ? `${unreadMessages}` : null },
      { label: 'My Profile', href: '/manager/profile', icon: UserCircle },
    ] },
  ];
  const nav = <SidebarNav groups={groups} label="Manager navigation" onNavigate={() => setOpen(false)} />;

  return (
    <div className="min-h-screen text-slate-900 flex">
      <aside className="hidden md:flex w-64 bg-gradient-to-b from-sky-700 via-indigo-600 to-violet-700 text-white shadow-xl shadow-violet-300/40 flex-col p-4 sticky top-0 h-screen">
        <Link href="/" className="px-2 mb-5 shrink-0 flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl overflow-hidden bg-white shadow-md block"><Image src="/roomsync-logo.webp" alt="RoomSync" width={80} height={80} className="w-full h-full object-contain" /></span>
          <span><span className="font-extrabold text-lg text-white">Room<span className="text-sky-200">Sync</span></span>
          <span className="block text-[10px] text-white/85 font-semibold uppercase tracking-wider">PG Manager Portal</span></span>
        </Link>
        {nav}
        <div className="mt-3 shrink-0 text-[11px] text-white bg-white/15 border border-white/30 rounded-xl p-3 flex gap-2"><KeyRound className="w-3.5 h-3.5 shrink-0 mt-0.5" /> Access limited to your assigned property only.</div>
      </aside>
      <MobileDrawer open={open} onClose={() => setOpen(false)} label="Manager menu">
        <div className="flex h-full flex-col p-4">
          <p className="mb-4 shrink-0 pr-10 font-extrabold text-white">RoomSync Manager</p>{nav}
        </div>
      </MobileDrawer>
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
