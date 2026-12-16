'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import type { Resident } from '@/types';
import DocumentRow from './DocumentRow';
import DocumentUploader from './DocumentUploader';

/** Documents for ONE resident. Staff (owner / assigned manager) can verify, request corrections and add agreements.
 *  Access is filtered by the store: `documents` only contains records this account may see. */
export default function ResidentDocumentsPanel({ resident, staff }: { resident: Resident; staff: boolean }) {
  const { documents } = useApp();
  const mine = documents.filter((d) => d.residentId === resident.id && d.category !== 'attachment' && d.category !== 'evidence');
  const fromResident = mine.filter((d) => d.uploadedByRole === 'tenant');
  const fromPg = mine.filter((d) => d.uploadedByRole !== 'tenant');
  const closed = (resident.status ?? 'active') === 'checked-out';

  return (
    <div className="space-y-5">
      {closed && <p className="rounded-xl bg-slate-100 p-3 text-xs font-semibold text-slate-700">This stay has ended. Documents are kept for records and can still be viewed and downloaded.</p>}
      <section className="space-y-2">
        <h3 className="text-sm font-extrabold text-slate-900">Uploaded by {staff ? resident.name : 'you'} ({fromResident.length})</h3>
        {fromResident.map((d) => <DocumentRow key={d.id} doc={d} staff={staff} residentId={resident.id} canReplace={!staff && !closed} />)}
        {fromResident.length === 0 && <p className="text-xs text-slate-500">Nothing uploaded yet.</p>}
        {!staff && !closed && <DocumentUploader residentId={resident.id} categories={['id-proof', 'supporting']} />}
      </section>
      <section className="space-y-2">
        <h3 className="text-sm font-extrabold text-slate-900">Agreements & receipts from the PG ({fromPg.length})</h3>
        {fromPg.map((d) => <DocumentRow key={d.id} doc={d} staff={staff} residentId={resident.id} />)}
        {fromPg.length === 0 && <p className="text-xs text-slate-500">No agreement has been shared yet.</p>}
        {staff && <DocumentUploader residentId={resident.id} categories={['agreement', 'receipt']} />}
      </section>
    </div>
  );
}
