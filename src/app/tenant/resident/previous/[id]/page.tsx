'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download, Eye, FileText } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import ResidentNav from '@/components/ops/ResidentNav';
import DocPreviewModal, { downloadDocument } from '@/components/docs/DocPreviewModal';
import MessPanel from '@/components/mess/Mess';
import { formatDate, formatINR } from '@/lib/utils';
import { formatBytes } from '@/lib/fileStore';
import type { DocumentRecord } from '@/types';

const box = 'rounded-2xl border border-violet-200 bg-white p-4 sm:p-5';

/** One finished stay, read-only: details, documents, payments, mess and food, complaints and the review. */
export default function PreviousStay() {
  const { id } = useParams<{ id: string }>();
  const { stays, properties: listed, stayProperties, documents, payments, complaints, reviews, currentAccount, addToast } = useApp();
  const [preview, setPreview] = useState<DocumentRecord | null>(null);
  const stay = stays.find((s) => s.residentId === id && s.tenantId === currentAccount?.id);
  const property = [...listed, ...stayProperties].find((p) => p.id === stay?.propertyId);
  if (!stay) return <div className="space-y-4"><ResidentNav /><div className={box}><p className="font-bold">This stay is not available.</p><Link href="/tenant/resident/previous" className="text-sm font-bold text-violet-700 underline">Back to Previous PGs</Link></div></div>;
  const docs = documents.filter((d) => d.residentId === stay.residentId && !d.archived);
  const pays = payments.filter((p) => p.residentId === stay.residentId).sort((a, b) => b.period.localeCompare(a.period));
  const cs = complaints.filter((c) => c.residentId === stay.residentId || (c.tenantId === currentAccount?.id && c.propertyId === stay.propertyId));
  const review = reviews.find((r) => r.tenantId === currentAccount?.id && r.propertyId === stay.propertyId);
  const ended = stay.status === 'checked-out';
  return (
    <div className="space-y-5 pb-16 text-slate-900">
      <ResidentNav />
      <Link href="/tenant/resident/previous" className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700"><ArrowLeft className="h-4 w-4" />Previous PGs</Link>
      {ended && <p role="status" className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-bold text-emerald-900">Your checkout was approved. Your details have moved to Previous PGs, and everything below is kept for you.</p>}
      <header className={box}>
        <h1 className="text-xl font-black">{property?.name ?? 'Property'}</h1>
        <p className="text-xs text-slate-600">{property ? `${property.locality}, ${property.city}` : ''}</p>
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([['Room and bed', `Room ${stay.roomNo}, Bed ${stay.bed}`], ['Stayed', `${formatDate(stay.checkIn)} to ${stay.actualCheckout ? formatDate(stay.actualCheckout) : 'now'}`], ['Rent', `${formatINR(stay.rent)}/month`], ['Deposit', formatINR(stay.deposit)]] as const).map(([k, v]) => <div key={k} className="rounded-xl bg-violet-50 p-3"><dt className="text-[10px] font-bold uppercase text-slate-600">{k}</dt><dd className="mt-0.5 text-sm font-extrabold">{v}</dd></div>)}
        </dl>
        {stay.previousBeds && stay.previousBeds.length > 0 && <p className="mt-2 text-xs text-slate-700">Earlier beds in this stay: {stay.previousBeds.map((b) => `Room ${b.roomNo}/${b.bed} until ${formatDate(b.until)}`).join(', ')}</p>}
      </header>

      <section className={box}><h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-slate-700">Documents ({docs.length})</h2>
        {docs.length === 0 ? <p className="text-sm text-slate-600">No documents were submitted during this stay.</p> : (
          <ul className="space-y-2">{docs.map((d) => (
            <li key={d.id} className="flex items-center gap-3 rounded-xl border border-violet-100 p-3"><FileText className="h-5 w-5 shrink-0 text-violet-600" />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{d.title}</span><span className="block text-[11px] text-slate-600">{d.fileName} · {formatBytes(d.sizeBytes)} · {d.verification.replace('-', ' ')} · {formatDate(d.uploadedAt)}</span></span>
              <button onClick={() => setPreview(d)} aria-label={`Preview ${d.title}`} className="rounded-md p-2 text-violet-700 hover:bg-violet-100"><Eye className="h-4 w-4" /></button>
              <button onClick={async () => { const er = await downloadDocument(d); if (er) addToast('Could not download', er, 'error'); }} aria-label={`Download ${d.title}`} className="rounded-md p-2 text-violet-700 hover:bg-violet-100"><Download className="h-4 w-4" /></button>
            </li>))}</ul>)}
      </section>

      <section className={box}><h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-slate-700">Payment history ({pays.length})</h2>
        {pays.length === 0 ? <p className="text-sm text-slate-600">No rent records.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-[11px] uppercase text-slate-600"><tr><th className="py-1.5 pr-3">Month</th><th className="pr-3">Amount</th><th className="pr-3">Paid</th><th>Status</th></tr></thead>
            <tbody>{pays.map((p) => <tr key={p.id} className="border-t border-violet-100"><td className="py-1.5 pr-3 font-semibold">{p.period}</td><td className="pr-3">{formatINR(p.amount)}</td><td className="pr-3">{formatINR(p.paidAmount)}</td><td className="capitalize">{p.status}</td></tr>)}</tbody></table></div>)}
      </section>

      {property && <section><h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-slate-700">Mess &amp; food at this PG</h2><MessPanel property={property} showReviewForm={false} /></section>}

      <section className={box}><h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-slate-700">Complaints ({cs.length}) and your review</h2>
        {cs.length === 0 ? <p className="text-sm text-slate-600">No complaints during this stay.</p> : <ul className="space-y-1.5 text-sm">{cs.map((c) => <li key={c.id} className="rounded-lg bg-violet-50 p-2.5"><b>{c.title}</b> <span className="text-xs text-slate-600">· {c.status.replace('-', ' ')} · {formatDate(c.createdAt)}</span></li>)}</ul>}
        {review ? <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-950"><b>Your review:</b> {review.rating}/5. {review.text}</p> : <p className="mt-3 text-xs text-slate-600">You did not review this PG.</p>}
      </section>
      {preview && <DocPreviewModal doc={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
