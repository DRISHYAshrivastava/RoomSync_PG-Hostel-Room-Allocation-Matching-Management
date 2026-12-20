'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import ThemeToggle from '@/components/common/ThemeToggle';
import { useApp } from '@/context/AppContext';
import RoleCards, { ROLES } from '@/components/auth/roles';
import { AccountForm, ManagerForm } from '@/components/auth/RegisterForms';
import CatLoader from '@/components/common/CatLoader';
import type { UserRole } from '@/types';

const HOME: Record<UserRole, string> = { tenant: '/tenant/dashboard', owner: '/owner/dashboard', manager: '/manager/dashboard', admin: '/admin/dashboard' };
const SIGNUP_ROLES = ROLES.filter((r) => r.role !== 'admin');

export default function RegisterClient({ initialRole }: { initialRole: 'tenant' | 'manager' | 'owner' }) {
  const router = useRouter();
  const { currentAccount, storeReady } = useApp();
  const [role, setRole] = useState<UserRole>(initialRole);
  const arrivedSignedIn = useRef<boolean | null>(null);

  // Only someone who arrives already signed in is sent to their dashboard. A person who has just created
  // an account here is taken on by the form itself (owner: add property, tenant: match quiz).
  useEffect(() => {
    if (!storeReady || arrivedSignedIn.current !== null) return;
    arrivedSignedIn.current = !!currentAccount;
    if (currentAccount) router.replace(HOME[currentAccount.role]);
  }, [storeReady, currentAccount, router]);

  if (storeReady && currentAccount) return <CatLoader fullScreen label="Opening your dashboard…" />;

  return (
    <main className="min-h-screen bg-transparent text-slate-900">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/roomsync-logo.webp" alt="RoomSync" width={40} height={40} className="rounded-xl bg-white object-contain" />
          <span className="text-xl font-extrabold tracking-tight">Room<span className="text-violet-700">Sync</span></span>
        </Link>
        <div className="flex items-center gap-3"><ThemeToggle /><Link href="/login" className="text-sm font-bold text-violet-700 hover:text-slate-900">Log in</Link></div>
      </header>
      <div className="mx-auto max-w-xl px-4 pb-12">
        <div className="space-y-5 rounded-[2rem] border border-violet-200 bg-white/90 p-6 shadow-2xl shadow-violet-300/40 sm:p-8">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-[.18em] text-violet-700">Join RoomSync</p>
            <h1 className="text-2xl font-black">Create your account</h1>
          </div>
          <div>
            <p className="mb-2 text-xs font-bold text-slate-700">I want to sign up as</p>
            <RoleCards label="Sign up as" roles={SIGNUP_ROLES} value={role} onChange={setRole} />
            <p className="mt-2 text-[11px] text-slate-600">Admin accounts are created by the RoomSync platform team.</p>
          </div>
          {role === 'manager' ? <ManagerForm key="m" /> : <AccountForm key={role} kind={role === 'owner' ? 'owner' : 'tenant'} />}
          <p className="text-center text-xs text-slate-600">Already have an account? <Link href="/login" className="font-bold text-violet-700 underline">Log in</Link></p>
        </div>
      </div>
    </main>
  );
}
