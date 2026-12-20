'use client';
import { ShieldCheck as NewIcon } from 'lucide-react';
import SidebarNav, { type NavGroup } from '@/components/nav/SidebarNav';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useApp } from '@/context/AppContext';
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Building,
  RotateCcw,
  Sparkles,
  Home,
  CheckCircle2,
  Award,
} from 'lucide-react';

interface AdminSidebarProps {
  onCloseMobile?: () => void;
}

export default function AdminSidebar({ onCloseMobile }: AdminSidebarProps) {
  const { resetDemoData, listingReports } = useApp();
  const pendingReports = listingReports.filter((r) => r.status === 'pending').length;

  const groups: NavGroup[] = [
    { title: 'Overview', icon: LayoutDashboard, items: [
      { label: 'System Overview', href: '/admin/dashboard', icon: LayoutDashboard, badge: 'Live' },
    ] },
    { title: 'Moderation', icon: ShieldCheck, items: [
      { label: 'Reports', href: '/admin/reports', icon: NewIcon, badge: pendingReports > 0 ? String(pendingReports) : null, prefixes: ['/admin/reports/'] },
      { label: 'Verification', href: '/admin/verification', icon: NewIcon },
    ] },
    { title: 'Platform', icon: Building, items: [
      { label: 'Platform Users', href: '/admin/users', icon: Users },
      { label: 'Property Listings', href: '/admin/listings', icon: Building, badge: 'Verified' },
    ] },
  ];
  void Sparkles; void Home; void CheckCircle2;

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
                Admin Control Panel
              </span>
            </div>
          </Link>
        </div>

        <SidebarNav groups={groups} label="Admin navigation" onNavigate={onCloseMobile} />
      </div>

      {/* Academic Prototype Footnote & Demo Reset */}
      <div className="mt-6 pt-4 border-t border-white/30 px-2 space-y-3">
        <div className="p-3 rounded-xl bg-white/15 border border-white/30 text-xs">
          <div className="flex items-center gap-1.5 text-white font-bold mb-1">
            <Award className="w-3.5 h-3.5" />
            <span>Privacy by design</span>
          </div>
          <p className="text-[11px] text-white/90 leading-snug">
            Admins see platform-level data only. Tenant personal data is hidden for privacy.
          </p>
        </div>

        <button
          onClick={() => {
            if (window.confirm('Reset all demo state to fresh mock data?')) {
              resetDemoData();
            }
          }}
          className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white hover:bg-violet-50 text-violet-700 text-xs font-bold transition-all border border-white"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset demo data</span>
        </button>
      </div>
    </div>
  );
}
