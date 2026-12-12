'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Complaint } from '@/types';
import StatusBadge from './StatusBadge';
import { UserCog, ArrowUpCircle, CheckCircle2, Wrench } from 'lucide-react';

const STAFF = ['Electrician (Ramesh)', 'Plumber (Sunil)', 'Cleaner (Geeta)', 'Wi-Fi technician', 'Cook / mess in-charge'];

// Used by Manager (can assign + update) and Owner (can reassign + escalate). Pass `actor` and `mode`.
export default function ComplaintBoard({ list, actor, mode }: { list: Complaint[]; actor: string; mode: 'manager' | 'owner' }) {
  const { updateComplaint, addToast } = useApp();
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const act = (c: Complaint, patch: Partial<Complaint>, text: string) => {
    updateComplaint(c.id, patch, note.trim() ? `${text}: ${note.trim()}` : text, actor);
    setNote('');
    addToast('Complaint updated', `${c.id}: ${text}`, 'success');
  };

  if (!list.length) return <p className="text-sm text-slate-600 py-6 text-center">No complaints here. Great!</p>;

  return (
    <div className="space-y-3">
      {list.map((c) => (
        <div key={c.id} className="bg-white border border-violet-200 rounded-2xl p-4 text-slate-800">
          <div className="flex flex-wrap items-center gap-2 justify-between">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-black text-sm">{c.id}</span>
              <span className="font-bold text-sm">{c.title}</span>
              <StatusBadge value={c.status} />
              <StatusBadge value={c.priority} />
            </div>
            <button onClick={() => setOpen(open === c.id ? null : c.id)} className="text-xs font-bold text-indigo-600">
              {open === c.id ? 'Hide' : 'Manage'}
            </button>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {c.propertyName} · {c.residentName} · {c.category}
            {c.assignedTo ? ` · Assigned: ${c.assignedTo}` : ''}
          </p>
          {open === c.id && (
            <div className="mt-3 space-y-3 border-t border-violet-100 pt-3">
              <p className="text-xs text-slate-600">{c.description}</p>
              {c.photos.length > 0 && (
                <div className="flex gap-2">
                  {c.photos.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={p} alt="Complaint evidence" className="w-20 h-20 object-cover rounded-lg" />
                  ))}
                </div>
              )}
              <ol className="text-[11px] text-slate-600 space-y-0.5 border-l-2 border-violet-200 pl-3">
                {c.updates.map((u, i) => (
                  <li key={i}><b className="text-slate-700">{u.by}</b> — {u.note} <span className="text-slate-500">({new Date(u.at).toLocaleDateString()})</span></li>
                ))}
              </ol>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note for the resident (optional)"
                className="w-full text-xs border border-violet-300 rounded-lg px-3 py-2" />
              <div className="flex flex-wrap gap-2 items-center">
                <select defaultValue="" onChange={(e) => e.target.value && act(c, { assignedTo: e.target.value, status: 'assigned' }, `Assigned to ${e.target.value}`)}
                  className="text-xs border border-violet-300 rounded-lg px-2 py-1.5">
                  <option value="">{mode === 'owner' ? 'Reassign staff…' : 'Assign staff…'}</option>
                  {STAFF.map((s) => <option key={s}>{s}</option>)}
                </select>
                {mode === 'manager' && (
                  <>
                    <button onClick={() => act(c, { status: 'in-progress' }, 'Work started')} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600"><Wrench className="w-3 h-3" /> Start work</button>
                    <button onClick={() => act(c, { status: 'resolved' }, 'Marked fixed — waiting for resident to confirm')} className="btn-mini bg-sky-700"><CheckCircle2 className="w-3 h-3" /> Mark fixed</button>
                  </>
                )}
                {c.status !== 'escalated' && c.status !== 'confirmed' && (
                  <button onClick={() => act(c, { status: 'escalated' }, `Escalated by ${mode}`)} className="btn-mini bg-rose-600"><ArrowUpCircle className="w-3 h-3" /> Escalate</button>
                )}
                {c.status === 'escalated' && mode === 'owner' && (
                  <button onClick={() => act(c, { status: 'in-progress' }, 'Owner took over, work restarted')} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600"><UserCog className="w-3 h-3" /> Take over</button>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
