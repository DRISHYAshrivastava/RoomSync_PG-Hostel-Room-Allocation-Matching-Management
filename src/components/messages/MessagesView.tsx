'use client';
import { presence, useTrust } from '@/lib/trust';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import PhotoAvatar from '@/components/common/Avatar';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCheck, Check, Download, Eye, FileText, Image as ImageIcon, MessageSquare, Paperclip, Plus, Reply, Search, Send, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import CallButton from '@/components/common/CallButton';
import DocPreviewModal, { downloadDocument } from '@/components/docs/DocPreviewModal';
import { ALLOWED_TYPES, MAX_FILE_BYTES, deleteFile, detectMime, formatBytes, newFileRef, putFile, validateFile } from '@/lib/fileStore';
import { KIND_LABEL, ROLE_NOUN, searchConversations, summarizeConversations, type ConversationSummary } from '@/lib/messaging';
import type { DocumentRecord, Message, UserRole } from '@/types';

const MAX_FILES = 3;
const MAX_BODY = 2000;

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';

function Avatar({ name, role, avatarRef, size = 'h-10 w-10' }: { name: string; role?: UserRole; avatarRef?: string; size?: string }) {
  return <PhotoAvatar name={name} role={role ?? 'admin'} avatarRef={avatarRef} size={`${size} text-xs`} />;
}

const dayKey = (iso: string) => iso.slice(0, 10);
function listTime(iso: string): string {
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
const fullTime = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
function dayLabel(key: string): string {
  const d = new Date(key + 'T00:00:00');
  const today = new Date(); const y = new Date(); y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function readState(s: ConversationSummary): { label: string; cls: string } {
  if (s.unread > 0) return { label: 'Unread', cls: 'bg-rose-100 text-rose-700' };
  if (s.lastIsMine) return s.lastSeen ? { label: 'Seen', cls: 'bg-emerald-100 text-emerald-700' } : { label: 'Delivered', cls: 'bg-slate-100 text-slate-600' };
  return { label: 'Read', cls: 'bg-slate-100 text-slate-600' };
}

/* ------------------------------------------------------------------ */
export default function MessagesView() {
  const { currentAccount, conversations, messages, documents, contacts, properties, residents, startConversation, markConversationRead } = useApp();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const selectedId = params.get('c');
  const [query, setQuery] = useState('');
  const [localFilter, setLocalFilter] = useState('all');
  const { activePropertyId, setActivePropertyId } = useApp();
  const isOwner = currentAccount?.role === 'owner';
  const propertyFilter = isOwner ? activePropertyId : localFilter;
  const setPropertyFilter = isOwner ? setActivePropertyId : setLocalFilter;
  const [picker, setPicker] = useState(false);
  void residents;

  const me = currentAccount;
  const summaries = useMemo(
    () => (me ? summarizeConversations(me.id, conversations, messages, contacts, properties) : []),
    [me, conversations, messages, contacts, properties],
  );
  const propertyOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const s of summaries) seen.set(s.conversation.propertyId, s.propertyName);
    return [...seen.entries()];
  }, [summaries]);
  const hits = useMemo(
    () => searchConversations(summaries.filter((s) => propertyFilter === 'all' || s.conversation.propertyId === propertyFilter), messages, documents, query),
    [summaries, messages, documents, query, propertyFilter],
  );

  const selected = summaries.find((s) => s.conversation.id === selectedId && (propertyFilter === 'all' || s.conversation.propertyId === propertyFilter));
  const select = (id: string | null) => router.replace(id ? `${path}?c=${encodeURIComponent(id)}` : path, { scroll: false });

  // Opening a conversation marks what the other person wrote as read.
  const unreadHere = selected?.unread ?? 0;
  const selectedConvId = selected?.conversation.id;
  useEffect(() => { if (selectedConvId && unreadHere > 0) markConversationRead(selectedConvId); }, [selectedConvId, unreadHere, markConversationRead]);

  if (!me) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Messages</h1>
          <p className="text-sm text-slate-600">One shared conversation per pair. Both people always see the same messages.</p>
        </div>
      </div>

      <div className="flex h-[max(34rem,calc(100dvh-15rem))] overflow-hidden rounded-2xl border border-violet-200 bg-white shadow-sm">
        {/* ---------- conversation list ---------- */}
        <section aria-label="Conversations" className={`${selected ? 'hidden md:flex' : 'flex'} w-full flex-col border-r border-violet-100 md:w-80 lg:w-96 md:shrink-0`}>
          <div className="space-y-2 border-b border-violet-100 p-3">
            <div className="flex items-center gap-2">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">Search conversations</span>
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder="Search people, property, messages, files"
                  className="w-full rounded-xl border border-violet-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none" />
              </label>
              <button type="button" onClick={() => setPicker(true)} className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-3 py-2 text-xs font-bold text-white shadow hover:opacity-95">
                <Plus className="h-3.5 w-3.5" />New
              </button>
            </div>
            {!isOwner && propertyOptions.length > 1 && (
              <select aria-label="Filter by property" value={propertyFilter} onChange={(e) => setPropertyFilter(e.target.value)} className="w-full rounded-xl border border-violet-200 bg-white px-2 py-1.5 text-xs text-slate-900">
                <option value="all">All properties</option>
                {propertyOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            )}
          </div>
          <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto">
            {hits.length === 0 && (
              <li className="px-4 py-10 text-center text-xs text-slate-600">
                {summaries.length === 0 ? 'No conversations yet. Use New to start one.' : 'Nothing matches your search.'}
              </li>
            )}
            {hits.map(({ summary: s, snippet }) => {
              const rs = readState(s);
              const active = s.conversation.id === selectedId;
              const preview = snippet ?? (s.last ? (s.last.body || (s.last.attachmentIds.length ? `${s.last.attachmentIds.length} attachment${s.last.attachmentIds.length > 1 ? 's' : ''}` : '')) : 'No messages yet');
              return (
                <li key={s.conversation.id}>
                  <button type="button" onClick={() => select(s.conversation.id)} data-testid="conversation-item" data-unread={s.unread}
                    className={`flex w-full items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-violet-50 ${active ? 'bg-violet-100/70' : s.unread ? 'bg-violet-50/60' : ''}`}>
                    <Avatar name={s.otherName} role={s.otherRole} avatarRef={contacts.find((x) => x.accountId === s.otherId)?.avatarRef} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={`truncate text-sm text-slate-900 ${s.unread ? 'font-extrabold' : 'font-bold'}`}>{s.otherName}</span>
                        {s.last && <time dateTime={s.last.createdAt} className="shrink-0 text-[10px] font-semibold text-slate-500">{listTime(s.last.createdAt)}</time>}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] font-semibold text-violet-800">{s.propertyName} · {KIND_LABEL[s.conversation.kind]}</span>
                      <span className={`mt-0.5 block truncate text-xs ${s.unread ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>{s.lastIsMine && !snippet ? 'You: ' : ''}{preview}</span>
                      <span className="mt-1.5 flex items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${rs.cls}`}>{rs.label}</span>
                        {s.unread > 0 && <span data-testid="unread-count" className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-extrabold text-white">{s.unread}<span className="sr-only"> unread</span></span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ---------- thread ---------- */}
        <section aria-label="Conversation" className={`${selected ? 'flex' : 'hidden md:flex'} min-w-0 flex-1 flex-col`}>
          {selected ? (
            <Thread key={selected.conversation.id} summary={selected} onBack={() => select(null)} />
          ) : (
            <div className="m-auto max-w-xs p-6 text-center">
              {selectedId && !summaries.some((s) => s.conversation.id === selectedId) && <p role="alert" className="mb-3 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">That conversation is not available to you. Only its two participants can open it.</p>}
              <MessageSquare className="mx-auto h-10 w-10 text-violet-300" />
              <p className="mt-2 text-sm font-bold text-slate-800">Select a conversation</p>
              <p className="mt-1 text-xs text-slate-600">Messages, replies and files are shared only between the two people in a conversation.</p>
            </div>
          )}
        </section>
      </div>

      {picker && <NewConversation onClose={() => setPicker(false)} onPick={(propertyId, otherAccountId) => {
        const r = startConversation({ propertyId, otherAccountId });
        if (r.ok) { setPicker(false); select(r.value); }
      }} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
function NewConversation({ onClose, onPick }: { onClose: () => void; onPick: (propertyId: string, otherAccountId: string) => void }) {
  const { currentAccount, contacts, properties } = useApp();
  const me = currentAccount!;
  // Only the three valid pairs: owner and resident, manager and resident, owner and manager.
  const valid = (r: UserRole) => (me.role === 'tenant' ? r === 'owner' || r === 'manager' : me.role === 'owner' ? r === 'tenant' || r === 'manager' : me.role === 'manager' ? r === 'tenant' || r === 'owner' : false);
  const options = contacts.filter((c) => c.propertyId && valid(c.role));
  const byProperty = new Map<string, typeof options>();
  for (const c of options) { const l = byProperty.get(c.propertyId!); if (l) l.push(c); else byProperty.set(c.propertyId!, [c]); }
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-indigo-950/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Start a conversation">
      <div className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-violet-100 px-4 py-3">
          <p className="text-sm font-extrabold text-slate-900">Start a conversation</p>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-600 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        <div className="overflow-y-auto p-3">
          {options.length === 0 && (
            <p className="p-4 text-center text-xs text-slate-600">{me.role === 'tenant' ? 'You can message your owner and manager once you have a bed in a PG.' : 'There is nobody to message yet. Residents and managers appear here once they are linked to one of your properties.'}</p>
          )}
          {[...byProperty.entries()].map(([pid, list]) => (
            <div key={pid} className="mb-3">
              <p className="px-1 pb-1 text-[11px] font-bold uppercase tracking-wide text-slate-600">{properties.find((p) => p.id === pid)?.name ?? 'Property'}</p>
              <ul className="space-y-1">
                {list.map((c) => (
                  <li key={c.accountId + pid}>
                    <button type="button" onClick={() => onPick(pid, c.accountId)} className="flex w-full items-center gap-3 rounded-xl border border-violet-100 px-3 py-2 text-left hover:bg-violet-50">
                      <Avatar name={c.name} role={c.role} avatarRef={c.avatarRef} size="h-9 w-9" />
                      <span><span className="block text-sm font-bold text-slate-900">{c.name}</span><span className="block text-[11px] text-slate-600">{ROLE_NOUN[c.role]}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function Thread({ summary, onBack }: { summary: ConversationSummary; onBack: () => void }) {
  const { seen: lastActive } = useTrust();
  const { currentAccount, messages, documents, contacts, residents, sendMessage, addDocumentRecord, archiveDocument, addToast } = useApp();
  const me = currentAccount!;
  const conv = summary.conversation;
  const thread = useMemo(() => messages.filter((m) => m.conversationId === conv.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [messages, conv.id]);
  const other = contacts.find((c) => c.accountId === summary.otherId);
  const docById = useMemo(() => new Map(documents.map((d) => [d.id, d])), [documents]);

  const [body, setBody] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<DocumentRecord | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const lastId = thread[thread.length - 1]?.id;
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [lastId]);

  const myResidentId = me.role === 'tenant' ? residents.find((r) => r.tenantId === me.id && r.propertyId === conv.propertyId)?.id : undefined;
  const callNoun = summary.otherRole ? ROLE_NOUN[summary.otherRole] : 'Contact';

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = [...files]; let problem = '';
    for (const f of Array.from(list)) {
      const e = validateFile(f);
      if (e) { problem = `${f.name}: ${e}`; continue; }
      if (next.length >= MAX_FILES) { problem = `You can attach up to ${MAX_FILES} files per message.`; break; }
      next.push(f);
    }
    setFiles(next); setErr(problem);
    if (fileInput.current) fileInput.current.value = '';
  };

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = body.trim();
    if (busy) return;
    if (!text && files.length === 0) { setErr('Write a message or attach a file.'); return; }
    if (text.length > MAX_BODY) { setErr(`Messages can be up to ${MAX_BODY} characters.`); return; }
    setBusy(true); setErr('');
    const refs: string[] = []; const ids: string[] = [];
    try {
      for (const f of files) {
        const ref = newFileRef(); await putFile(ref, f); refs.push(ref);
        const res = addDocumentRecord({ category: 'attachment', title: f.name, fileName: f.name, mimeType: detectMime(f), sizeBytes: f.size, propertyId: conv.propertyId, residentId: myResidentId, fileRef: ref });
        if (!res.ok) throw new Error(res.error);
        ids.push(res.value);
      }
      const sent = sendMessage(conv.id, { body: text, replyToId: replyTo?.id, attachmentIds: ids });
      if (!sent.ok) throw new Error(sent.error);
      setBody(''); setFiles([]); setReplyTo(null);
    } catch (ex) {
      // Nothing half-sent: drop the files that were stored for this attempt.
      for (const id of ids) archiveDocument(id);
      for (const r of refs) await deleteFile(r).catch(() => undefined);
      setErr(ex instanceof Error ? ex.message : 'Could not send the message.');
    } finally { setBusy(false); }
  };

  const days: { key: string; items: Message[] }[] = [];
  for (const m of thread) { const k = dayKey(m.createdAt); const g = days[days.length - 1]; if (g && g.key === k) g.items.push(m); else days.push({ key: k, items: [m] }); }

  const jumpTo = (id: string) => { const el = document.getElementById(`msg-${id}`); el?.scrollIntoView({ block: 'center', behavior: 'smooth' }); el?.classList.add('ring-2', 'ring-violet-400'); setTimeout(() => el?.classList.remove('ring-2', 'ring-violet-400'), 1500); };
  const name = (id: string) => (id === me.id ? 'You' : contacts.find((c) => c.accountId === id)?.name ?? 'Former contact');

  return (
    <>
      <header className="flex flex-wrap items-center gap-3 border-b border-violet-100 px-3 py-2.5 sm:px-4">
        <button type="button" onClick={onBack} aria-label="Back to conversations" className="rounded-lg p-1.5 text-violet-700 hover:bg-violet-100 md:hidden"><ArrowLeft className="h-5 w-5" /></button>
        <Avatar name={summary.otherName} role={summary.otherRole} avatarRef={other?.avatarRef} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold text-slate-900">{summary.otherName} <span className="text-xs font-semibold text-slate-600">· {callNoun}</span></p>
          <p className="truncate text-[11px] font-semibold text-violet-800">{other ? `${presence(lastActive[other.accountId])} · ` : ''}{summary.propertyName} · {KIND_LABEL[conv.kind]}</p>
        </div>
        {other && <CallButton label={`Call ${callNoun}`} phone={other.phone} name={summary.otherName} />}
      </header>

      <div className="flex-1 space-y-1 overflow-y-auto bg-slate-50/70 px-3 py-3 sm:px-4" data-testid="thread">
        {thread.length === 0 && <p className="py-10 text-center text-xs text-slate-600">No messages yet. Say hello below.</p>}
        {days.map((g) => (
          <div key={g.key}>
            <p className="my-3 text-center text-[10px] font-bold uppercase tracking-wide text-slate-500">{dayLabel(g.key)}</p>
            {g.items.map((m) => {
              const mine = m.senderId === me.id;
              const quoted = m.replyToId ? thread.find((x) => x.id === m.replyToId) : undefined;
              const seen = mine && m.readBy.some((id) => id !== me.id);
              return (
                <div key={m.id} className={`group mb-2 flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div id={`msg-${m.id}`} data-testid="message" data-mine={mine} className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm transition-shadow sm:max-w-[70%] ${mine ? 'rounded-br-md bg-violet-600 text-white' : 'rounded-bl-md border border-violet-100 bg-white text-slate-900'}`}>
                    {quoted && (
                      <button type="button" onClick={() => jumpTo(quoted.id)} className={`mb-1.5 block w-full rounded-lg border-l-4 px-2 py-1 text-left text-[11px] ${mine ? 'border-white/70 bg-white/15 text-white' : 'border-violet-400 bg-violet-50 text-slate-700'}`}>
                        <span className="block font-bold">{name(quoted.senderId)}</span>
                        <span className="line-clamp-2">{quoted.body || 'Attachment'}</span>
                      </button>
                    )}
                    {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                    {m.attachmentIds.length > 0 && (
                      <ul className="mt-1.5 space-y-1.5">
                        {m.attachmentIds.map((id) => {
                          const d = docById.get(id);
                          if (!d) return <li key={id} className={`rounded-lg px-2 py-1.5 text-[11px] ${mine ? 'bg-white/15' : 'bg-slate-100 text-slate-600'}`}>Attachment is no longer available</li>;
                          return (
                            <li key={id} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${mine ? 'bg-white/15' : 'bg-violet-50'}`}>
                              {d.mimeType.startsWith('image/') ? <ImageIcon className="h-4 w-4 shrink-0" /> : <FileText className="h-4 w-4 shrink-0" />}
                              <span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{d.fileName}</span><span className={`block text-[10px] ${mine ? 'text-white/80' : 'text-slate-600'}`}>{formatBytes(d.sizeBytes)}</span></span>
                              <button type="button" onClick={() => setPreview(d)} aria-label={`Preview ${d.fileName}`} className={`rounded-md p-1.5 ${mine ? 'hover:bg-white/20' : 'hover:bg-violet-100 text-violet-700'}`}><Eye className="h-4 w-4" /></button>
                              <button type="button" onClick={async () => { const er = await downloadDocument(d); if (er) addToast('Could not download', er, 'error'); }} aria-label={`Download ${d.fileName}`} className={`rounded-md p-1.5 ${mine ? 'hover:bg-white/20' : 'hover:bg-violet-100 text-violet-700'}`}><Download className="h-4 w-4" /></button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <div className={`mt-1 flex items-center justify-end gap-2 text-[10px] ${mine ? 'text-white/80' : 'text-slate-500'}`}>
                      <button type="button" onClick={() => setReplyTo(m)} aria-label="Reply to this message" className="inline-flex items-center gap-0.5 font-bold opacity-80 hover:opacity-100 focus:opacity-100"><Reply className="h-3 w-3" />Reply</button>
                      <time dateTime={m.createdAt} title={fullTime(m.createdAt)}>{new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</time>
                      {mine && (seen ? <span className="inline-flex items-center gap-0.5" title="Seen"><CheckCheck className="h-3 w-3" /><span>Seen</span></span> : <span className="inline-flex items-center" title="Delivered"><Check className="h-3 w-3" /><span>Delivered</span></span>)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        <div ref={end} />
      </div>

      <form onSubmit={submit} className="space-y-2 border-t border-violet-100 bg-white p-3">
        {replyTo && (
          <div className="flex items-start gap-2 rounded-lg border-l-4 border-violet-500 bg-violet-50 px-2 py-1.5 text-[11px] text-slate-700">
            <span className="min-w-0 flex-1"><span className="block font-bold">Replying to {name(replyTo.senderId)}</span><span className="line-clamp-1">{replyTo.body || 'Attachment'}</span></span>
            <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply" className="rounded p-0.5 hover:bg-violet-100"><X className="h-3.5 w-3.5" /></button>
          </div>
        )}
        {files.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {files.map((f, i) => (
              <li key={f.name + i} className="flex max-w-full items-center gap-1.5 rounded-lg bg-violet-50 px-2 py-1 text-[11px] font-semibold text-slate-800">
                <Paperclip className="h-3 w-3 shrink-0" /><span className="truncate">{f.name}</span><span className="text-slate-500">{formatBytes(f.size)}</span>
                <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} className="rounded p-0.5 hover:bg-violet-100"><X className="h-3 w-3" /></button>
              </li>
            ))}
          </ul>
        )}
        {err && <p role="alert" className="rounded-lg bg-rose-50 px-2 py-1.5 text-xs font-semibold text-rose-700">{err}</p>}
        <div className="flex items-end gap-2">
          <input ref={fileInput} type="file" multiple hidden accept={`.pdf,.jpg,.jpeg,.png,${ALLOWED_TYPES.join(',')}`} onChange={(e) => addFiles(e.target.files)} data-testid="attach-input" />
          <button type="button" onClick={() => fileInput.current?.click()} aria-label="Attach a file" className="rounded-xl border border-violet-200 p-2.5 text-violet-700 hover:bg-violet-50"><Paperclip className="h-4 w-4" /></button>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={1} maxLength={MAX_BODY + 200} aria-label="Message" placeholder="Write a message"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void submit(); } }}
            className="max-h-32 min-h-[2.5rem] flex-1 resize-none rounded-xl border border-violet-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none" />
          <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow hover:opacity-95 disabled:opacity-60"><Send className="h-4 w-4" /><span className="hidden sm:inline">{busy ? 'Sending' : 'Send'}</span><span className="sr-only sm:hidden">Send</span></button>
        </div>
        <p className="text-[10px] text-slate-500">Enter sends, Shift+Enter adds a line. Attach up to {MAX_FILES} files: PDF, JPG or PNG, {formatBytes(MAX_FILE_BYTES)} each. Files are kept in this browser in the prototype.</p>
      </form>
      {preview && <DocPreviewModal doc={preview} onClose={() => setPreview(null)} />}
    </>
  );
}
