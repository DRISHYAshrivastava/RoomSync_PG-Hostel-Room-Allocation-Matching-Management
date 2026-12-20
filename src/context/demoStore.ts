'use client';

/* eslint-disable react-hooks/refs --
   The store keeps its latest snapshot and session in refs so that two operations fired from the same
   event handler both see the result of the first one. The refs are only read inside operations, which
   run from event handlers, never while rendering. */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { StoreData, Complaint, ComplaintStatus, PublicAccount } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import { STORE_KEY, SESSION_KEY, LEGACY_KEYS, loadStoreFrom } from '@/lib/migrate';
import { viewFor } from '@/lib/selectors';
import * as ops from '@/lib/storeOps';
import type { OpResult } from '@/lib/storeOps';

type ToastFn = (title: string, message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
export type Outcome<T = void> = { ok: true; value: T } | { ok: false; error: string };

/**
 * The one shared store. All state lives in a single StoreData snapshot. Every change goes through a
 * pure operation in lib/storeOps, which checks permissions for the signed-in account and either
 * returns an error (nothing changes) or the next snapshot.
 */
export function useDemoStore(addToast: ToastFn) {
  const [data, setData] = useState<StoreData>(() => buildSeedStore());
  const dataRef = useRef(data);
  const [sessionId, setSessionIdState] = useState<string | null>(null);
  const sessionRef = useRef<string | null>(null);
  const [activePropertyId, setActivePropertyId] = useState<string>('all');
  const [storeReady, setStoreReady] = useState(false);

  const commit = (next: StoreData) => { dataRef.current = next; setData(next); };
  const setSession = (id: string | null) => { sessionRef.current = id; setSessionIdState(id); };

  /* ---------- load (versioned, non-destructive) ---------- */
  useEffect(() => {
    try {
      const hadCurrent = !!localStorage.getItem(STORE_KEY);
      if (!hadCurrent) {
        // One-time safety copy of anything written by older versions. Old keys are never removed.
        try {
          const legacy = Object.values(LEGACY_KEYS).map((k) => [k, localStorage.getItem(k)] as const).filter(([, v]) => v);
          if (legacy.length && !localStorage.getItem('roomsync_backup_pre_v5')) localStorage.setItem('roomsync_backup_pre_v5', JSON.stringify(Object.fromEntries(legacy)));
        } catch { /* backup is best-effort */ }
      }
      const loaded = loadStoreFrom(localStorage);
      // Hydration from localStorage must run after mount (SSR has no storage); intentional one-time load.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (loaded) commit(loaded);
      const rawSession = localStorage.getItem(SESSION_KEY);
      let sid: string | null = null, active = 'all';
      if (rawSession) { const s = JSON.parse(rawSession); sid = s.sessionId ?? null; active = s.activePropertyId || 'all'; }
      else { const v3 = localStorage.getItem(LEGACY_KEYS.store); if (v3) { const s = JSON.parse(v3); sid = s.sessionId ?? null; active = s.activePropertyId || 'all'; } }
      setSession(sid); setActivePropertyId(active);
    } catch (e) {
      console.warn('Store hydrate failed, using defaults', e);
    }
    setStoreReady(true);
  }, []);

  useEffect(() => {
    if (!storeReady) return;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); localStorage.setItem('roomsync_ver', String(data.schemaVersion)); }
    catch (e) { console.warn('Store persist failed (storage full?)', e); }
  }, [storeReady, data]);

  useEffect(() => {
    if (!storeReady) return;
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ sessionId, activePropertyId })); } catch { /* ignore */ }
  }, [storeReady, sessionId, activePropertyId]);

  /* ---------- operation runner ---------- */
  function run<T>(op: (d: StoreData, actorId: string | null) => OpResult<T>): Outcome<T> {
    const res = op(dataRef.current, sessionRef.current);
    if (!res.ok) { addToast('Not allowed', res.error, 'error'); return { ok: false, error: res.error }; }
    commit(res.data);
    if (res.toast) addToast(res.toast.title, res.toast.message, res.toast.type ?? 'success');
    return { ok: true, value: res.value };
  }
  const act = <A extends unknown[], T>(op: (d: StoreData, actorId: string | null, ...a: A) => OpResult<T>) =>
    (...a: A): Outcome<T> => run((d, id) => op(d, id, ...a));

  /* ---------- read side: each role only receives what it may see ---------- */
  const view = useMemo(() => viewFor(data, sessionId), [data, sessionId]);
  const currentAccount: PublicAccount | null = view.accounts.find((a) => a.id === sessionId) ?? null;

  /* ---------- auth (demo only: not production authentication) ---------- */
  const login = (email: string, password: string, expectedRole?: PublicAccount['role']) => {
    const r = ops.authenticate(dataRef.current, email, password, expectedRole);
    if (!r.ok) return r;
    setSession(r.accountId); setActivePropertyId('all');
    return { ok: true as const, role: r.role };
  };
  const logout = () => setSession(null);

  const resetStore = () => { commit(buildSeedStore()); addToast('Demo data reset', 'Shared records were restored to the sample data.', 'info'); };

  return {
    storeReady, currentAccount, activePropertyId, setActivePropertyId, login, logout, resetStore,
    // read side (filtered for the signed-in account)
    accounts: view.accounts, properties: view.properties, enquiries: view.enquiries, complaints: view.complaints, reviews: view.reviews,
    rooms: view.rooms, residents: view.residents, allResidents: view.allResidents, stays: view.stays, payments: view.payments, documents: view.documents,
    conversations: view.conversations, messages: view.messages, notifications: view.notifications, technicians: view.technicians,
    checkoutRequests: view.checkoutRequests, roommateChangeRequests: view.roommateChangeRequests, listingReports: view.listingReports,
    moderationActions: view.moderationActions, accountActions: view.accountActions, listingNotices: view.listingNotices, stayProperties: view.stayProperties, searchHistory: view.searchHistory, managerRegistrations: view.managerRegistrations, contacts: view.contacts,
    messMenus: view.messMenus, messReviews: view.messReviews, bedOffers: view.bedOffers,
    // accounts and managers
    updateProfile: act(ops.updateProfile), addManager: act(ops.addManager), updateManager: act(ops.updateManager), assignManagerProperty: act(ops.assignManagerProperty), toggleSuspend: act(ops.toggleSuspend), removeAccount: act(ops.removeAccount),
    submitManagerRegistration: (input: ops.ManagerRegistrationInput) => run((d) => ops.submitManagerRegistration(d, input)),
    decideManagerRegistration: act(ops.decideManagerRegistration),
    registerOwner: (input: ops.AccountRegistrationInput) => run((d) => ops.registerOwner(d, input)),
    registerTenant: (input: ops.AccountRegistrationInput) => run((d) => ops.registerTenant(d, input)),
    // properties, rooms and beds
    addProperty: act(ops.addProperty), updateProperty: act(ops.updateProperty), removeProperty: act(ops.removeProperty), deleteProperty: act(ops.removeProperty),
    moderateListing: act(ops.moderateListing), submitListingReport: act(ops.submitListingReport), respondToReport: act(ops.respondToReport),
    addRoom: act(ops.addRoom), archiveRoom: act(ops.archiveRoom), addBed: act(ops.addBed), archiveBed: act(ops.archiveBed), setBedStatus: act(ops.setBedStatus),
    // residents, stays and rent
    allocateBed: act(ops.allocateBed), allocateResident: act(ops.allocateResident), registerResident: act(ops.registerResident), updateResident: act(ops.updateResident),
    removeResident: act(ops.checkOutResident), checkOutResident: act(ops.checkOutResident), moveResident: act(ops.moveResident),
    addPaymentDue: act(ops.addPaymentDue), recordPayment: act(ops.recordPayment),
    // enquiries, complaints, reviews
    addEnquiry: act(ops.addEnquiry), updateEnquiryStatus: act(ops.updateEnquiryStatus), cancelEnquiry: act(ops.cancelEnquiry),
    markEnquiryViewed: act(ops.markEnquiryViewed), sendEnquiryMessage: act(ops.sendEnquiryMessage), updateVisitPreference: act(ops.updateVisitPreference),
    addComplaint: act(ops.addComplaint),
    updateComplaint: (id: string, patch: Partial<Complaint>, note?: string, _by?: string) => { void _by; return run((d, a) => ops.updateComplaint(d, a, id, patch, note)); },
    addReview: act(ops.addReview),
    // technicians, search history
    addTechnician: act(ops.addTechnician), updateTechnician: act(ops.updateTechnician), removeTechnician: act(ops.removeTechnician),
    addSearchHistory: act(ops.addSearchHistory), clearSearchHistory: act(ops.clearSearchHistory), saveSearch: act(ops.saveSearch), removeSearchHistoryEntry: act(ops.removeSearchHistoryEntry),
    // documents (metadata), messaging, notifications
    addDocumentRecord: act(ops.addDocumentRecord), verifyDocument: act(ops.verifyDocument), archiveDocument: act(ops.archiveDocument),
    startConversation: act(ops.startConversation), sendMessage: act(ops.sendMessage), markConversationRead: act(ops.markConversationRead),
    markNotificationRead: act(ops.markNotificationRead), markAllNotificationsRead: act(ops.markAllNotificationsRead),
    // checkout and roommate change
    requestCheckout: act(ops.requestCheckout), decideCheckout: act(ops.decideCheckout), cancelCheckout: act(ops.cancelCheckout),
    requestRoommateChange: act(ops.requestRoommateChange), decideRoommateChange: act(ops.decideRoommateChange), cancelRoommateChange: act(ops.cancelRoommateChange),
    // mess and food, bed offers
    saveMess: act(ops.saveMess), startMess: act(ops.startMess), addMessReview: act(ops.addMessReview), saveMatchProfile: act(ops.saveMatchProfile),
    requestCall: act(ops.requestCall), requestBedAllocation: act(ops.requestBedAllocation), requestOfferChange: act(ops.requestOfferChange), reviseBedOffer: act(ops.reviseBedOffer),
    createBedOffer: act(ops.createBedOffer), acceptBedOffer: act(ops.acceptBedOffer), declineBedOffer: act(ops.declineBedOffer), cancelBedOffer: act(ops.cancelBedOffer),
    /** Staff only: find a tenant account by exact email or id, with the lifestyle they saved, so beds can be ranked for them. */
    lookupTenant: (query: string) => {
      const me = dataRef.current.accounts.find((a) => a.id === sessionRef.current);
      if (!me || (me.role !== 'owner' && me.role !== 'manager')) return null;
      const q = query.trim().toLowerCase();
      if (!q) return null;
      const t = dataRef.current.accounts.find((a) => a.role === 'tenant' && a.status === 'active' && (a.id === query.trim() || a.email.toLowerCase() === q));
      return t ? { id: t.id, name: t.name, email: t.email, phone: t.phone, matchProfile: t.matchProfile } : null;
    },
  };
}
export type ComplaintStatusT = ComplaintStatus;
