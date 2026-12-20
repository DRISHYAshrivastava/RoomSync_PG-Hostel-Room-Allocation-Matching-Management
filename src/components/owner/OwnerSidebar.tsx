'use client';
import { ShieldCheck as NewIcon, Wallet, UtensilsCrossed, BedDouble, Briefcase, UsersRound, ClipboardList, Settings2 } from 'lucide-react';
import SidebarNav, { type NavGroup } from '@/components/nav/SidebarNav';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useApp } from '@/context/AppContext';
import {
  Building2,
  LayoutDashboard,
  Bed,
  PlusCircle,
  Inbox,
  Users2,
  Home,
  Shield,
  MessageSquare,
  UserCircle,
  Wrench,
  DoorOpen,
} from 'lucide-react';
import { useUnreadMessages } from '@/components/messages/useUnread';
import { useAttention } from '@/lib/useAttention';

interface OwnerSidebarProps {
  onCloseMobile?: () => void;
}

export default function OwnerSidebar({ onCloseMobile }: OwnerSidebarProps) {
  const { checkoutRequests, roommateChangeRequests } = useApp();
  const { staffEnquiries, staffBedActions } = useAttention();
  const pendingResidentRequests = [...checkoutRequests, ...roommateChangeRequests].filter((q) => q.status === 'pending').length;
  const unreadMessages = useUnreadMessages();

  // Related options sit under one heading. Nothing was removed or renamed.
  const groups: NavGroup[] = [
    { title: 'Overview', icon: LayoutDashboard, items: [
      { label: 'Host Dashboard', href: '/owner/dashboard', icon: LayoutDashboard, badge: 'Analytics' },
      { label: 'Verification', href: '/owner/verification', icon: NewIcon },
    ] },
    { title: 'My Properties', icon: Building2, items: [
      { label: 'My Properties', href: '/owner/rooms', icon: Bed },
      { label: 'Add New Property', href: '/owner/rooms/add', icon: PlusCircle, badge: 'New' },
      { label: 'Mess & Menu', href: '/owner/mess', icon: UtensilsCrossed },
    ] },
    { title: 'Enquiries & Inbox', icon: Inbox, items: [
      { label: 'Tenant Enquiries', href: '/owner/requests', icon: Inbox, badge: staffEnquiries > 0 ? `${staffEnquiries}` : null, prefixes: ['/owner/requests/'] },
      { label: 'Messages', href: '/owner/messages', icon: MessageSquare, badge: unreadMessages > 0 ? `${unreadMessages}` : null },
      { label: 'Prospective Tenants', href: '/owner/tenants', icon: Users2 },
    ] },
    { title: 'Bed Allocation', icon: BedDouble, items: [
      { label: 'Bed Allocation', href: '/owner/bed-offers', icon: BedDouble, badge: staffBedActions > 0 ? `${staffBedActions}` : null },
      { label: 'Roommate Allocation', href: '/owner/allocation', icon: Users2, badge: 'Smart' },
    ] },
    { title: 'Residents', icon: UsersRound, items: [
      { label: 'Residents & Rent', href: '/owner/residents', icon: Wallet, prefixes: ['/owner/residents/'] },
      { label: 'Resident Requests', href: '/owner/resident-requests', icon: DoorOpen, badge: pendingResidentRequests > 0 ? `${pendingResidentRequests}` : null },
      { label: 'Complaints & Reviews', href: '/owner/complaints', icon: ClipboardList },
    ] },
    { title: 'Team & Account', icon: Settings2, items: [
      { label: 'PG Managers', href: '/owner/managers', icon: Shield },
      { label: 'Staff Details', href: '/owner/staff', icon: Wrench },
      { label: 'My Profile', href: '/owner/profile', icon: UserCircle },
    ] },
  ];
  void Home; void Briefcase;

  return (
    <div className="w-64 bg-gradient-to-b from-sky-700 via-indigo-600 to-violet-700 text-white shadow-xl shadow-violet-300/40 h-full flex flex-col py-5 px-4 select-none">
      <div className="px-2 mb-5 shrink-0">
        <Link href="/" onClick={onCloseMobile} className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-white shadow-md"><Image src="/roomsync-logo.webp" alt="RoomSync" width={80} height={80} className="w-full h-full object-contain" /></div>
          <div>
            <span className="font-extrabold text-lg text-white tracking-tight">Room<span className="text-sky-200">Sync</span></span>
            <span className="block text-[10px] text-white/85 font-semibold uppercase tracking-wider">PG Owner Portal</span>
          </div>
        </Link>
      </div>
      <SidebarNav groups={groups} label="Owner navigation" onNavigate={onCloseMobile} />
    </div>
  );
}
