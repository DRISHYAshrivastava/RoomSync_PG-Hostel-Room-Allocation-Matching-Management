'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function LogoutButton({ dark = true }: { dark?: boolean }) {
  const { logout, currentAccount } = useApp();
  const router = useRouter();
  return (
    <button
      onClick={() => {
        logout();
        router.push('/login');
      }}
      title={currentAccount ? `Logged in as ${currentAccount.email}` : 'Log out'}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
        dark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
      }`}
    >
      <LogOut className="w-3.5 h-3.5" />
      <span className="hidden sm:inline">Log out</span>
    </button>
  );
}
