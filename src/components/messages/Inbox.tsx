'use client';
import { Suspense, useState } from 'react';
import MessagesView from '@/components/messages/MessagesView';
import AdminChat from '@/components/trust/AdminChat';
import EnquiryChat from '@/components/trust/EnquiryChat';
import Avatar from '@/components/common/Avatar';
import CallButton from '@/components/common/CallButton';
import { useApp } from '@/context/AppContext';
import { presence, useTrust } from '@/lib/trust';

type Tab = 'Direct' | 'Enquiries' | 'Admin' | 'Owners and managers';

// One inbox with the same layout on every portal.
export default function Inbox() {
  const { currentAccount, accounts, enquiries, properties, activePropertyId } = useApp();
  const { chat, seen } = useTrust();
  const [picked, setPicked] = useState<Tab | null>(null);
  const [person, setPerson] = useState('');
  if (!currentAccount) return null;
  const { role, id: me } = currentAccount;
  const tabs: Tab[] = role === 'owner' ? ['Direct', 'Enquiries', 'Admin'] : role === 'tenant' ? ['Direct', 'Enquiries'] : role === 'manager' ? ['Direct', 'Admin'] : ['Owners and managers'];
  const tab = picked ?? tabs[0];
  const mine = enquiries.filter((e) => role === 'tenant' ? e.tenantId === me
    : properties.some((p) => p.id === e.propertyId && p.ownerId === me) && (activePropertyId === 'all' || e.propertyId === activePropertyId));
  const people = accounts.filter((a) => (a.role === 'owner' || a.role === 'manager') && a.status === 'active');
  const unread = (thread: string, fromOther: boolean) => chat.filter((m) => m.userId === thread && m.fromAdmin === fromOther && !m.read).length;
  const count = (t: Tab) => t === 'Admin' ? unread(me, true) : t === 'Enquiries' ? mine.reduce((n, e) => n + unread(`enq:${e.id}`, role === 'tenant'), 0) : 0;
  const card = 'rounded-2xl border border-violet-200 bg-white p-4';
  return (
    <div className="space-y-3 pb-10">
      <h1 className="text-2xl font-black text-slate-900">Inbox</h1>
      {tabs.length > 1 && (
        <div role="tablist" className="flex gap-2">
          {tabs.map((t) => (
            <button key={t} role="tab" aria-selected={t === tab} onClick={() => setPicked(t)} className={`rounded-full px-4 py-1.5 text-xs font-bold ${t === tab ? 'bg-violet-600 text-white' : 'border border-violet-200 bg-white text-slate-700'}`}>
              {t}{count(t) > 0 && ` (${count(t)})`}
            </button>
          ))}
        </div>
      )}
      {tab === 'Direct' && <Suspense fallback={<p className="text-sm">Loading messages…</p>}><MessagesView /></Suspense>}
      {tab === 'Enquiries' && (mine.length ? mine.map((e) => (
        <section key={e.id} className={card}>
          <p className="text-sm font-extrabold">{role === 'tenant' ? e.propertyName : `${e.tenantName}, ${e.propertyName}`}</p>
          <p className="text-xs text-slate-600">{e.message}</p>
          <EnquiryChat id={e.id} propertyId={e.propertyId} tenantId={e.tenantId} asOwner={role === 'owner'} />
        </section>
      )) : <p className={`${card} text-sm`}>No enquiries yet.</p>)}
      {tab === 'Admin' && <section className={card}><AdminChat userId={me} /></section>}
      {tab === 'Owners and managers' && (
        <div className="grid gap-3 md:grid-cols-[16rem_1fr]">
          <div className={`${card} space-y-1`}>
            {people.map((a) => (
              <button key={a.id} onClick={() => setPerson(a.id)} className={`flex w-full items-center gap-2 rounded-xl p-2 text-left text-xs ${person === a.id ? 'bg-violet-100' : 'hover:bg-violet-50'}`}>
                <Avatar name={a.name} role={a.role} avatarRef={a.avatarRef} size="h-8 w-8 text-[11px]" />
                <span className="min-w-0 flex-1"><b className="block truncate">{a.name}</b><span className="text-slate-500">{a.role}, {presence(seen[a.id])}</span></span>
                {unread(a.id, false) > 0 && <b className="text-rose-600">{unread(a.id, false)}</b>}
              </button>
            ))}
          </div>
          <section className={`${card} space-y-2`}>
            {people.filter((a) => a.id === person).map((a) => (
              <div key={a.id} className="space-y-2"><CallButton label={`Call ${a.role}`} phone={a.phone} name={a.name} /><AdminChat userId={a.id} asAdmin /></div>
            ))}
            {!person && <p className="text-sm text-slate-600">Choose a person to chat with.</p>}
          </section>
        </div>
      )}
    </div>
  );
}
