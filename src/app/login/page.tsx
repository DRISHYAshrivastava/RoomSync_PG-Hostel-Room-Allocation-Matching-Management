'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Home, GraduationCap, Building2, ClipboardList, ShieldCheck, LogIn, Eye, EyeOff } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { UserRole } from '@/types';

const HOME: Record<UserRole, string> = { tenant: '/tenant/dashboard', owner: '/owner/dashboard', manager: '/manager/dashboard', admin: '/admin/dashboard' };

const DEMOS = [
  { role: 'tenant' as const, label: 'Tenant / Resident', email: 'tenant@demo.com', icon: GraduationCap, color: 'text-indigo-400', blurb: 'Search PGs, match roommates, then switch to Resident mode to file complaints and review your PG.' },
  { role: 'owner' as const, label: 'PG Owner', email: 'owner@demo.com', icon: Building2, color: 'text-teal-400', blurb: '6 properties, switch between them, add a new one, manage managers and see complaints.' },
  { role: 'manager' as const, label: 'PG Manager', email: 'manager@demo.com', icon: ClipboardList, color: 'text-amber-400', blurb: 'Rooms filled/vacant, residents, rent proofs, complaints and AI roommate allocation.' },
  { role: 'admin' as const, label: 'Admin', email: 'admin@demo.com', icon: ShieldCheck, color: 'text-purple-400', blurb: 'Full control: verify or remove properties, owners and managers. No tenant personal data.' },
];

export default function LoginPage() {
  const router = useRouter();
  const { login, currentAccount, isHydrated } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isHydrated && currentAccount) router.replace(HOME[currentAccount.role]);
  }, [isHydrated, currentAccount, router]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = login(email, password);
    if (!res.ok) setError(res.error);
    else router.push(HOME[res.role]);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 sm:p-8">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-navy-900 via-indigo-700 to-teal-600 flex items-center justify-center"><Home className="w-5 h-5" /></div>
          <span className="font-extrabold text-xl">Room<span className="text-indigo-400">Sync</span></span>
        </Link>
        <Link href="/" className="text-xs font-semibold text-slate-400 hover:text-white px-3 py-1.5 rounded-lg border border-slate-800">Back to home</Link>
      </div>

      <div className="max-w-5xl mx-auto mt-10 grid lg:grid-cols-2 gap-8 items-start">
        <form onSubmit={submit} className="bg-slate-800 border border-slate-700 rounded-3xl p-7 space-y-4">
          <div><h1 className="text-2xl font-black">Welcome to RoomSync</h1><p className="text-xs text-slate-400">Log in with your role&apos;s account. Your role decides which workspace opens.</p></div>
          <label className="block text-xs font-bold text-slate-300">Email
            <input type="email" required value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} placeholder="name@example.com"
              className="mt-1 w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5 text-sm" /></label>
          <label className="block text-xs font-bold text-slate-300">Password
            <div className="relative mt-1">
              <input type={show ? 'text' : 'password'} required value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} placeholder="••••"
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5 text-sm pr-10" />
              <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Show password">{show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
            </div></label>
          {error && <p className="text-xs text-rose-400 font-semibold">{error}</p>}
          <button className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl py-3 text-sm font-bold"><LogIn className="w-4 h-4" /> Log in</button>
          <p className="text-[11px] text-slate-500 text-center">New tenant? <Link href="/onboarding" className="text-indigo-400 font-bold">Create your match profile</Link></p>
        </form>

        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Demo accounts · password for all: <span className="text-white">123</span></p>
          {DEMOS.map((d) => {
            const Icon = d.icon;
            return (
              <button key={d.role} type="button" onClick={() => { setEmail(d.email); setPassword('123'); setError(''); }}
                className="w-full text-left bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-indigo-500 rounded-2xl p-4 flex gap-3 transition-colors">
                <Icon className={`w-6 h-6 shrink-0 ${d.color}`} />
                <span className="space-y-0.5">
                  <span className="block font-extrabold text-sm">{d.label}</span>
                  <span className="block text-xs text-slate-300 font-mono">{d.email} / 123</span>
                  <span className="block text-[11px] text-slate-400">{d.blurb}</span>
                </span>
              </button>
            );
          })}
          <p className="text-[11px] text-slate-500">Click a card to fill the form, then press Log in. Each role is a separate account; there is no way to hop between roles without logging out.</p>
        </div>
      </div>
    </div>
  );
}
