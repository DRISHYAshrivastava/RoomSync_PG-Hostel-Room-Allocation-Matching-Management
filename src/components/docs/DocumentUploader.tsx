'use client';

import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { DocumentCategory } from '@/types';
import { validateFile, detectMime, putFile, deleteFile, newFileRef, maskFromLast4, MAX_FILE_BYTES, formatBytes } from '@/lib/fileStore';
import { CATEGORY_LABEL } from './docUtils';

/** Uploads one file: bytes -> IndexedDB, metadata -> shared store. If the store refuses the record, the bytes are rolled back. */
export default function DocumentUploader({ residentId, categories, replacesId, onUploaded, compact }: {
  residentId: string; categories: DocumentCategory[]; replacesId?: string; onUploaded?: () => void; compact?: boolean;
}) {
  const { addDocumentRecord, archiveDocument, addToast } = useApp();
  const [category, setCategory] = useState<DocumentCategory>(categories[0]);
  const [title, setTitle] = useState('');
  const [last4, setLast4] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    const fe = validateFile(file); if (fe) return setErr(fe);
    if (!title.trim()) return setErr('Give the document a short title.');
    let maskedId: string | undefined;
    if (category === 'id-proof' && last4) {
      maskedId = maskFromLast4(last4);
      if (!maskedId) return setErr('Enter exactly the last 4 digits of the ID number, or leave it empty. Never enter the full number.');
    }
    setBusy(true);
    const ref = newFileRef();
    try {
      await putFile(ref, file!);
      const res = addDocumentRecord({ category, title, fileName: file!.name, mimeType: detectMime(file!), sizeBytes: file!.size, residentId, fileRef: ref, maskedId });
      if (!res.ok) { await deleteFile(ref).catch(() => undefined); setErr(res.error); }
      else {
        if (replacesId) archiveDocument(replacesId);
        setTitle(''); setLast4(''); setFile(null); if (input.current) input.current.value = '';
        onUploaded?.();
      }
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Could not save the file.');
      addToast('Upload failed', 'The file could not be stored in this browser.', 'error');
    } finally { setBusy(false); }
  };

  const field = 'w-full rounded-lg border border-violet-300 bg-white px-3 py-2 text-xs text-slate-800';
  return (
    <form onSubmit={submit} className={`space-y-3 rounded-2xl border border-dashed border-violet-300 bg-violet-50/60 ${compact ? 'p-3' : 'p-4'}`}>
      <div className="grid gap-3 sm:grid-cols-2">
        {categories.length > 1 && (
          <label className="text-[11px] font-bold text-slate-600">Type
            <select value={category} onChange={(e) => setCategory(e.target.value as DocumentCategory)} className={`${field} mt-1`}>
              {categories.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
            </select></label>
        )}
        <label className="text-[11px] font-bold text-slate-600">Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Aadhaar card (front)" className={`${field} mt-1`} /></label>
        {category === 'id-proof' && (
          <label className="text-[11px] font-bold text-slate-600">Last 4 digits of ID number (optional)
            <input value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" maxLength={4} placeholder="1234" className={`${field} mt-1`} />
            <span className="mt-1 block font-normal text-slate-500">Shown as XXXX XXXX 1234. Never type the full number.</span></label>
        )}
        <label className="text-[11px] font-bold text-slate-600 sm:col-span-2">File (PDF, JPG or PNG, up to {formatBytes(MAX_FILE_BYTES)})
          <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); setErr(f ? validateFile(f) ?? '' : ''); }} className={`${field} mt-1 file:mr-3 file:rounded-md file:border-0 file:bg-violet-600 file:px-3 file:py-1 file:text-white`} /></label>
      </div>
      {err && <p role="alert" className="text-xs font-bold text-rose-600">{err}</p>}
      <button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60"><Upload className="h-3.5 w-3.5" /> {busy ? 'Saving…' : 'Upload document'}</button>
    </form>
  );
}
