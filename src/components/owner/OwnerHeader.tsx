'use client';
import QuickSearch from '@/components/common/QuickSearch';
import { useTrust, verifyStatus } from '@/lib/trust';

import React from 'react';
import Link from 'next/link';
import { Menu, Plus } from 'lucide-react';
import NotificationBell from '@/components/common/NotificationBell';
import LogoutButton from '@/components/common/LogoutButton';
import Avatar from '@/components/common/Avatar';
import { useApp } from '@/context/AppContext';
import PropertySwitcher from '@/components/ops/PropertySwitcher';

interface OwnerHeaderProps {
  onOpenMobileMenu: () => void;
  title?: string;
  subtitle?: string;
}

export default function OwnerHeader({
  onOpenMobileMenu,
  title,
  subtitle,
}: OwnerHeaderProps) {
  const { currentAccount, properties } = useApp();
  const found = [
    ...properties.filter((p) => p.ownerId === currentAccount?.id).map((p) => ({ label: p.name, href: `/owner/property/${p.id}` })),
    ...[['Enquiries', 'requests'], ['Messages', 'messages'], ['My properties', 'rooms'], ['Add property', 'rooms/add'], ['Complaints and reviews', 'complaints'], ['Managers', 'managers'], ['Staff', 'staff'], ['Verification', 'verification'], ['Profile', 'profile']].map(([label, path]) => ({ label, href: `/owner/${path}` })),
  ];
  const status = verifyStatus(useTrust().proofs, currentAccount?.id);
  return (
    <header className="bg-white/90 backdrop-blur border-b border-violet-200 shadow-sm shadow-violet-200/50 px-4 sm:px-8 py-3 sticky top-0 z-30 text-slate-900">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile trigger & Page titles */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            className="md:hidden p-2 rounded-xl text-violet-700 hover:bg-violet-100 transition-colors"
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span>{title || 'Welcome back, Demo Owner'}</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-sky-800 bg-sky-100 px-2 py-0.5 rounded-full border border-sky-300">
                {status}
              </span>
            </h1>
            {subtitle && (
              <p className="text-xs text-slate-600 hidden sm:block mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right: Quick actions & Link to Add Property */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            href="/owner/rooms/add"
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 hover:from-sky-700 hover:to-violet-700 text-white font-bold text-xs shadow-md shadow-violet-300/50 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Property</span>
          </Link>

          <QuickSearch items={found} />
          <NotificationBell />
          {currentAccount && <Link href="/owner/profile" aria-label="My profile"><Avatar name={currentAccount.name} role="owner" avatarRef={currentAccount.avatarRef} size="h-8 w-8 text-[11px]" /></Link>}
          <LogoutButton />
        </div>
      </div>
      <div className="flex items-center gap-3 mt-2.5 flex-wrap"><PropertySwitcher /></div>
    </header>
  );
}
