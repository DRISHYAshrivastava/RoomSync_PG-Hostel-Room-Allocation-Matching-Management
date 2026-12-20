'use client';

import React, { useEffect, useState } from 'react';
import { X, Download } from 'lucide-react';
import type { DocumentRecord } from '@/types';
import { loadDocumentBlob } from '@/lib/fileStore';

export async function downloadDocument(doc: DocumentRecord): Promise<string | null> {
  try {
    const blob = await loadDocumentBlob(doc);
    if (!blob) return 'The file is not available in this browser. Files are stored on the device that uploaded them in this prototype.';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = doc.fileName; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return null;
  } catch (e) { return e instanceof Error ? e.message : 'Could not download the file.'; }
}

export default function DocPreviewModal({ doc, onClose }: { doc: DocumentRecord; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let revoke: string | null = null; let live = true;
    loadDocumentBlob(doc).then((b) => {
      if (!live) return;
      if (!b) { setErr('The file is not available in this browser. Files are stored on the device that uploaded them in this prototype.'); return; }
      revoke = URL.createObjectURL(b); setUrl(revoke);
    }).catch((e) => live && setErr(e instanceof Error ? e.message : 'Could not open the file.'));
    return () => { live = false; if (revoke) URL.revokeObjectURL(revoke); };
  }, [doc]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 p-3" role="dialog" aria-modal="true" aria-label={`Preview ${doc.title}`} onClick={onClose}>
      <div className="flex h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-violet-200 bg-white" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2 border-b border-violet-100 px-4 py-3">
          <div className="min-w-0"><p className="truncate text-sm font-extrabold text-slate-900">{doc.title}</p><p className="truncate text-[11px] text-slate-500">{doc.fileName}{doc.maskedId ? ` · ${doc.maskedId}` : ''}</p></div>
          <div className="flex items-center gap-2">
            <button onClick={async () => { const e = await downloadDocument(doc); if (e) setErr(e); }} className="btn-mini bg-violet-600"><Download className="h-3 w-3" /> Download</button>
            <button onClick={onClose} aria-label="Close preview" className="rounded-lg bg-slate-100 p-1.5 text-slate-700"><X className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="flex-1 overflow-auto bg-slate-100 p-2">
          {err && <p role="alert" className="m-4 rounded-xl bg-rose-50 p-4 text-sm font-semibold text-rose-700">{err}</p>}
          {!err && !url && <p className="m-4 text-sm text-slate-500">Loading…</p>}
          {url && doc.mimeType === 'application/pdf' && <iframe title={doc.title} src={url} className="h-full w-full rounded-lg bg-white" />}
          {url && doc.mimeType !== 'application/pdf' && (
            // blob: URLs cannot go through next/image
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={doc.title} className="mx-auto max-h-full rounded-lg object-contain" />
          )}
        </div>
      </div>
    </div>
  );
}
