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
} from 'lucide-react';
import { useInboxUnread, useUnreadMessages } from '@/components/messages/useUnread';

interface TenantSidebarProps {
  onCloseMobile?: () => void;
}

export default function TenantSidebar({ onCloseMobile }: TenantSidebarProps) {
  const pathname = usePathname();
  const { savedPropertyIds, comparePropertyIds, enquiries, currentAccount } = useApp();
  const unreadMessages = useUnreadMessages();
  const inboxUnread = useInboxUnread();

  const activeEnquiriesCount = enquiries.filter(
    (e) => e.tenantId === currentAccount?.id && e.status !== 'rejected' && e.status !== 'completed'
  ).length;

  const links = [
    {
      label: 'Dashboard',
      href: '/tenant/dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    { label: 'Inbox', href: '/tenant/messages', icon: MessageSquare, badge: inboxUnread > 0 ? `${inboxUnread}` : null },
    {
      label: 'Smart Matches',
      href: '/tenant/matches',
      icon: Sparkles,
      badge: 'Algorithm',
      badgeColor: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Explore Rooms',
      href: '/tenant/rooms',
      icon: Search,
      badge: null,
    },
    {
      label: 'Roommate Match',
      href: '/tenant/roommates',
      icon: Users,
      badge: 'Algorithm',
      badgeColor: 'bg-teal-50 text-teal-700',
    },
    {
      label: 'Compare Rooms',
      href: '/tenant/compare',
      icon: Scale,
      badge: comparePropertyIds.length > 0 ? `${comparePropertyIds.length}/5` : null,
      badgeColor: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'My Enquiries',
      href: '/tenant/requests',
      icon: Send,
      badge: activeEnquiriesCount > 0 ? `${activeEnquiriesCount}` : null,
      badgeColor: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Saved Rooms',
      href: '/tenant/rooms?filter=saved',
      icon: Heart,
      badge: savedPropertyIds.length > 0 ? `${savedPropertyIds.length}` : null,
      badgeColor: 'bg-rose-50 text-rose-700',
    },
    {
      label: 'Match Preferences',
      href: '/tenant/preferences',
      icon: Sliders,
      badge: null,
    },
    {
      label: 'My Profile',
      href: '/tenant/profile',
      icon: User,
      badge: null,
    },
  ];

  const residentLinks = [
    { label: 'My Stay', href: '/tenant/resident', icon: Home, badge: null },
    { label: 'Documents', href: '/tenant/resident/documents', icon: FileText, badge: null },
    { label: 'Messages', href: '/tenant/resident/messages', icon: MessageSquare, badge: unreadMessages > 0 ? `${unreadMessages}` : null },
    { label: 'Complaints', href: '/tenant/resident/complaints', icon: Shield, badge: null },
    { label: 'Review & Photos', href: '/tenant/resident/review', icon: Heart, badge: null },
  ];
  const inResident = pathname.startsWith('/tenant/resident');
  const shown = (inResident ? residentLinks : links) as typeof links;

  const order = ['Dashboard', 'Explore Rooms', 'Smart Matches', 'Inbox', 'My Enquiries', 'Saved Rooms', 'Compare Rooms', 'Roommate Match', 'Match Preferences', 'My Profile'];
  links.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));

  return (
    <div className="w-64 bg-gradient-to-b from-sky-700 via-indigo-600 to-violet-700 text-white shadow-xl shadow-violet-300/40 h-full flex flex-col justify-between py-5 px-4 select-none">
      <div>
        {/* Logo */}
        <div className="px-2 mb-6">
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

        {/* Navigation Section */}
        <div className="space-y-1">
          <div className="px-2 pb-2 text-[11px] font-bold tracking-wider text-white/85 uppercase">
            Main Navigation
          </div>
          {shown.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={onCloseMobile}
                className={`${['Inbox', 'Compare Rooms', 'Match Preferences'].includes(item.label) ? '!mt-5 ' : ''}flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-white text-violet-700 shadow-md'
                    : 'text-white hover:bg-white/20'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-violet-600' : 'text-white'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      'bg-white text-violet-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Academic Prototype Footnote in Sidebar */}
      <div className="mt-6 pt-4 border-t border-white/30 px-2 space-y-3">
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
