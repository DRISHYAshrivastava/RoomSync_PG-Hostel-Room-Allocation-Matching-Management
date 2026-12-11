'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { UserRole } from '@/types';

export default function RoleGuard({ allow, children }: { allow: UserRole; children: React.ReactNode }) {
  const { isHydrated, currentAccount } = useApp();
  const router = useRouter();
  const ok = !!currentAccount && currentAccount.role === allow;

  useEffect(() => {
    if (isHydrated && !ok) router.replace('/login');
  }, [isHydrated, ok, router]);

  if (!isHydrated || !ok) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-400 text-sm">
        Checking your session…
      </div>
    );
  }
  return <>{children}</>;
}
