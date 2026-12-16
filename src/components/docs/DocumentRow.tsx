'use client';

import React, { useState } from 'react';
import { Eye, Download, FileText, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { DocumentRecord } from '@/types';
import { formatBytes } from '@/lib/fileStore';
import DocPreviewModal, { downloadDocument } from './DocPreviewModal';
import DocumentUploader from './DocumentUploader';
import { CATEGORY_LABEL, VERIFY_STYLE, ROLE_LABEL } from './docUtils';

export default function DocumentRow({ doc, staff, residentId, canReplace }: { doc: DocumentRecord; staff: boolean; residentId?: string; canReplace?: boolean }) {
  const { verifyDocument, addToast } = useApp();
  const [view, setView] = useState(false);
  const [note, setNote] = useState('');
  const [mode, setMode] = useState<null | 'correction-requested' | 'rejected'>(null);
  const [err, setErr] = useState('');
  const [replace, setReplace] = useState(false);
  const v = VERIFY_STYLE[doc.verification];

  const decide = (s: 'verified' | 'rejected' | 'correction-requested') => {
    const r = verifyDocument(doc.id, s, s === 'verified' ? undefined : note);
    if (!r.ok) return setErr(r.error);
    setMode(null); setNote(''); setErr('');
  };

  return (
    <div className="space-y-2 rounded-xl border border-violet-200 bg-white p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <FileText className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900">{doc.title}{doc.demo && <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-600">demo</span>}</p>
            <p className="text-[11px] text-slate-500">{CATEGORY_LABEL[doc.category]} · {doc.fileName} · {formatBytes(doc.sizeBytes)}</p>
            <p className="text-[11px] text-slate-500">Uploaded by {ROLE_LABEL[doc.uploadedByRole] ?? doc.uploadedByRole} · {new Date(doc.uploadedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}{doc.maskedId ? ` · ID ${doc.maskedId}` : ''}</p>
          </div>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${v.cls}`}>{v.label}</span>
      </div>
      {doc.verificationNote && <p className="rounded-lg bg-orange-50 p-2 text-[11px] font-semibold text-orange-800">Note: {doc.verificationNote}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setView(true)} className="btn-mini bg-violet-600"><Eye className="h-3 w-3" /> Preview</button>
        <button onClick={async () => { const e = await downloadDocument(doc); if (e) addToast('Download failed', e, 'error'); }} className="btn-mini bg-sky-600"><Download className="h-3 w-3" /> Download</button>
        {staff && doc.verification !== 'verified' && <button onClick={() => decide('verified')} className="btn-mini bg-emerald-600"><CheckCircle2 className="h-3 w-3" /> Mark verified</button>}
        {staff && doc.uploadedByRole === 'tenant' && doc.verification !== 'correction-requested' && <button onClick={() => setMode('correction-requested')} className="btn-mini bg-orange-600"><AlertTriangle className="h-3 w-3" /> Request correction</button>}
        {staff && doc.uploadedByRole === 'tenant' && doc.verification !== 'rejected' && <button onClick={() => setMode('rejected')} className="btn-mini bg-rose-600"><XCircle className="h-3 w-3" /> Reject</button>}
        {!staff && canReplace && residentId && (doc.verification === 'correction-requested' || doc.verification === 'rejected') && <button onClick={() => setReplace((x) => !x)} className="btn-mini bg-orange-600">Upload corrected file</button>}
      </div>
      {mode && (
        <div className="space-y-2 rounded-lg bg-slate-50 p-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={mode === 'rejected' ? 'Why is it rejected?' : 'What should the resident fix?'} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800" aria-label="Note for the resident" />
          {err && <p role="alert" className="text-[11px] font-bold text-rose-600">{err}</p>}
          <div className="flex gap-2"><button onClick={() => decide(mode)} className="btn-mini bg-violet-600">Send</button><button onClick={() => { setMode(null); setErr(''); }} className="btn-mini bg-slate-500">Cancel</button></div>
        </div>
      )}
      {replace && residentId && <DocumentUploader compact residentId={residentId} categories={[doc.category === 'agreement' ? 'supporting' : doc.category]} replacesId={doc.id} onUploaded={() => setReplace(false)} />}
      {view && <DocPreviewModal doc={doc} onClose={() => setView(false)} />}
    </div>
  );
}
