'use client';

import React, { useState } from 'react';
import { Search, ShieldAlert, History, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import StatusBadge from '@/components/ops/StatusBadge';

type Dialog = { kind: 'toggle' | 'remove' | 'history'; id: string } | null;
const ACTION_TEXT = { suspend: 'Suspended', reactivate: 'Reactivated', remove: 'Removed' } as const;
const stamp = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** People: role, status and the audit history of every account. Passwords and private documents are never shown. */
export default function AdminUsersPage() {
  const { accounts, properties, toggleSuspend, removeAccount, accountActions } = useApp();
  const [q, setQ] = useState('');
  const [role, setRole] = useState<'all' | 'owner' | 'manager' | 'tenant'>('all');
  const [status, setStatus] = useState<'all' | 'active' | 'suspended' | 'archived'>('all');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [reason, setReason] = useState('');

  const staff = accounts.filter((a) => a.role !== 'admin' && (role === 'all' || a.role === role) &&
    (status === 'all' ? a.status !== 'archived' : a.status === status) &&
    (a.name + a.email + a.phone).toLowerCase().includes(q.toLowerCase()));
  const target = accounts.find((a) => a.id === dialog?.id);
  const close = () => { setDialog(null); setReason(''); };
  const nameOf = (id: string) => accounts.find((a) => a.id === id)?.name ?? 'Account';
  const propName = (id: string) => properties.find((p) => p.id === id)?.name ?? 'a property';
  const counts = { active: accounts.filter((a) => a.role !== 'admin' && a.status === 'active').length, suspended: accounts.filter((a) => a.role !== 'admin' && a.status === 'suspended').length, archived: accounts.filter((a) => a.role !== 'admin' && a.status === 'archived').length };

  const history = target ? [
    ...(target.createdAt ? [{ at: target.createdAt, text: 'Account created', note: '' }] : []),
    ...(target.assignmentHistory ?? []).map((e) => ({ at: e.at, text: `${e.action === 'assigned' ? 'Assigned to' : 'Removed from'} ${propName(e.propertyId)}`, note: `by ${nameOf(e.by)}` })),
    ...accountActions.filter((x) => x.accountId === target.id).map((x) => ({ at: x.at, text: `${ACTION_TEXT[x.action]} by ${nameOf(x.actorId)} (${x.actorRole})`, note: x.reason })),
    ...(target.archivedAt && !accountActions.some((x) => x.accountId === target.id && x.action === 'remove') ? [{ at: target.archivedAt, text: 'Account removed', note: target.archivedBy ? `by ${nameOf(target.archivedBy)}` : '' }] : []),
  ].sort((a, b) => b.at.localeCompare(a.at)) : [];

  const confirm = () => {
    if (!target || !dialog) return;
    const r = dialog.kind === 'remove' ? removeAccount(target.id, reason) : toggleSuspend(target.id, reason);
    if (r.ok) close();
  };

  return (
    <div className="space-y-5 pb-16 text-slate-800">
      <div>
        <h2 className="text-2xl font-black text-slate-900">People</h2>
        <p className="text-xs text-slate-500">Suspend or remove any owner, PG manager or tenant, with a reason that is saved in their audit history. Removing an owner also removes their properties and managers. Passwords and private documents are never shown here.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative"><Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or phone" className="pl-9 pr-3 py-2 rounded-xl border border-violet-200 bg-white text-xs text-slate-900" /></div>
        {(['all', 'owner', 'manager', 'tenant'] as const).map((r) => (
          <button key={r} onClick={() => setRole(r)} className={`px-3 py-2 rounded-xl text-xs font-bold capitalize ${role === r ? 'bg-violet-600 text-white' : 'bg-violet-50 text-slate-700'}`}>{r === 'all' ? 'All roles' : r + 's'}</button>))}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {([['all', 'Current accounts'], ['active', `Active (${counts.active})`], ['suspended', `Suspended (${counts.suspended})`], ['archived', `Removed (${counts.archived})`]] as const).map(([k, l]) => (
          <button key={k} aria-pressed={status === k} onClick={() => setStatus(k)} className={`px-3 py-1.5 rounded-xl text-[11px] font-bold ${status === k ? 'bg-indigo-600 text-white' : 'bg-white border border-violet-200 text-slate-700'}`}>{l}</button>))}
      </div>
      <div className="bg-white border border-violet-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-slate-500 uppercase text-[10px]"><tr>{['Name', 'Role', 'Email', 'Phone', 'Property access', 'Status', 'Actions'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {staff.map((a) => {
              const props = a.role === 'owner' ? properties.filter((p) => p.ownerId === a.id) : properties.filter((p) => a.propertyIds?.includes(p.id));
              return (
                <tr key={a.id} className="border-t border-violet-200">
                  <td className="px-4 py-3 font-bold text-slate-900">{a.name}</td>
                  <td className="px-4 capitalize">{a.role === 'manager' ? 'PG manager' : a.role === 'owner' ? 'PG owner' : 'Tenant'}</td>
                  <td className="px-4 text-slate-500">{a.email}</td>
                  <td className="px-4 whitespace-nowrap">{a.phone ? <a href={`tel:${a.phone}`} className="font-bold text-violet-700">{a.phone}</a> : 'Not given'}</td>
                  <td className="px-4 text-slate-700">{props.length ? props.map((p) => p.name).slice(0, 2).join(', ') + (props.length > 2 ? ` +${props.length - 2}` : '') : 'None'}</td>
                  <td className="px-4"><StatusBadge value={a.status === 'archived' ? 'closed' : a.status} />{a.status === 'archived' && <span className="ml-1 text-[10px] font-bold uppercase text-slate-600">removed</span>}</td>
                  <td className="px-4 space-x-1 whitespace-nowrap">
                    {a.status !== 'archived' && <button className="btn-mini bg-amber-600" onClick={() => setDialog({ kind: 'toggle', id: a.id })}>{a.status === 'active' ? 'Suspend' : 'Reactivate'}</button>}
                    {a.status !== 'archived' && <button className="btn-mini bg-rose-600" onClick={() => setDialog({ kind: 'remove', id: a.id })}>Remove</button>}
                    <button className="btn-mini bg-slate-700" onClick={() => setDialog({ kind: 'history', id: a.id })}><History className="inline w-3 h-3 mr-1" />History</button>
                  </td>
                </tr>
              );
            })}
            {staff.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-600">No one matches these filters.</td></tr>}
          </tbody>
        </table>
      </div>

      {target && dialog && (
        <div role="dialog" aria-modal="true" aria-label={dialog.kind === 'history' ? `History of ${target.name}` : 'Confirm account action'} className="fixed inset-0 z-50 bg-indigo-950/70 flex items-center justify-center p-4" onClick={close}>
          <div className="bg-white border border-violet-200 rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-4" onClick={(e) => e.stopPropagation()}>
            {dialog.kind === 'history' ? (
              <>
                <div className="flex items-start justify-between gap-3"><div><h3 className="font-black text-slate-900 text-lg">{target.name}</h3>
                  <p className="text-xs text-slate-600 capitalize">{target.role === 'manager' ? 'PG manager' : target.role === 'owner' ? 'PG owner' : 'Tenant'} · <StatusBadge value={target.status === 'archived' ? 'closed' : target.status} /></p></div>
                  <button aria-label="Close" onClick={close} className="p-1 rounded-full hover:bg-violet-50"><X className="w-4 h-4" /></button></div>
                <h4 className="text-xs font-extrabold uppercase text-slate-600">Audit history</h4>
                {history.length === 0 ? <p className="text-sm text-slate-600">No recorded changes.</p> : (
                  <ol className="space-y-2 border-l-2 border-violet-200 pl-4">{history.map((h, i) => (
                    <li key={i} className="relative text-xs"><span className="absolute -left-[22px] top-1 h-3 w-3 rounded-full border-2 border-white bg-violet-500" /><p className="font-bold">{h.text}</p><p className="text-slate-500">{stamp(h.at)}</p>{h.note && <p className="mt-0.5">{h.note}</p>}</li>))}</ol>)}
              </>
            ) : (
              <>
                <ShieldAlert className="w-8 h-8 text-rose-600" />
                <h3 className="font-black text-slate-900 text-lg">{dialog.kind === 'remove' ? `Remove ${target.name}?` : target.status === 'active' ? `Suspend ${target.name}?` : `Reactivate ${target.name}?`}</h3>
                <p className="text-xs text-slate-500">
                  {dialog.kind === 'remove'
                    ? (target.role === 'owner' ? 'Their account and their managers\' accounts will be archived and their listings hidden. ' : 'Their access will be removed. ') + 'All records, residents and history are kept.'
                    : target.status === 'active' ? 'They can no longer sign in. Their records are kept.' : 'They can sign in again.'}
                </p>
                <label className="block text-xs font-bold text-slate-700">Reason (saved in the audit history)
                  <textarea className="mt-1 w-full rounded-xl border border-violet-200 px-3 py-2 text-sm font-normal text-slate-900" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: repeated reports of harassment" /></label>
                <div className="flex gap-2 justify-end">
                  <button className="px-4 py-2 rounded-xl bg-violet-50 text-slate-900 text-xs font-bold" onClick={close}>Cancel</button>
                  <button className={`px-4 py-2 rounded-xl text-white text-xs font-bold disabled:opacity-60 ${dialog.kind === 'remove' ? 'bg-rose-600' : 'bg-amber-600'}`} disabled={reason.trim().length < 5} onClick={confirm}>{dialog.kind === 'remove' ? 'Yes, remove' : target.status === 'active' ? 'Suspend' : 'Reactivate'}</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
