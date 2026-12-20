'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { useApp } from '@/context/AppContext';

const KEY = 'roomsync_active_stay';
const listeners = new Set<() => void>();
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };

/**
 * A tenant can stay at several properties at once. This returns every live stay of the signed-in tenant and the one
 * currently selected (remembered in the browser), so each resident page shows one property at a time.
 */
export function useMyStay() {
  const { residents, allResidents, currentAccount } = useApp();
  const stored = useSyncExternalStore(subscribe, read, () => null);
  const live = residents.filter((r) => r.tenantId === currentAccount?.id);
  const past = allResidents.filter((r) => r.tenantId === currentAccount?.id && (r.status ?? 'active') === 'checked-out');
  const current = live.find((r) => r.id === stored) ?? live[0] ?? past[past.length - 1];
  const select = useCallback((id: string) => { try { localStorage.setItem(KEY, id); } catch { /* storage unavailable: selection just won't persist */ } listeners.forEach((l) => l()); }, []);
  return { stays: live, current, select };
}
