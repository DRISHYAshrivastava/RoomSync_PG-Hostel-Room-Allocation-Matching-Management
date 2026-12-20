'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useApp } from '@/context/AppContext';

// Same button, same top-right spot, in every portal header.
export default function LogoutButton(_props: { dark?: boolean }) {
  const { logout, currentAccount } = useApp();
  const router = useRouter();
  return (
    <button
      onClick={() => {
        logout();
        router.push('/login');
      }}
      title={currentAccount ? `Logged in as ${currentAccount.email}` : 'Log out'}
      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-violet-600 hover:from-sky-700 hover:to-violet-700 shadow-md shadow-violet-300/50"
    >
      <LogOut className="w-3.5 h-3.5" />
      <span>Log out</span>
    </button>
  );
}
