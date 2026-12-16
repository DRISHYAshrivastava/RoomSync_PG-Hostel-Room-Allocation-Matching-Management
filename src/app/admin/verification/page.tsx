'use client';
import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import AdminChat from '@/components/trust/AdminChat';
import Avatar from '@/components/common/Avatar';
import { getFile } from '@/lib/fileStore';
import { saveTrust, uid, useTrust, verifyStatus } from '@/lib/trust';
import { STATUS_TONE, btn } from '@/components/trust/styles';

export default function AdminVerification() {
  const { accounts } = useApp();
  const { proofs, requests, chat } = useTrust();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('All');
  const [panel, setPanel] = useState<{ id: string; kind: 'chat' | 'ask' } | null>(null);
  const [ask, setAsk] = useState('');
  const owners = accounts.filter((a) => (a.role === 'owner' || a.role === 'manager') && a.status !== 'archived');
  const statusOf = (id: string, role: string) => (role === 'manager' ? 'Manager' : verifyStatus(proofs, id));
  const shown = owners.filter((a) => (filter === 'All' || statusOf(a.id, a.role) === filter) && `${a.name} ${a.phone} ${a.email}`.toLowerCase().includes(q.toLowerCase()));
  const view = async (ref: string) => {
    const tab = window.open('', '_blank');
    const blob = await getFile(ref);
    if (tab && blob) tab.location.href = URL.createObjectURL(blob);
    else { tab?.close(); window.alert('This file could not be opened.'); }
  };
  const decide = (id: string, status: 'submitted' | 'approved' | 'rejected') => saveTrust((t) => ({ proofs: t.proofs.map((p) => (p.id === id ? { ...p, status } : p)) }));
  return (
    <div className="space-y-4 pb-16">
      <h1 className="text-2xl font-extrabold text-slate-900">Verification and chat</h1>
      <div className="flex flex-wrap gap-2">
        <input type="search" aria-label="Search people" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or phone" className="w-full max-w-xs rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
        {['All', 'Under review', 'Verified', 'Rejected', 'Not verified'].map((f) => (
          <button key={f} aria-pressed={f === filter} onClick={() => setFilter(f)} className={`${btn} ${f === filter ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}>
            {f} ({owners.filter((a) => f === 'All' || statusOf(a.id, a.role) === f).length})
          </button>
        ))}
      </div>
      {!shown.length && <p className="text-sm text-slate-600">No one matches this search.</p>}
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((a) => {
          const status = statusOf(a.id, a.role);
          const mine = panel?.id === a.id ? panel.kind : null;
          const count = chat.filter((m) => m.userId === a.id && !m.fromAdmin && !m.read).length;
          return (
            <section key={a.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <Avatar name={a.name} role={a.role} avatarRef={a.avatarRef} />
                <div className="min-w-0 flex-1"><p className="truncate font-bold text-slate-900">{a.name}</p><p className="truncate text-xs text-slate-500">{a.phone}</p></div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_TONE[status]}`}>{status}</span>
              </div>
              {proofs.filter((p) => p.ownerId === a.id).map((p) => (
                <div key={p.id} className="space-y-2 rounded-xl bg-slate-50 p-3">
                  <p className="break-all text-xs font-semibold text-slate-800">{p.name}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button className={`${btn} bg-blue-600 text-white`} onClick={() => view(p.ref)}>View</button>
                    {p.status === 'submitted' ? (<>
                      <button className={`${btn} bg-emerald-600 text-white`} onClick={() => decide(p.id, 'approved')}>Approve</button>
                      <button className={`${btn} bg-red-600 text-white`} onClick={() => decide(p.id, 'rejected')}>Reject</button>
                    </>) : (<>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_TONE[p.status === 'approved' ? 'Verified' : 'Rejected']}`}>{p.status === 'approved' ? 'Approved' : 'Rejected'}</span>
                      <button className="text-xs font-semibold text-slate-500 underline" onClick={() => decide(p.id, 'submitted')}>Undo</button>
                    </>)}
                  </div>
                </div>
              ))}
              {requests.filter((r) => r.ownerId === a.id && !r.done).map((r) => <p key={r.id} className="rounded-xl bg-amber-50 p-2 text-xs text-amber-900">Waiting for: {r.text}</p>)}
              <div className="flex gap-2">
                {a.role === 'owner' && <button className={`${btn} border border-amber-400 text-amber-800`} onClick={() => setPanel(mine === 'ask' ? null : { id: a.id, kind: 'ask' })}>Request document</button>}
                <button className={`${btn} border border-violet-400 text-violet-800`} onClick={() => setPanel(mine === 'chat' ? null : { id: a.id, kind: 'chat' })}>Chat{count > 0 && ` (${count} new)`}</button>
              </div>
              {mine === 'ask' && (
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!ask.trim()) return; saveTrust((t) => ({ requests: [...t.requests, { id: uid(), ownerId: a.id, text: ask.trim(), done: false }] })); setAsk(''); setPanel(null); }}>
                  <input aria-label="Document name" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Which document?" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 text-sm" />
                  <button className={`${btn} bg-amber-500 text-white`}>Send</button>
                </form>
              )}
              {mine === 'chat' && <AdminChat userId={a.id} asAdmin />}
            </section>
          );
        })}
      </div>
    </div>
  );
}
