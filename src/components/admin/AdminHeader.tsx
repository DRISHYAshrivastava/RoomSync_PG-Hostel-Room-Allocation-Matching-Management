'use client';

import React from 'react';
import Link from 'next/link';
import { Menu, ShieldCheck, Sparkles, RotateCcw } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import NotificationBell from '@/components/common/NotificationBell';
import LogoutButton from '@/components/common/LogoutButton';

interface AdminHeaderProps {
  onOpenMobileMenu: () => void;
  title?: string;
  subtitle?: string;
}

export default function AdminHeader({
  onOpenMobileMenu,
  title,
  subtitle,
}: AdminHeaderProps) {
  const { resetDemoData } = useApp();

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
              <span>{title || 'Platform administration'}</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-violet-800 bg-violet-100 px-2 py-0.5 rounded-full border border-violet-300">
                Full control
              </span>
            </h1>
            {subtitle && (
              <p className="text-xs text-slate-600 hidden sm:block mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right: Sandbox reset */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (window.confirm('Reset all demo state to fresh mock data?')) {
                resetDemoData();
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-violet-300 bg-white hover:bg-violet-50 text-violet-700 text-xs font-bold transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset demo data</span>
          </button>
          <NotificationBell />
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
