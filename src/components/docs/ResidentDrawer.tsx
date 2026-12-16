'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { Resident } from '@/types';
import { formatINR } from '@/lib/utils';
import ResidentDocumentsPanel from './ResidentDocumentsPanel';

/** Resident view for owners and managers: Details and Documents tabs. */
export default function ResidentDrawer({ resident, onClose, startTab = 'details' }: { resident: Resident; onClose: () => void; startTab?: 'details' | 'documents' }) {
  const [tab, setTab] = useState<'details' | 'documents'>(startTab);
  const rows: [string, string][] = [
    ['Room / bed', `${resident.roomNo} / ${resident.bed}`], ['Phone', resident.phone || '—'], ['Email', resident.email || '—'],
    ['Occupation', `${resident.occupation}${resident.institution ? ' · ' + resident.institution : ''}`], ['Emergency contact', resident.emergencyContact || '—'],
    ['Rent', formatINR(resident.rent)], ['Deposit', resident.deposit ? formatINR(resident.deposit) : '—'], ['Check-in', resident.checkInDate || '—'],
    ['Stay status', (resident.status ?? 'active').replace('-', ' ')],
  ];
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60" role="dialog" aria-modal="true" aria-label={`${resident.name} profile`} onClick={onClose}>
      <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><h2 className="text-xl font-black text-slate-900">{resident.name}</h2><p className="text-xs text-slate-500">Room {resident.roomNo} · Bed {resident.bed}</p></div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg bg-slate-100 p-1.5 text-slate-700"><X className="h-4 w-4" /></button>
        </div>
        <div className="mb-4 flex w-fit gap-1 rounded-xl border border-violet-200 bg-white p-1" role="tablist">
          {(['details', 'documents'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-lg px-4 py-2 text-xs font-bold capitalize ${tab === t ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white' : 'text-slate-700'}`}>{t}</button>
          ))}
        </div>
        {tab === 'details'
          ? <dl className="grid gap-2 sm:grid-cols-2">{rows.map(([k, v]) => <div key={k} className="rounded-xl border border-violet-200 p-3"><dt className="text-[10px] font-bold uppercase text-slate-500">{k}</dt><dd className="text-sm font-semibold capitalize-none text-slate-900">{v}</dd></div>)}</dl>
          : <ResidentDocumentsPanel resident={resident} staff />}
      </div>
    </div>
  );
}
