'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  LayoutDashboard,
  Search,
  Users,
  Scale,
  Send,
  Sliders,
  User,
  Home,
  Heart,
  ChevronRight,
  Shield,
  Sparkles,
  FileText,
  MessageSquare,
  History,
  Receipt,
  Flag,
  UtensilsCrossed,
  BedDouble,
  Compass,
  Inbox,
  Archive,
  Wallet,
  HeartHandshake,
  Settings2,
  Building2,
} from 'lucide-react';
import SidebarNav, { type NavGroup } from '@/components/nav/SidebarNav';
import { useUnreadMessages } from '@/components/messages/useUnread';
import { isOpenEnquiry } from '@/lib/ops/enquiries';
import { useAttention } from '@/lib/useAttention';

interface TenantSidebarProps {
  onCloseMobile?: () => void;
}

export default function TenantSidebar({ onCloseMobile }: TenantSidebarProps) {
  const pathname = usePathname();
  const { savedPropertyIds, comparePropertyIds, enquiries, currentAccount, bedOffers } = useApp();
  const { tenantEnquiries } = useAttention();
  const openOffers = bedOffers.filter((o) => o.status === 'pending').length;
  const unreadMessages = useUnreadMessages();

  const activeEnquiriesCount = enquiries.filter(
    (e) => e.tenantId === currentAccount?.id && isOpenEnquiry(e)
  ).length;

  const inResident = pathname.startsWith('/tenant/resident');

  // Finding a PG: related options under one heading. Nothing was removed or renamed.
  const findGroups: NavGroup[] = [
    { title: 'Overview', icon: LayoutDashboard, items: [
      { label: 'Dashboard', href: '/tenant/dashboard', icon: LayoutDashboard },
    ] },
    { title: 'Find a PG', icon: Compass, items: [
      { label: 'Smart Matches', href: '/tenant/matches', icon: Sparkles, badge: 'Algorithm' },
      { label: 'Explore Rooms', href: '/tenant/rooms', icon: Search, prefixes: ['/tenant/rooms/'] },
      { label: 'Mess & Food', href: '/tenant/mess', icon: UtensilsCrossed, badge: 'Menus' },
      { label: 'Roommate Match', href: '/tenant/roommates', icon: Users, badge: 'Algorithm' },
      { label: 'Compare Rooms', href: '/tenant/compare', icon: Scale, badge: comparePropertyIds.length > 0 ? `${comparePropertyIds.length}/5` : null },
      { label: 'Saved Rooms', href: '/tenant/rooms?filter=saved', icon: Heart, badge: savedPropertyIds.length > 0 ? `${savedPropertyIds.length}` : null },
    ] },
    { title: 'Enquiries & Offers', icon: Inbox, items: [
      { label: 'My Enquiries', href: '/tenant/requests', icon: Send, badge: tenantEnquiries > 0 ? `${tenantEnquiries} new` : activeEnquiriesCount > 0 ? `${activeEnquiriesCount}` : null, prefixes: ['/tenant/requests/'] },
      { label: 'Bed Offers', href: '/tenant/bed-offers', icon: BedDouble, badge: openOffers > 0 ? `${openOffers}` : null },
    ] },
    { title: 'Records', icon: Archive, items: [
      { label: 'History', href: '/tenant/history', icon: History },
      { label: 'My Reports', href: '/tenant/reports', icon: Flag },
    ] },
    { title: 'Account', icon: Settings2, items: [
      { label: 'Match Preferences', href: '/tenant/preferences', icon: Sliders },
      { label: 'My Profile', href: '/tenant/profile', icon: User },
    ] },
  ];

  // Living in a PG.
  const stayGroups: NavGroup[] = [
    { title: 'My Stay', icon: Building2, items: [
      { label: 'My Stay', href: '/tenant/resident', icon: Home },
      { label: 'Previous PGs', href: '/tenant/resident/previous', icon: Archive, prefixes: ['/tenant/resident/previous/'] },
      { label: 'Bed Offers', href: '/tenant/bed-offers', icon: BedDouble, badge: openOffers > 0 ? `${openOffers}` : null },
    ] },
    { title: 'Rent & Papers', icon: Wallet, items: [
      { label: 'Payment History', href: '/tenant/resident/payments', icon: Receipt },
      { label: 'Documents', href: '/tenant/resident/documents', icon: FileText },
    ] },
    { title: 'Daily Life', icon: HeartHandshake, items: [
      { label: 'Mess & Food', href: '/tenant/resident/mess', icon: UtensilsCrossed },
      { label: 'Messages', href: '/tenant/resident/messages', icon: MessageSquare, badge: unreadMessages > 0 ? `${unreadMessages}` : null },
      { label: 'Complaints', href: '/tenant/resident/complaints', icon: Shield },
      { label: 'Review & Photos', href: '/tenant/resident/review', icon: Heart },
    ] },
  ];
  const groups = inResident ? stayGroups : findGroups;

  return (
    <div className="w-64 bg-gradient-to-b from-sky-700 via-indigo-600 to-violet-700 text-white shadow-xl shadow-violet-300/40 h-full flex flex-col py-5 px-4 select-none">
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Logo */}
        <div className="px-2 mb-5 shrink-0">
          <Link
            href="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-white shadow-md"><Image src="/roomsync-logo.webp" alt="RoomSync" width={80} height={80} className="w-full h-full object-contain" /></div>
            <div>
              <span className="font-extrabold text-lg text-white tracking-tight">
                Room<span className="text-sky-200">Sync</span>
              </span>
              <span className="block text-[10px] text-white/85 font-semibold uppercase tracking-wider">
                Tenant Portal
              </span>
            </div>
          </Link>
        </div>

        <SidebarNav groups={groups} label={inResident ? 'My PG navigation' : 'Find a PG navigation'} onNavigate={onCloseMobile} />
      </div>

      {/* Academic Prototype Footnote in Sidebar */}
      <div className="mt-4 shrink-0 pt-4 border-t border-white/30 px-2 space-y-3">
        <Link
          href={inResident ? '/tenant/rooms' : '/onboarding'}
          onClick={onCloseMobile}
          className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-white text-violet-700 text-xs font-bold hover:shadow-md transition-all"
        >
          <span>{inResident ? 'Explore new PGs' : 'Retake Match Quiz'}</span>
          <ChevronRight className="w-4 h-4 text-violet-600" />
        </Link>

        <div className="bg-white/15 p-2.5 rounded-xl border border-white/30 text-[11px] text-white flex items-start gap-2">
          <Shield className="w-3.5 h-3.5 text-white flex-shrink-0 mt-0.5" />
          <span>Use the Find a PG | My PG switch in the top bar. It is one account for both stages.</span>
        </div>
      </div>
    </div>
  );
}
