'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Field, btnPrimary, inputCls } from '@/components/workspace/ui';

const MIN = 6;

function PasswordFields({ password, confirm, onPassword, onConfirm }: { password: string; confirm: string; onPassword: (v: string) => void; onConfirm: (v: string) => void }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <Field label="Create a password" hint={`At least ${MIN} characters.`}>
        <span className="relative block">
          <input className={`${inputCls} pr-10`} type={show ? 'text' : 'password'} value={password} onChange={(e) => onPassword(e.target.value)} autoComplete="new-password" minLength={MIN} required />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
        </span>
      </Field>
      <Field label="Confirm password"><input className={inputCls} type={show ? 'text' : 'password'} value={confirm} onChange={(e) => onConfirm(e.target.value)} autoComplete="new-password" required /></Field>
    </>
  );
}

function useBasics() {
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (v: string) => { setF((x) => ({ ...x, [k]: v })); setErr(''); };
  return { f, set, err, setErr };
}

const Err = ({ m }: { m: string }) => (m ? <p role="alert" className="rounded-xl bg-rose-50 p-2 text-xs font-bold text-rose-700">{m}</p> : null);
const Basics = ({ f, set }: ReturnType<typeof useBasics>) => (
  <>
    <Field label="Full name"><input className={inputCls} value={f.name} onChange={(e) => set('name')(e.target.value)} autoComplete="name" required /></Field>
    <Field label="Your email (this is your login ID)"><input className={inputCls} type="email" value={f.email} onChange={(e) => set('email')(e.target.value)} autoComplete="email" required /></Field>
    <Field label="Phone"><input className={inputCls} value={f.phone} onChange={(e) => set('phone')(e.target.value)} inputMode="tel" autoComplete="tel" required /></Field>
  </>
);

/** Owner and tenant accounts are created straight away, then the person is signed in. */
export function AccountForm({ kind }: { kind: 'owner' | 'tenant' }) {
  const router = useRouter();
  const { registerOwner, registerTenant, login } = useApp();
  const b = useBasics();
  const { f, setErr } = b;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.password !== f.confirm) return setErr('The two passwords do not match.');
    const r = (kind === 'owner' ? registerOwner : registerTenant)({ name: f.name, email: f.email, phone: f.phone, password: f.password });
    if (!r.ok) return setErr(r.error);
    const res = login(f.email, f.password, kind);
    if (!res.ok) return setErr(res.error);
    router.push(kind === 'owner' ? '/owner/rooms/add' : '/onboarding');
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-xs text-slate-600">{kind === 'owner' ? 'Create your owner account, then add your first property. Managers can then register under your email.' : 'Create your account, then answer a few questions so we can match you with the right PG and roommates.'}</p>
      <Basics {...b} />
      <PasswordFields password={f.password} confirm={f.confirm} onPassword={b.set('password')} onConfirm={b.set('confirm')} />
      <Err m={b.err} />
      <button className={`${btnPrimary} w-full py-3`}>Create {kind} account</button>
    </form>
  );
}

/** A manager must name the owner by email, so the request always reaches one specific owner. */
export function ManagerForm() {
  const { submitManagerRegistration } = useApp();
  const b = useBasics();
  const { f, setErr } = b;
  const [ownerEmail, setOwnerEmail] = useState('');
  const [sentTo, setSentTo] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.password !== f.confirm) return setErr('The two passwords do not match.');
    const r = submitManagerRegistration({ name: f.name, email: f.email, phone: f.phone, password: f.password, ownerEmail });
    if (!r.ok) return setErr(r.error);
    setSentTo(ownerEmail.trim().toLowerCase());
  };
  if (sentTo) return (
    <div className="space-y-3 text-center">
      <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
      <h2 className="text-xl font-black">Request sent to your owner</h2>
      <p className="text-sm text-slate-700">We notified the owner with email <b>{sentTo}</b>. Once they approve you and assign a property, log in as <b>Manager</b> with the email and password you just chose. Until then you cannot log in or see any property.</p>
      <Link href="/login" className="inline-block text-sm font-bold text-violet-700 underline">Back to login</Link>
    </div>
  );
  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-xs text-slate-600">A manager always works for an owner. Enter your owner&apos;s email so your request reaches the right person. They approve you and choose which properties you manage.</p>
      <Field label="Owner's email (the owner must already have a RoomSync owner account)"><input className={inputCls} type="email" value={ownerEmail} onChange={(e) => { setOwnerEmail(e.target.value); setErr(''); }} placeholder="owner@example.com" required /></Field>
      <Basics {...b} />
      <PasswordFields password={f.password} confirm={f.confirm} onPassword={b.set('password')} onConfirm={b.set('confirm')} />
      <Err m={b.err} />
      <button className={`${btnPrimary} w-full py-3`}>Send request to owner</button>
    </form>
  );
}
