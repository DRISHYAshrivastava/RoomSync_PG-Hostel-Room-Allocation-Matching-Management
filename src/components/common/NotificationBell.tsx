'use client';
import { saveTrust } from '@/lib/trust';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { notificationHref } from '@/lib/ops/routes';

export function timeAgo(iso: string, now: number = Date.now()): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** The bell in every portal header: unread count, the latest notifications, open-and-mark-read, mark all as read. */
export default function NotificationBell() {
  const { currentAccount, notifications, markNotificationRead, markAllNotificationsRead } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const myId = currentAccount?.id;
  useEffect(() => {
    if (!myId) return;
    const beat = () => saveTrust((t) => ({ seen: { ...t.seen, [myId]: Date.now() } }));
    beat(); const timer = setInterval(beat, 30000);
    return () => clearInterval(timer);
  }, [myId]);

  if (!currentAccount) return null;
  const role = currentAccount.role;
  const list = [...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
  const unread = notifications.filter((n) => !n.read).length;

  const openOne = (id: string) => {
    const n = notifications.find((x) => x.id === id); if (!n) return;
    if (!n.read) markNotificationRead(id);
    setOpen(false);
    router.push(notificationHref(role, n));
  };

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="true" aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications, none unread'}
        className="relative rounded-xl p-2 text-violet-700 transition-colors hover:bg-violet-100">
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span data-testid="bell-count" className="absolute -right-0.5 -top-0.5 flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold leading-[18px] text-white ring-2 ring-white">{unread > 99 ? '99+' : unread}</span>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label="Notifications" className="fixed inset-x-2 top-16 z-50 max-h-[75vh] overflow-hidden rounded-2xl border border-violet-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between border-b border-violet-100 px-4 py-3">
            <p className="text-sm font-extrabold text-slate-900">Notifications{unread > 0 && <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">{unread} unread</span>}</p>
            <button type="button" disabled={unread === 0} onClick={() => markAllNotificationsRead()}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-violet-700 hover:bg-violet-50 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-transparent">
              <CheckCheck className="h-3.5 w-3.5" />Mark all as read
            </button>
          </div>
          <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
            {list.length === 0 && <li className="px-4 py-8 text-center text-xs text-slate-600">You are all caught up. New messages, uploads and updates will appear here.</li>}
            {list.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => openOne(n.id)} className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-violet-50 ${n.read ? '' : 'bg-violet-50/60'}`}>
                  <span aria-hidden="true" className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-rose-500'}`} />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-xs text-slate-900 ${n.read ? 'font-semibold' : 'font-extrabold'}`}>{n.title}<span className="sr-only">{n.read ? ' (read)' : ' (unread)'}</span></span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-slate-700">{n.body}</span>
                    <span className="mt-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500">{n.type.replace('-', ' ')} · {timeAgo(n.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
