'use client';

import { MAX_COMPARE } from '@/lib/compare';
import React, { useMemo, createContext, useContext, useState, useEffect } from 'react';
import { useDemoStore } from '@/context/demoStore';
import { UserRole, TenantProfile, RoommateProfile, NotificationToast } from '@/types';
import { INITIAL_TENANT_PROFILE, INITIAL_ROOMMATES } from '@/data/mockData';

// Shared records (accounts, properties, rooms, residents, enquiries, complaints, reviews, documents,
// messages, notifications, ...) live in the single store from demoStore.ts. This context adds the
// tenant-only UI state (preferences, saved rooms, compare list) and the toast queue.
interface AppContextType {
  role: UserRole;
  isHydrated: boolean;
  tenantProfile: TenantProfile;
  updateTenantProfile: (updates: Partial<TenantProfile>) => void;
  roommates: RoommateProfile[];
  savedPropertyIds: string[];
  comparePropertyIds: string[];
  shortlistRoommateIds: string[];
  connectedRoommateIds: string[];
  toasts: NotificationToast[];
  toggleSaveProperty: (id: string) => void;
  toggleCompareProperty: (id: string) => boolean;
  clearCompare: () => void;
  toggleShortlistRoommate: (id: string) => void;
  connectRoommate: (id: string) => void;
  addToast: (title: string, message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  removeToast: (id: string) => void;
  resetDemoData: () => void;
}

type DemoStore = ReturnType<typeof useDemoStore>;
type FullContext = AppContextType & DemoStore;
const AppContext = createContext<FullContext | undefined>(undefined);

const STORAGE_KEYS = {
  TENANT: 'roomsync_tenant_profile',
  ROOMMATES: 'roomsync_roommates',
  SAVED: 'roomsync_saved_properties',
  COMPARE: 'roomsync_compare_properties',
  SHORTLIST: 'roomsync_shortlist_roommates',
  CONNECTED: 'roomsync_connected_roommates',
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [tenantProfile, setTenantProfileState] = useState<TenantProfile>(INITIAL_TENANT_PROFILE);
  const [roommates, setRoommatesState] = useState<RoommateProfile[]>(INITIAL_ROOMMATES);
  const [savedPropertyIds, setSavedPropertyIds] = useState<string[]>(['prop-1', 'prop-3']);
  const [comparePropertyIds, setComparePropertyIds] = useState<string[]>(['prop-1', 'prop-6']);
  const [shortlistRoommateIds, setShortlistRoommateIds] = useState<string[]>(['rm-1', 'rm-2']);
  const [connectedRoommateIds, setConnectedRoommateIds] = useState<string[]>(['rm-1']);
  const [toasts, setToasts] = useState<NotificationToast[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  // Load tenant-side UI state. Existing saved values are kept; nothing is deleted.
  useEffect(() => {
    try {
      const savedTenant = localStorage.getItem(STORAGE_KEYS.TENANT);
      if (savedTenant) setTenantProfileState(JSON.parse(savedTenant.replaceAll('@demo.com', '@roomsync.com')));
      const savedRoommates = localStorage.getItem(STORAGE_KEYS.ROOMMATES);
      if (savedRoommates) setRoommatesState(JSON.parse(savedRoommates));
      const savedFavs = localStorage.getItem(STORAGE_KEYS.SAVED);
      if (savedFavs) setSavedPropertyIds(JSON.parse(savedFavs));
      const savedComp = localStorage.getItem(STORAGE_KEYS.COMPARE);
      if (savedComp) setComparePropertyIds(JSON.parse(savedComp));
      const savedShortlist = localStorage.getItem(STORAGE_KEYS.SHORTLIST);
      if (savedShortlist) setShortlistRoommateIds(JSON.parse(savedShortlist));
      const savedConn = localStorage.getItem(STORAGE_KEYS.CONNECTED);
      if (savedConn) setConnectedRoommateIds(JSON.parse(savedConn));
    } catch (e) {
      console.warn('LocalStorage hydration error, using initial defaults:', e);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.TENANT, JSON.stringify(tenantProfile));
      localStorage.setItem(STORAGE_KEYS.ROOMMATES, JSON.stringify(roommates));
      localStorage.setItem(STORAGE_KEYS.SAVED, JSON.stringify(savedPropertyIds));
      localStorage.setItem(STORAGE_KEYS.COMPARE, JSON.stringify(comparePropertyIds));
      localStorage.setItem(STORAGE_KEYS.SHORTLIST, JSON.stringify(shortlistRoommateIds));
      localStorage.setItem(STORAGE_KEYS.CONNECTED, JSON.stringify(connectedRoommateIds));
    } catch (e) {
      console.error('Failed to sync to LocalStorage', e);
    }
  }, [isHydrated, tenantProfile, roommates, savedPropertyIds, comparePropertyIds, shortlistRoommateIds, connectedRoommateIds]);

  const addToast = (title: string, message: string, type: 'success' | 'info' | 'warning' | 'error' = 'success') => {
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6); // UI-only id, never stored
    const newToast: NotificationToast = { id, title, message, type, timestamp: new Date().toISOString() };
    setToasts((prev) => [newToast, ...prev.slice(0, 4)]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4500);
  };
  const removeToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const store = useDemoStore(addToast);
  const role: UserRole = store.currentAccount?.role ?? 'tenant';

  // Each tenant account keeps its own living preferences; the demo tenant keeps the original saved ones.
  const account = store.currentAccount;
  const ownId = account?.role === 'tenant' && account.id !== 'tenant-demo' ? account.id : null;
  const [own, setOwn] = useState<Record<string, TenantProfile> | null>(null);
  useEffect(() => {
    try { setOwn(JSON.parse(localStorage.getItem('roomsync.profiles') ?? '{}')); } catch { setOwn({}); }
  }, []);
  useEffect(() => { if (own) localStorage.setItem('roomsync.profiles', JSON.stringify(own)); }, [own]);
  const blank = useMemo(() => ({ ...INITIAL_TENANT_PROFILE, name: account?.name ?? '' }), [account?.name]);
  const profile = ownId ? own?.[ownId] ?? blank : tenantProfile;

  const updateTenantProfile = (updates: Partial<TenantProfile>) => {
    if (ownId) setOwn((all) => ({ ...all, [ownId]: { ...(all?.[ownId] ?? blank), ...updates } }));
    else setTenantProfileState((prev) => ({ ...prev, ...updates }));
    addToast('Preferences Updated', 'Room and roommate compatibility scores have been recalculated!', 'success');
  };

  const toggleSaveProperty = (id: string) => {
    setSavedPropertyIds((prev) => {
      const exists = prev.includes(id);
      addToast(exists ? 'Removed from Saved' : 'Saved to Shortlist', exists ? 'Property removed from your shortlist.' : 'Property added to your saved list.', exists ? 'info' : 'success');
      return exists ? prev.filter((item) => item !== id) : [...prev, id];
    });
  };

  const toggleCompareProperty = (id: string): boolean => {
    let success = true;
    setComparePropertyIds((prev) => {
      if (prev.includes(id)) { addToast('Removed from Compare', 'Property removed from comparison table.', 'info'); return prev.filter((item) => item !== id); }
      if (prev.length >= MAX_COMPARE) { addToast('Comparison full', `You can compare up to ${MAX_COMPARE} properties. Remove one to add another.`, 'warning'); success = false; return prev; }
      addToast('Added to Compare', 'Property added to comparison table.', 'success');
      return [...prev, id];
    });
    return success;
  };

  const clearCompare = () => { setComparePropertyIds([]); addToast('Comparison Cleared', 'All properties removed from comparison.', 'info'); };

  const toggleShortlistRoommate = (id: string) => {
    setShortlistRoommateIds((prev) => {
      const exists = prev.includes(id);
      addToast(exists ? 'Shortlist Updated' : 'Roommate Shortlisted', exists ? 'Roommate removed from your shortlist.' : 'Roommate added to your shortlisted partners.', exists ? 'info' : 'success');
      return exists ? prev.filter((item) => item !== id) : [...prev, id];
    });
  };

  const connectRoommate = (id: string) => {
    if (!connectedRoommateIds.includes(id)) {
      setConnectedRoommateIds((prev) => [...prev, id]);
      addToast('Connection Request Sent', 'Simulated connection request transmitted to roommate!', 'success');
    } else {
      addToast('Already Connected', 'You have already sent a connection request to this profile.', 'info');
    }
  };

  const resetDemoData = () => {
    // Explicit admin action. Resets RoomSync sample data only; other apps' storage and the one-time pre-v5 backup are left alone.
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    store.resetStore();
    setTenantProfileState(INITIAL_TENANT_PROFILE);
    setRoommatesState(INITIAL_ROOMMATES);
    setSavedPropertyIds(['prop-1', 'prop-3']);
    setComparePropertyIds(['prop-1', 'prop-6']);
    setShortlistRoommateIds(['rm-1', 'rm-2']);
    setConnectedRoommateIds(['rm-1']);
  };

  return (
    <AppContext.Provider
      value={{
        ...store,
        role,
        isHydrated: isHydrated && store.storeReady,
        tenantProfile: profile, updateTenantProfile, roommates, savedPropertyIds, comparePropertyIds, shortlistRoommateIds, connectedRoommateIds, toasts,
        toggleSaveProperty, toggleCompareProperty, clearCompare, toggleShortlistRoommate, connectRoommate, addToast, removeToast, resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
}
