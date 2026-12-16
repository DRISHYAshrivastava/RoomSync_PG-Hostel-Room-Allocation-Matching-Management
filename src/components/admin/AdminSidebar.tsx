'use client';
import { useInboxUnread } from '@/components/messages/useUnread';
import { ShieldCheck as NewIcon } from 'lucide-react';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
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
  const pathname = usePathname();
  const { resetDemoData } = useApp();

  const inboxUnread = useInboxUnread();
  const links = [
    { label: 'Inbox', href: '/admin/messages', icon: NewIcon, badge: inboxUnread > 0 ? `${inboxUnread}` : null },
    { label: 'Reports', href: '/admin/reports', icon: NewIcon, badge: null },
    { label: 'Verification & Chat', href: '/admin/verification', icon: NewIcon, badge: null },
    {
      label: 'System Overview',
      href: '/admin/dashboard',
      icon: LayoutDashboard,
      badge: 'Live',
    },
    {
      label: 'Platform Users',
      href: '/admin/users',
      icon: Users,
      badge: null,
    },
    {
      label: 'Property Listings',
      href: '/admin/listings',
      icon: Building,
      badge: 'Verified',
    },
  ];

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
                Admin Control Panel
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <div className="space-y-1">
          <div className="px-2 pb-2 text-[11px] font-bold tracking-wider text-white/85 uppercase">
            Platform Supervision
          </div>
          {links.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={onCloseMobile}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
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
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-white text-violet-700">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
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
