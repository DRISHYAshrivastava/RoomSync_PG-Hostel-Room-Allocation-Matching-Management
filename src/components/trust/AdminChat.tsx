'use client';
import { useState } from 'react';
import { saveTrust, uid, useTrust } from '@/lib/trust';

export default function AdminChat({ userId, asAdmin = false }: { userId: string; asAdmin?: boolean }) {
  const { chat } = useTrust();
  const [text, setText] = useState('');
  return (
    <form className="space-y-2" onSubmit={(e) => {
      e.preventDefault();
      if (!text.trim()) return;
      saveTrust((t) => ({ chat: [...t.chat, { id: uid(), userId, fromAdmin: asAdmin, text: text.trim(), at: new Date().toLocaleString('en-IN') }] }));
      setText('');
    }}>
      <div className="max-h-48 space-y-1 overflow-y-auto">
        {chat.filter((m) => m.userId === userId).map((m) => (
          <p key={m.id} className={`w-fit max-w-[85%] rounded-xl px-3 py-1.5 text-xs ${m.fromAdmin === asAdmin ? 'ml-auto bg-violet-600 text-white' : 'bg-slate-100'}`}>{m.text}<span className="block text-[10px] opacity-70">{m.at}</span></p>
        ))}
      </div>
      <div className="flex gap-2">
        <input aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} placeholder={asAdmin ? 'Message this person' : 'Message the admin'} className="min-w-0 flex-1 rounded-xl border border-violet-200 px-3 py-2 text-xs" />
        <button className="rounded-xl bg-violet-600 px-4 text-xs font-bold text-white">Send</button>
      </div>
    </form>
  );
}
