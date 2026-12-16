'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Field, btnPrimary, inputCls } from '@/components/workspace/ui';

/** Public form. It only creates a pending request: no account, no login and no property access until the owner approves. */
export default function RegisterManager() {
  const { properties, submitManagerRegistration } = useApp();
  const owners = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of properties) if (!m.has(p.ownerId)) m.set(p.ownerId, p.ownerName);
    return [...m.entries()];
  }, [properties]);
  const [f, setF] = useState({ name: '', email: '', phone: '', ownerId: '' });
  const [picked, setPicked] = useState<string[]>([]);
  const [err, setErr] = useState(''); const [sent, setSent] = useState(false);
  const ownerProps = properties.filter((p) => p.ownerId === f.ownerId);

  if (sent) return (
    <main className="mx-auto max-w-md p-6"><div className="rounded-2xl border border-violet-200 bg-white p-6 text-center text-slate-900">
      <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" /><h1 className="mt-2 text-xl font-black">Request sent</h1>
      <p className="mt-2 text-sm text-slate-700">Your request is waiting for the owner. You cannot log in or see any property until it is approved.</p>
      <Link href="/login" className="mt-4 inline-block text-sm font-bold text-violet-700 underline">Back to login</Link></div></main>
  );
  return (
    <main className="mx-auto max-w-lg p-4 sm:p-6">
      <form className="space-y-4 rounded-2xl border border-violet-200 bg-white p-5 text-slate-900" onSubmit={(e) => { e.preventDefault(); const r = submitManagerRegistration({ ...f, requestedPropertyIds: picked }); if (r.ok) setSent(true); else setErr(r.error); }}>
        <div><h1 className="text-2xl font-black">Register as a PG manager</h1><p className="mt-1 text-xs text-slate-600">The owner reviews your request and chooses which properties you manage. Until then your account does not exist.</p></div>
        <Field label="Full name"><input className={inputCls} value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setErr(''); }} required /></Field>
        <Field label="Email"><input className={inputCls} type="email" value={f.email} onChange={(e) => { setF({ ...f, email: e.target.value }); setErr(''); }} required /></Field>
        <Field label="Phone"><input className={inputCls} value={f.phone} onChange={(e) => { setF({ ...f, phone: e.target.value }); setErr(''); }} inputMode="tel" required /></Field>
        <Field label="Owner you will work for"><select className={inputCls} value={f.ownerId} onChange={(e) => { setF({ ...f, ownerId: e.target.value }); setPicked([]); setErr(''); }} required><option value="">Select an owner</option>{owners.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></Field>
        {ownerProps.length > 0 && <fieldset><legend className="text-xs font-bold text-slate-800">Properties you would like to manage (optional)</legend><div className="mt-1 space-y-1">{ownerProps.map((p) => <label key={p.id} className="flex items-center gap-2 text-xs text-slate-800"><input type="checkbox" checked={picked.includes(p.id)} onChange={() => setPicked(picked.includes(p.id) ? picked.filter((x) => x !== p.id) : [...picked, p.id])} />{p.name}</label>)}</div></fieldset>}
        {err && <p role="alert" className="rounded-xl bg-rose-50 p-2 text-xs font-bold text-rose-700">{err}</p>}
        <button className={`${btnPrimary} w-full py-3`}>Send request</button>
        <p className="text-center text-xs"><Link href="/login" className="font-bold text-violet-700 underline">Already approved? Log in</Link></p>
      </form>
    </main>
  );
}
