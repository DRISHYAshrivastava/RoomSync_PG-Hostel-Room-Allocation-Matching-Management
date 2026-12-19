'use client';

import React, { useRef, useState } from 'react';
import { Camera, Trash2, Phone, Mail } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import Avatar from '@/components/common/Avatar';
import { storeAvatar, discardAvatar, validateAvatar } from '@/lib/avatar';

/** Shared by owner, manager and resident: change your own photo, name and phone. Email is read-only. */
export default function ProfileSettings({ fallbackUrl }: { fallbackUrl?: string }) {
  const { currentAccount, updateProfile } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(currentAccount?.name ?? '');
  const [phone, setPhone] = useState(currentAccount?.phone ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!currentAccount) return null;
  const me = currentAccount;

  const onFile = async (file?: File) => {
    if (!file) return;
    setError(null);
    const bad = validateAvatar(file); if (bad) { setError(bad); return; }
    setBusy(true);
    try {
      const key = await storeAvatar(me.id, file);
      const old = me.avatarRef;
      const res = updateProfile({ avatarRef: key });
      if (res.ok) void discardAvatar(old); else { void discardAvatar(key); setError(res.error); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save the photo.'); }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = ''; }
  };
  const remove = () => { const old = me.avatarRef; const r = updateProfile({ avatarRef: null }); if (r.ok) void discardAvatar(old); else setError(r.error); };
  const save = (e: React.FormEvent) => { e.preventDefault(); setError(null); const r = updateProfile({ name, phone }); if (!r.ok) setError(r.error); };
  const dirty = name.trim() !== me.name || phone.trim() !== me.phone;

  return (
    <section className="bg-white border border-violet-200 rounded-2xl p-5 text-slate-900 space-y-5" aria-label="Profile settings">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={me.name} role={me.role} avatarRef={me.avatarRef} fallbackUrl={fallbackUrl} size="h-20 w-20 text-xl" />
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="avatar-file" onChange={(e) => onFile(e.target.files?.[0])} />
            <label htmlFor="avatar-file" className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600 cursor-pointer"><Camera className="w-3.5 h-3.5" />{busy ? 'Saving…' : me.avatarRef ? 'Change photo' : 'Upload photo'}</label>
            {me.avatarRef && <button type="button" onClick={remove} className="inline-flex items-center gap-1 rounded-[10px] border border-rose-200 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" />Remove</button>}
          </div>
          <p className="text-[11px] text-slate-600">JPG, PNG or WEBP up to 5 MB. It is cropped to a square. Photos are kept in this browser (prototype, no server).</p>
        </div>
      </div>
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2 text-xs">
        <label className="block"><span className="font-bold text-slate-700">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-violet-300 px-3 py-2 text-sm text-slate-900" maxLength={60} /></label>
        <label className="block"><span className="font-bold text-slate-700 flex items-center gap-1"><Phone className="w-3 h-3" />Phone</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" className="mt-1 w-full rounded-xl border border-violet-300 px-3 py-2 text-sm text-slate-900" /></label>
        <p className="sm:col-span-2 flex items-center gap-1 text-slate-600"><Mail className="w-3 h-3" />{me.email} (email cannot be changed here)</p>
        {error && <p role="alert" className="sm:col-span-2 text-rose-700 font-semibold">{error}</p>}
        <div className="sm:col-span-2"><button disabled={!dirty} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600 disabled:opacity-40">Save profile</button></div>
      </form>
    </section>
  );
}
