'use client';
import { useEffect, useState } from 'react';
import { saveTrust, uid, useTrust } from '@/lib/trust';

export default function AdminChat({ userId, asAdmin = false }: { userId: string; asAdmin?: boolean }) {
  const { chat } = useTrust();
  const [text, setText] = useState('');
  const unread = chat.filter((m) => m.userId === userId && m.fromAdmin !== asAdmin && !m.read).length;
  useEffect(() => {
    if (unread) saveTrust((t) => ({ chat: t.chat.map((m) => (m.userId === userId && m.fromAdmin !== asAdmin ? { ...m, read: true } : m)) }));
  }, [unread, userId, asAdmin]);
  return (
    <form className="space-y-2" onSubmit={(e) => {
      e.preventDefault();
      if (!text.trim()) return;
      saveTrust((t) => ({ chat: [...t.chat, { id: uid(), userId, fromAdmin: asAdmin, text: text.trim(), at: new Date().toLocaleString('en-IN') }] }));
      setText('');
    }}>
      <div className="max-h-72 min-h-24 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3">
        {chat.filter((m) => m.userId === userId).map((m) => (
          <p key={m.id} className={`w-fit max-w-[85%] rounded-xl px-3.5 py-2 text-sm leading-relaxed shadow-sm ${m.fromAdmin === asAdmin ? 'ml-auto bg-violet-600 text-white' : 'border border-slate-200 bg-white text-slate-800'}`}>{m.text}<span className="block text-[10px] opacity-70">{m.at}{m.fromAdmin === asAdmin ? (m.read ? ' ✓✓ Seen' : ' ✓ Delivered') : ''}</span></p>
        ))}
      </div>
      <div className="flex gap-2">
        <input aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} placeholder={'Type a message'} className="min-w-0 flex-1 rounded-xl border border-violet-200 px-3 py-2 text-sm" />
        <button className="rounded-xl bg-violet-600 px-4 text-xs font-bold text-white">Send</button>
      </div>
    </form>
  );
}
