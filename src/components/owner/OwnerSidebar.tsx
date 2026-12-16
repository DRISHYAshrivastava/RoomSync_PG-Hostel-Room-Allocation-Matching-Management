'use client';
import { ShieldCheck as NewIcon } from 'lucide-react';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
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
} from 'lucide-react';
import { useInboxUnread } from '@/components/messages/useUnread';

interface OwnerSidebarProps {
  onCloseMobile?: () => void;
}

export default function OwnerSidebar({ onCloseMobile }: OwnerSidebarProps) {
  const pathname = usePathname();
  const { enquiries, properties, currentAccount, activePropertyId } = useApp();
  const shownIds = new Set(properties.filter((p) => p.ownerId === currentAccount?.id && (activePropertyId === 'all' || p.id === activePropertyId)).map((p) => p.id));
  const unreadMessages = useInboxUnread();

  const pendingOwnerEnquiries = enquiries.filter(
    (e) => e.status === 'pending' && shownIds.has(e.propertyId)
  ).length;

  const links = [
    {
      label: 'Host Dashboard',
      href: '/owner/dashboard',
      icon: LayoutDashboard,
      badge: 'Analytics',
      badgeColor: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'My Properties',
      href: '/owner/rooms',
      icon: Bed,
      badge: null,
    },
    {
      label: 'Add New Property',
      href: '/owner/rooms/add',
      icon: PlusCircle,
      badge: 'New',
      badgeColor: 'bg-teal-50 text-teal-700',
    },
    {
      label: 'Tenant Enquiries',
      href: '/owner/requests',
      icon: Inbox,
      badge: pendingOwnerEnquiries > 0 ? `${pendingOwnerEnquiries}` : null,
      badgeColor: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Messages',
      href: '/owner/messages',
      icon: MessageSquare,
      badge: unreadMessages > 0 ? `${unreadMessages}` : null,
      badgeColor: 'bg-rose-50 text-rose-700',
    },
    {
      label: 'Prospective Tenants',
      href: '/owner/tenants',
      icon: Users2,
      badge: null,
    },
    { label: 'Roommate Allocation', href: '/owner/allocation', icon: Users2, badge: 'Smart', badgeColor: 'bg-emerald-50 text-emerald-700' },
    { label: 'Complaints & Reviews', href: '/owner/complaints', icon: Inbox, badge: null },
    { label: 'PG Managers', href: '/owner/managers', icon: Shield, badge: null },
    { label: 'Staff Details', href: '/owner/staff', icon: Wrench, badge: null },
    { label: 'My Profile', href: '/owner/profile', icon: UserCircle, badge: null },
    { label: 'Verification', href: '/owner/verification', icon: NewIcon, badge: null },
  ];

  const order = ['Host Dashboard', 'Tenant Enquiries', 'Messages', 'My Properties', 'Complaints & Reviews', 'Add New Property', 'Prospective Tenants', 'Roommate Allocation', 'PG Managers', 'Staff Details', 'My Profile', 'Verification'];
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
                PG Owner Portal
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation Section */}
        <div className="space-y-1">
          <div className="px-2 pb-2 text-[11px] font-bold tracking-wider text-white/85 uppercase">
            Property Management
          </div>
          {links.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={onCloseMobile}
                className={`${['My Properties', 'PG Managers', 'My Profile'].includes(item.label) ? '!mt-5 ' : ''}flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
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
                      isActive ? 'bg-violet-100 text-violet-700' : 'bg-white text-violet-700'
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

    </div>
  );
}
