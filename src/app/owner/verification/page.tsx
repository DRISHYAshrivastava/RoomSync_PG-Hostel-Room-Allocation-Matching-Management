'use client';
import { STATUS_TONE } from '@/components/trust/styles';
import { verifyStatus } from '@/lib/trust';
import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import AdminChat from '@/components/trust/AdminChat';
import { detectMime, newFileRef, putFile, validateFile } from '@/lib/fileStore';
import { saveTrust, uid, useTrust } from '@/lib/trust';

export default function OwnerVerification() {
  const { currentAccount } = useApp();
  const { proofs, requests } = useTrust();
  const [error, setError] = useState('');
  if (!currentAccount) return null;
  const me = currentAccount.id;
  const upload = async (file: File | undefined, requestId?: string) => {
    if (!file) return;
    const problem = validateFile(file);
    if (problem) return setError(problem);
    try {
      const ref = newFileRef();
      await putFile(ref, new Blob([file], { type: detectMime(file) }));
      saveTrust((t) => ({
        proofs: [...t.proofs, { id: uid(), ownerId: me, ref, name: file.name, status: 'submitted', at: new Date().toLocaleDateString('en-IN') }],
        requests: t.requests.map((r) => (r.id === requestId ? { ...r, done: true } : r)),
      }));
      setError('');
    } catch { setError('Could not save the file. Please try again.'); }
  };
  const status = verifyStatus(proofs, me);
  const card = 'space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm';
  const drop = 'block w-full cursor-pointer rounded-xl border-2 border-dashed border-violet-300 bg-violet-50 p-5 text-center text-sm font-bold text-violet-800 focus-within:ring-2';
  const picker = (label: string, requestId?: string) => (
    <label className={drop}>{label}<span className="block text-xs font-medium text-slate-500">PDF, JPG or PNG, up to 5 MB</span>
      <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => upload(e.target.files?.[0], requestId)} />
    </label>
  );
  return (
    <div className="space-y-4 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold text-slate-900">Verification</h1>
        <p role="status" className={`rounded-full px-4 py-1.5 text-sm font-bold ${STATUS_TONE[status]}`}>{status}</p>
      </div>
      {requests.filter((r) => r.ownerId === me && !r.done).map((r) => (
        <section key={r.id} className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <p className="font-bold text-amber-900">Admin needs: {r.text}</p>{picker('Upload this document', r.id)}
        </section>
      ))}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className={card}>
          <h2 className="font-bold">Proof of ownership</h2>
          <p className="text-sm text-slate-600">{status === 'Verified' ? 'You are verified. You can add properties.' : 'Upload a sale deed, tax receipt or electricity bill before adding a property.'}</p>
          {picker(status === 'Verified' ? 'Add another document' : 'Choose a file to upload')}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {proofs.filter((p) => p.ownerId === me).map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs">
              <span className="min-w-0 break-all font-semibold">{p.name}<span className="block font-medium text-slate-500">{p.at}</span></span>
              <span className={`shrink-0 rounded-full px-2.5 py-1 font-bold ${STATUS_TONE[p.status === 'approved' ? 'Verified' : p.status === 'rejected' ? 'Rejected' : 'Under review']}`}>{p.status === 'approved' ? 'Approved' : p.status === 'rejected' ? 'Rejected' : 'Under review'}</span>
            </div>
          ))}
          {requests.filter((r) => r.ownerId === me && r.done).map((r) => <p key={r.id} className="text-xs text-slate-500">Sent earlier: {r.text}</p>)}
        </section>
        <section className={card}><h2 className="font-bold">Chat with admin</h2><AdminChat userId={me} /></section>
      </div>
    </div>
  );
}
