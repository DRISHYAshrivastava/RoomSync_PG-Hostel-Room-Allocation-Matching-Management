import type { StoreData, Notification, NotificationType, UserRole } from '@/types';
import { newId } from '../ids';
import { Actor, actorFor, ERR } from '../permissions';
import { recompute, nowIso, fail, type OpResult, type Toast } from '../storeCore';
import { resolveHref, type HrefInput } from './routes';

export type Fail = { ok: false; error: string };

/** Success result. Re-derives occupancy so every op leaves the store consistent. */
export function done<T>(data: StoreData, value: T, toast?: Toast): OpResult<T> {
  return { ok: true, data: recompute(data), value, toast };
}

/** Signed-in, active actor with one of the allowed roles; otherwise a failure result. */
export function guard(data: StoreData, actorId: string | null | undefined, roles?: UserRole[]): Actor | Fail {
  const a = actorFor(data, actorId);
  if (!a) return fail(ERR.signIn);
  if (roles && !roles.includes(a.role)) return fail(ERR.notAllowed);
  return a;
}
export const isFail = (x: Actor | Fail): x is Fail => 'ok' in x;

interface NotifyInput { type: NotificationType; title: string; body: string; refType?: string; refId?: string; href?: HrefInput }

/**
 * Adds a persistent notification for each recipient that is a real, active account (never the actor).
 * The destination link is resolved per recipient role, so every person is sent to a page they may open.
 */
export function notify(data: StoreData, recipients: Iterable<string | undefined>, n: NotifyInput, exceptId?: string): StoreData {
  const ids = new Set<string>();
  for (const r of recipients) if (r && r !== exceptId) ids.add(r);
  const live = data.accounts.filter((a) => ids.has(a.id) && a.status === 'active');
  if (!live.length) return data;
  const taken = new Set(data.notifications.map((x) => x.id));
  const created: Notification[] = live.map((acc) => {
    const id = newId('ntf', taken); taken.add(id);
    const { href: _href, ...rest } = n; void _href;
    return { id, recipientId: acc.id, createdAt: nowIso(), read: false, ...rest, href: resolveHref(acc.role, n) };
  });
  return { ...data, notifications: [...created, ...data.notifications] };
}

export const idsOf = (list: { id: string }[]) => list.map((x) => x.id);
export const isPositiveMoney = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
export const isIsoDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
