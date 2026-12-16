'use client';
import { useSyncExternalStore } from 'react';

export interface Trust {
  reports: { id: string; propertyId: string; by: string; reason: string }[];
  proofs: { id: string; ownerId: string; ref: string; name: string; status: 'submitted' | 'approved' | 'rejected'; at?: string }[];
  seen: Record<string, number>; prefs: string[];
  requests: { id: string; ownerId: string; text: string; done: boolean }[];
  chat: { id: string; userId: string; fromAdmin: boolean; text: string; at: string; read?: boolean }[];
}
const KEY = 'roomsync.trust';
const EMPTY: Trust = { reports: [], proofs: [], requests: [], chat: [], seen: {}, prefs: [] };
let raw: string | null = null, cache = EMPTY;
export const read = () => {
  const next = localStorage.getItem(KEY);
  if (next !== raw) { raw = next; try { cache = { ...EMPTY, ...JSON.parse(next ?? '{}') }; } catch { cache = EMPTY; } }
  return cache;
};
const subscribe = (fn: () => void) => {
  window.addEventListener('storage', fn); window.addEventListener(KEY, fn);
  return () => { window.removeEventListener('storage', fn); window.removeEventListener(KEY, fn); };
};
export const uid = () => crypto.randomUUID();
export function saveTrust(change: (t: Trust) => Partial<Trust>) {
  const t = read();
  localStorage.setItem(KEY, JSON.stringify({ ...t, ...change(t) }));
  window.dispatchEvent(new Event(KEY));
}
export const useTrust = () => useSyncExternalStore(subscribe, read, () => EMPTY);

export const presence = (at?: number) => !at ? 'Offline' : Date.now() - at < 70000 ? 'Online' : `Last seen ${new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`;
export function verifyStatus(proofs: Trust['proofs'], ownerId?: string) {
  const mine = proofs.filter((p) => p.ownerId === ownerId);
  return mine.some((p) => p.status === 'approved') ? 'Verified' : mine.some((p) => p.status === 'submitted') ? 'Under review' : mine.length ? 'Rejected' : 'Not verified';
}
