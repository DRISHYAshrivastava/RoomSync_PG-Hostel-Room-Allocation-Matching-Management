'use client';

import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Flag, Paperclip, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { REPORT_CATEGORIES, isOpenReport } from '@/lib/moderation';
import { validateFile, detectMime, putFile, deleteFile, newFileRef, formatBytes } from '@/lib/fileStore';

const field = 'w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-violet-500 focus:outline-none';

/**
 * Report a listing: reason, description and an optional evidence file (PDF, JPG or PNG up to 5 MB).
 * The date is recorded by the store. Admins only ever see a protected reference for the reporter.
 */
export default function ReportListingModal({ propertyId, propertyName, onClose }: { propertyId: string; propertyName: string; onClose: () => void }) {
  const { addDocumentRecord, submitListingReport, listingReports } = useApp();
  const [category, setCategory] = useState<string>(REPORT_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (description.trim().length < 10) return setErr('Describe the problem in at least 10 characters.');
    if (listingReports.some((r) => r.propertyId === propertyId && isOpenReport(r))) return setErr('You already have an open report for this listing.');
    if (file) { const fe = validateFile(file); if (fe) return setErr(fe); }
    setBusy(true);
    let ref: string | undefined;
    try {
      let evidence: string[] = [];
      if (file) {
        ref = newFileRef();
        await putFile(ref, file);
        const doc = addDocumentRecord({ category: 'evidence', title: `Evidence: ${category}`, fileName: file.name, mimeType: detectMime(file), sizeBytes: file.size, propertyId, fileRef: ref });
        if (!doc.ok) { await deleteFile(ref).catch(() => undefined); setBusy(false); return setErr(doc.error); }
        evidence = [doc.value];
      }
      const res = submitListingReport({ propertyId, category, description, evidenceDocumentIds: evidence });
      if (!res.ok) setErr(res.error); else setSent(true);
    } catch (ex) {
      if (ref) await deleteFile(ref).catch(() => undefined);
      setErr(ex instanceof Error ? ex.message : 'Could not send the report.');
    } finally { setBusy(false); }
  };

  const modal = (
    <div role="dialog" aria-modal="true" aria-label={`Report ${propertyName}`} className="fixed inset-0 z-[70] flex items-center justify-center bg-indigo-950/60 p-4" onClick={(e) => { e.stopPropagation(); onClose(); }}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-violet-200 bg-white p-5 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div><h2 className="flex items-center gap-2 text-lg font-black"><Flag className="h-4 w-4 text-rose-600" />Report this listing</h2><p className="text-xs text-slate-600">{propertyName}</p></div>
          <button aria-label="Close" onClick={onClose} className="rounded-full p-1 text-slate-600 hover:bg-violet-50"><X className="h-4 w-4" /></button>
        </div>
        {sent ? (
          <div className="space-y-3"><p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Thank you. The platform admin will review it. Your identity is not shown to the owner, and the admin team sees only a protected reference.</p>
            <button className="rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-4 py-2 text-xs font-bold text-white" onClick={onClose}>Done</button></div>
        ) : (
          <form onSubmit={submit} className="space-y-3 text-xs">
            <label className="block font-bold">Reason<select className={`${field} mt-1`} value={category} onChange={(e) => setCategory(e.target.value)}>{REPORT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="block font-bold">What is wrong?<textarea className={`${field} mt-1`} rows={4} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Say what you saw and why it is a problem." required /></label>
            <div><p className="font-bold">Evidence (optional)</p>
              <label className="mt-1 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-violet-300 bg-violet-50/60 px-3 py-2 text-slate-700"><Paperclip className="h-4 w-4" /><span className="truncate">{file ? `${file.name} (${formatBytes(file.size)})` : 'Attach a photo or PDF (up to 5 MB)'}</span>
                <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
              {file && <button type="button" className="mt-1 text-[11px] font-bold text-rose-700 underline" onClick={() => { setFile(null); if (input.current) input.current.value = ''; }}>Remove file</button>}
              <p className="mt-1 text-[11px] text-slate-500">Only the platform admin can open evidence.</p></div>
            {err && <p role="alert" className="rounded-xl bg-rose-50 p-2.5 font-semibold text-rose-800">{err}</p>}
            <div className="flex gap-2"><button disabled={busy} className="rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-4 py-2 font-bold text-white disabled:opacity-60">{busy ? 'Sending…' : 'Send report'}</button><button type="button" className="rounded-xl border border-violet-200 px-3 py-2 font-bold text-violet-800" onClick={onClose}>Cancel</button></div>
          </form>
        )}
      </div>
    </div>
  );
  // Rendered on the page itself so it never sits inside a listing card's link.
  return createPortal(modal, document.body);
}
