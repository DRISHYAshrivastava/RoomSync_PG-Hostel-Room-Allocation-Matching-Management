'use client';
import QuickSearch from '@/components/common/QuickSearch';
import { useExplore } from '@/lib/useExplore';

import React from 'react';
import ProfileMenu from '@/components/common/ProfileMenu';
import Link from 'next/link';
import ModeSwitch from '@/components/ops/ModeSwitch';
import LogoutButton from '@/components/common/LogoutButton';
import { useApp } from '@/context/AppContext';
import NotificationBell from '@/components/common/NotificationBell';
import { Menu, Sparkles, SlidersHorizontal } from 'lucide-react';

interface TenantHeaderProps {
  onOpenMobileMenu: () => void;
  title?: string;
  subtitle?: string;
}

export default function TenantHeader({
  onOpenMobileMenu,
  title,
  subtitle,
}: TenantHeaderProps) {
  const { tenantProfile, currentAccount, properties } = useApp();
  const found = [
    ...useExplore(properties, tenantProfile).map((p) => ({ label: `${p.name}, ${p.locality}`, href: `/tenant/rooms/${p.id}` })),
    ...[['Inbox', 'messages'], ['My enquiries', 'requests'], ['Explore rooms', 'rooms'], ['Compare rooms', 'compare'], ['Preferences', 'preferences'], ['Profile', 'profile']].map(([label, path]) => ({ label, href: `/tenant/${path}` })),
  ];
  // The saved match profile belongs to the demo tenant; any other resident sees their own account details.
  const isDemo = !currentAccount || currentAccount.id === 'tenant-demo';
  const shownName = isDemo ? tenantProfile.name : currentAccount.name;
  const shownSub = isDemo ? tenantProfile.occupation : 'Resident';
  const initials = shownName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');

  return (
    <header className="bg-white/90 backdrop-blur border-b border-violet-200 shadow-sm shadow-violet-200/50 px-4 sm:px-8 py-3 sticky top-0 z-30 text-slate-900">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile trigger & Page titles */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            className="md:hidden p-2 rounded-xl text-violet-700 hover:bg-violet-100 transition-colors"
            aria-label="Open sidebar navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="hidden min-w-0 sm:block">
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <span>{title || `Welcome Back, ${shownName.split(' ')[0]}!`}</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-sky-800 bg-sky-100 px-2 py-0.5 rounded-full border border-sky-300">
                <Sparkles className="w-3 h-3 text-sky-700" />
                Live Matching
              </span>
            </h1>
            {subtitle && (
              <p className="text-xs text-slate-500 hidden sm:block mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="hidden lg:flex absolute left-1/2 -translate-x-1/2 items-center justify-center">
          <ModeSwitch />
        </div>

        {/* Right: Quick Preference trigger & Profile Pill */}
        <div className="relative z-20 flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/tenant/preferences"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-violet-300 hover:border-violet-500 text-xs font-semibold text-slate-800 bg-white hover:bg-violet-50 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
            <span>Edit Criteria</span>
          </Link>

          <div className="lg:hidden"><ModeSwitch /></div>
          <QuickSearch items={found} />
          <NotificationBell />

          <ProfileMenu name={shownName} sub={shownSub} avatarRef={currentAccount?.avatarRef} fallbackUrl={isDemo ? tenantProfile.photoUrl : undefined} />
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
