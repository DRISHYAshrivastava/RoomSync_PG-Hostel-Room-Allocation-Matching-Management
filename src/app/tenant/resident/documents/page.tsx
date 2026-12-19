'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import ResidentNav from '@/components/ops/ResidentNav';
import NotResident from '@/components/ops/NotResident';
import ResidentDocumentsPanel from '@/components/docs/ResidentDocumentsPanel';
import { ShieldCheck } from 'lucide-react';

/** Resident Document Vault. Uses allResidents so documents stay available after checkout. */
export default function DocumentVault() {
  const { allResidents, properties: listed, stayProperties, currentAccount, documents } = useApp();
  const mine = allResidents.filter((r) => r.tenantId === currentAccount?.id);
  const current = mine.find((r) => (r.status ?? 'active') !== 'checked-out') ?? mine[mine.length - 1];
  const prop = [...listed, ...stayProperties].find((p) => p.id === current?.propertyId);
  if (!current) return (<div><ResidentNav /><NotResident /></div>);
  const pending = documents.filter((d) => d.residentId === current.id && d.verification === 'correction-requested').length;

  return (
    <div className="space-y-5 pb-16">
      <ResidentNav />
      <div>
        <h1 className="text-2xl font-black text-slate-900">Document vault</h1>
        <p className="text-sm text-slate-600">{prop?.name} · Room {current.roomNo} / Bed {current.bed}. Upload your ID and supporting documents, and download agreements shared by your PG.</p>
      </div>
      {pending > 0 && <p role="status" className="rounded-xl bg-orange-50 p-3 text-xs font-bold text-orange-800">{pending} document{pending > 1 ? 's need' : ' needs'} a correction. Open it below and upload a corrected file.</p>}
      <p className="flex items-start gap-2 rounded-xl bg-violet-50 p-3 text-xs text-slate-700"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />Only you, your owner and your assigned manager can see these files. ID numbers are masked: only the last 4 digits are kept. PDF, JPG or PNG up to 5 MB.</p>
      <div className="max-w-3xl"><ResidentDocumentsPanel resident={current} staff={false} /></div>
    </div>
  );
}
