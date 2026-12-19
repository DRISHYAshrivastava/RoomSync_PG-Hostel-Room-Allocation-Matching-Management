'use client';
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
        proofs: [...t.proofs, { id: uid(), ownerId: me, ref, name: file.name, status: 'submitted' }],
        requests: t.requests.map((r) => (r.id === requestId ? { ...r, done: true } : r)),
      }));
      setError('');
    } catch { setError('Could not save the file. Please try again.'); }
  };
  const card = 'space-y-2 rounded-2xl border border-violet-200 bg-white p-4 text-sm';
  return (
    <div className="max-w-2xl space-y-4 pb-16">
      <h1 className="text-2xl font-black">Verification</h1>
      <section className={card}>
        <p className="font-extrabold">Proof of ownership</p>
        <p className="text-xs text-slate-600">Upload a sale deed, tax receipt or electricity bill (PDF, JPG or PNG, up to 5 MB). You need this before you can add a property.</p>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png" aria-label="Upload ownership proof" onChange={(e) => upload(e.target.files?.[0])} />
        {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
        {proofs.filter((p) => p.ownerId === me).map((p) => <p key={p.id} className="text-xs">{p.name}: <b>{p.status}</b></p>)}
      </section>
      {requests.filter((r) => r.ownerId === me && !r.done).map((r) => (
        <section key={r.id} className={card}>
          <p className="font-bold">Admin asked for: {r.text}</p>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" aria-label={`Upload ${r.text}`} onChange={(e) => upload(e.target.files?.[0], r.id)} />
        </section>
      ))}
      <section className={card}><p className="font-extrabold">Chat with admin</p><AdminChat userId={me} /></section>
    </div>
  );
}
