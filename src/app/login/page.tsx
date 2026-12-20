'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import ThemeToggle from '@/components/common/ThemeToggle';
import { useRouter } from 'next/navigation';
import { Home, GraduationCap, LogIn, Eye, EyeOff, Sparkles, ArrowRight } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { UserRole } from '@/types';
import CatLoader from '@/components/common/CatLoader';
import RoleCards, { ROLES } from '@/components/auth/roles';

const HOME: Record<UserRole, string> = { tenant: '/tenant/dashboard', owner: '/owner/dashboard', manager: '/manager/dashboard', admin: '/admin/dashboard' };

export default function LoginPage() {
  const router = useRouter();
  const { login, currentAccount, isHydrated } = useApp();
  const [role, setRole] = useState<UserRole>('tenant');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isHydrated && currentAccount) router.replace(HOME[currentAccount.role]);
  }, [isHydrated, currentAccount, router]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = login(email, password, role);
    if (!res.ok) setError(res.error);
    else router.push(HOME[res.role]); // currentAccount is now set, so the cat shows until the dashboard opens
  };

  const meta = ROLES.find((r) => r.role === role)!;

  if (isHydrated && currentAccount) return <CatLoader fullScreen label="Signing you in…" />;

  return (
    <main className="min-h-screen bg-transparent text-slate-900 relative overflow-hidden">
      <div className="absolute -top-40 -left-32 w-[30rem] h-[30rem] rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-48 right-0 w-[34rem] h-[34rem] rounded-full bg-violet-600/20 blur-3xl pointer-events-none" />
      <header className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/roomsync-logo.webp" alt="RoomSync" width={44} height={44} className="rounded-xl bg-white object-contain" />
          <span className="font-extrabold text-xl tracking-tight">Room<span className="text-violet-700">Sync</span></span>
        </Link>
        <div className="flex items-center gap-3"><ThemeToggle /><Link href="/" className="text-sm text-slate-700 hover:text-slate-900">Back to home</Link></div>
      </header>

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-14 grid lg:grid-cols-[1.05fr_.95fr] gap-10 lg:gap-16 items-center">
        <section className="space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-300 bg-violet-400/10 px-3 py-1.5 text-xs font-bold text-violet-700"><Sparkles className="w-3.5 h-3.5"/> YOUR SPACE. YOUR PEOPLE. YOUR ROOMSYNC.</div>
          <div className="space-y-4 max-w-xl">
            <h1 className="text-4xl sm:text-5xl xl:text-6xl font-black tracking-tight leading-[1.06]">A better stay starts with <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600">the right match.</span></h1>
            <p className="text-base sm:text-lg text-slate-700 leading-relaxed">Sign in to discover accommodation, connect with property teams and keep your stay organised — all in one place.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 max-w-xl">
            <div className="rounded-2xl border border-violet-200 bg-white/80 p-4"><Home className="w-5 h-5 text-indigo-700 mb-3"/><p className="font-bold text-sm">Find your place</p><p className="text-xs text-slate-500 mt-1">Explore spaces that fit your needs.</p></div>
            <div className="rounded-2xl border border-violet-200 bg-white/80 p-4"><GraduationCap className="w-5 h-5 text-violet-700 mb-3"/><p className="font-bold text-sm">Feel at home</p><p className="text-xs text-slate-500 mt-1">Connect with compatible roommates.</p></div>
          </div>
        </section>

        <section className="w-full max-w-xl mx-auto">
          <div className="rounded-[2rem] border border-violet-200 bg-white/90 backdrop-blur-xl shadow-2xl shadow-violet-300/40 p-6 sm:p-8">
            <div className="mb-6"><p className="text-xs uppercase tracking-[.18em] text-violet-700 font-bold mb-2">Welcome back</p><h2 className="text-2xl font-black">Log in to RoomSync</h2><p className="text-sm text-slate-500 mt-1">Use your account details to continue.</p></div>
            <p className="text-xs font-bold text-slate-700 mb-2">I am logging in as</p>
            <RoleCards label="Log in as" value={role} onChange={(r) => { setRole(r); setError(''); }} />
            <form onSubmit={submit} className="space-y-4 mt-5">
              <label className="block text-sm font-semibold text-slate-700">Email address
                <input type="email" required value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} placeholder="you@example.com" className="mt-2 w-full rounded-xl bg-white border border-violet-200 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-600 focus:border-violet-400 focus:ring-2 focus:ring-violet-300 outline-none" />
              </label>
              <label className="block text-sm font-semibold text-slate-700">Password
                <div className="relative mt-2">
                  <input type={show ? 'text' : 'password'} required value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} placeholder="Enter your password" className="w-full rounded-xl bg-white border border-violet-200 px-4 py-3 pr-12 text-sm text-slate-900 placeholder:text-slate-600 focus:border-violet-400 focus:ring-2 focus:ring-violet-300 outline-none" />
                  <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}</button>
                </div>
              </label>
              {error && <p role="alert" className="text-sm text-rose-600 font-semibold">{error}</p>}
              <button className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-sky-600 to-violet-600 hover:from-sky-700 hover:to-violet-700 text-white rounded-xl py-3.5 text-sm font-extrabold shadow-lg shadow-violet-300/50"><LogIn className="w-4 h-4"/> Log in <ArrowRight className="w-4 h-4"/></button>
              <button type="button" onClick={() => { setEmail(meta.demoEmail); setPassword('123'); setError(''); }} className="w-full text-xs font-bold text-slate-600 hover:text-violet-700">Use demo {meta.label.toLowerCase()} login</button>
              {role === 'admin'
                ? <p className="text-xs text-slate-500 text-center">Admin accounts are created by the RoomSync platform team and cannot be self-registered.</p>
                : <p className="text-xs text-slate-500 text-center">New {role === 'tenant' ? 'tenant' : role}? <Link href={`/register?role=${role}`} className="text-violet-700 font-bold hover:text-slate-900">Create {role === 'tenant' ? 'a tenant' : `an ${role === 'owner' ? 'owner' : 'a manager'}`} account</Link></p>}
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
