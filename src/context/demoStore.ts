'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import {
  Account, Complaint, ComplaintStatus, Review, Room, Resident, Property, RoommateProfile, BedStatus,
} from '@/types';
import {
  INITIAL_ACCOUNTS, INITIAL_COMPLAINTS, INITIAL_REVIEWS, buildAllRooms, buildRoomsFor,
} from '@/data/demoData';

const KEY = 'roomsync_v3_store';
type Toast = (title: string, message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;

export function useDemoStore(
  addToast: Toast,
  properties: Property[],
  setProperties: Dispatch<SetStateAction<Property[]>>
) {
  const [accounts, setAccounts] = useState<Account[]>(INITIAL_ACCOUNTS);
  const [complaints, setComplaints] = useState<Complaint[]>(INITIAL_COMPLAINTS);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [rooms, setRooms] = useState<Room[]>(() => buildAllRooms().rooms);
  const [residents, setResidents] = useState<Resident[]>(() => buildAllRooms().residents);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [activePropertyId, setActivePropertyId] = useState<string>('all');
  const [storeReady, setStoreReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.accounts) setAccounts(d.accounts);
        if (d.complaints) setComplaints(d.complaints);
        if (d.reviews) setReviews(d.reviews);
        if (d.rooms) setRooms(d.rooms);
        if (d.residents) setResidents(d.residents);
        if (d.sessionId !== undefined) setSessionId(d.sessionId);
        if (d.activePropertyId) setActivePropertyId(d.activePropertyId);
      }
    } catch (e) {
      console.warn('Store hydrate failed', e);
    }
    setStoreReady(true);
  }, []);

  useEffect(() => {
    if (!storeReady) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ accounts, complaints, reviews, rooms, residents, sessionId, activePropertyId }));
    } catch (e) {
      console.warn('Store persist failed (storage full?)', e);
    }
  }, [storeReady, accounts, complaints, reviews, rooms, residents, sessionId, activePropertyId]);

  // keep Property.availableBeds in sync with the bed grid so tenants see live availability
  useEffect(() => {
    if (!storeReady) return;
    setProperties((props) => {
      let changed = false;
      const next = props.map((p) => {
        const mine = rooms.filter((r) => r.propertyId === p.id);
        if (!mine.length) return p;
        const vacant = mine.reduce((a, r) => a + r.beds.filter((b) => b.status === 'vacant').length, 0);
        if (vacant === p.availableBeds) return p;
        changed = true;
        return { ...p, availableBeds: vacant };
      });
      return changed ? next : props;
    });
  }, [rooms, storeReady, setProperties]);

  const currentAccount = accounts.find((a) => a.id === sessionId) || null;

  /* ---------- auth ---------- */
  const login = (email: string, password: string) => {
    const a = accounts.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!a || a.password !== password) return { ok: false as const, error: 'Incorrect email or password.' };
    if (a.status === 'suspended') return { ok: false as const, error: 'This account has been suspended by the admin.' };
    setSessionId(a.id);
    setActivePropertyId('all');
    return { ok: true as const, role: a.role };
  };
  const logout = () => {
    setSessionId(null);
  };

  /* ---------- accounts / managers ---------- */
  const addManager = (ownerId: string, data: { name: string; email: string; phone: string; propertyId: string }) => {
    if (accounts.some((a) => a.email.toLowerCase() === data.email.toLowerCase())) {
      addToast('Email already used', 'Choose a different email for this manager.', 'error');
      return false;
    }
    const acc: Account = {
      id: 'mgr-' + Date.now(), email: data.email, password: '123', name: data.name, role: 'manager',
      phone: data.phone, ownerId, propertyIds: [data.propertyId], status: 'active',
    };
    setAccounts((p) => [...p, acc]);
    addToast('Manager added', `${data.name} can log in with ${data.email} / 123.`, 'success');
    return true;
  };
  const assignManagerProperty = (id: string, propertyId: string) => {
    setAccounts((p) => p.map((a) => (a.id === id ? { ...a, propertyIds: [propertyId] } : a)));
    addToast('Manager reassigned', 'Property access updated.', 'success');
  };
  const toggleSuspend = (id: string) => {
    setAccounts((p) => p.map((a) => (a.id === id ? { ...a, status: a.status === 'active' ? 'suspended' : 'active' } : a)));
    addToast('Account status changed', 'The account status was updated.', 'info');
  };

  const removeProperty = (id: string, silent = false) => {
    setProperties((p) => p.filter((x) => x.id !== id));
    setRooms((p) => p.filter((r) => r.propertyId !== id));
    setResidents((p) => p.filter((r) => r.propertyId !== id));
    setComplaints((p) => p.filter((c) => c.propertyId !== id));
    setReviews((p) => p.filter((r) => r.propertyId !== id));
    setAccounts((p) => p.map((a) => (a.role === 'manager' && a.propertyIds?.includes(id) ? { ...a, propertyIds: [] } : a)));
    setActivePropertyId('all');
    if (!silent) addToast('Property removed', 'Listing, rooms, residents and complaints for it were removed.', 'warning');
  };

  const removeAccount = (id: string) => {
    const acc = accounts.find((a) => a.id === id);
    if (!acc) return;
    if (acc.role === 'owner') {
      properties.filter((p) => p.ownerId === id).forEach((p) => removeProperty(p.id, true));
      setAccounts((p) => p.filter((a) => a.id !== id && a.ownerId !== id));
    } else {
      setAccounts((p) => p.filter((a) => a.id !== id));
    }
    addToast('Account removed', `${acc.name} and their access were removed.`, 'warning');
  };

  const seedProperty = (p: Property) => {
    const r = buildRoomsFor(p, 0);
    setRooms((prev) => [...prev, ...r.rooms]);
    setResidents((prev) => [...prev, ...r.residents]);
  };

  /* ---------- complaints & reviews ---------- */
  const addComplaint = (data: Omit<Complaint, 'id' | 'createdAt' | 'updates' | 'status'>) => {
    const num = 20 + complaints.length;
    const now = new Date().toISOString();
    setComplaints((p) => [{ ...data, id: `C-${num}`, status: 'open', createdAt: now, updates: [{ at: now, by: data.residentName, note: 'Complaint raised' }] }, ...p]);
    addToast('Complaint filed', 'Your manager has been notified.', 'success');
  };
  const updateComplaint = (id: string, patch: Partial<Complaint>, note?: string, by = 'System') => {
    setComplaints((p) =>
      p.map((c) =>
        c.id === id
          ? { ...c, ...patch, updates: note ? [...c.updates, { at: new Date().toISOString(), by, note }] : c.updates }
          : c
      )
    );
  };
  const addReview = (data: Omit<Review, 'id' | 'createdAt'>) => {
    setReviews((p) => [{ ...data, id: 'rev-' + Date.now(), createdAt: new Date().toISOString() }, ...p.filter((r) => !(r.tenantId === data.tenantId && r.propertyId === data.propertyId))]);
    addToast('Review published', 'Thanks! Your verified-resident review is now live.', 'success');
  };

  /* ---------- rooms & residents ---------- */
  const setBedStatus = (roomId: string, label: string, status: BedStatus) => {
    setRooms((p) => p.map((r) => (r.id !== roomId ? r : {
      ...r, beds: r.beds.map((b) => (b.label === label ? { ...b, status, residentId: status === 'vacant' ? undefined : b.residentId } : b)),
    })));
    if (status === 'vacant') setResidents((p) => p.filter((r) => !(r.roomId === roomId && r.bed === label)));
    addToast('Bed updated', `Bed ${label} marked ${status}.`, 'success');
  };
  const allocateBed = (roomId: string, label: string, cand: RoommateProfile) => {
    const room = rooms.find((r) => r.id === roomId);
    if (!room) return;
    const prop = properties.find((p) => p.id === room.propertyId);
    const rid = 'res-' + Date.now();
    const res: Resident = {
      id: rid, propertyId: room.propertyId, sourceId: cand.id, name: cand.name, phone: '+91 98XXX 00XXX',
      occupation: cand.occupation, institution: cand.collegeOrWorkplace, roomId, roomNo: room.roomNo, bed: label,
      rent: prop?.monthlyRent || 8000, paid: 0, proof: 'none',
      docs: { agreement: false, idProof: false, deposit: false, emergency: false },
      foodPreference: cand.foodPreference, sleepSchedule: cand.sleepSchedule, cleanliness: cand.cleanliness,
      noiseTolerance: cand.noiseTolerance, socialHabit: cand.socialHabit, smokingPreference: cand.smokingPreference,
    };
    setResidents((p) => [...p, res]);
    setRooms((p) => p.map((r) => (r.id === roomId ? { ...r, beds: r.beds.map((b) => (b.label === label ? { ...b, status: 'occupied', residentId: rid } : b)) } : r)));
    addToast('Bed allocated', `${cand.name} allocated to Room ${room.roomNo} / Bed ${label}.`, 'success');
  };
  const updateResident = (id: string, patch: Partial<Resident>) => {
    setResidents((p) => p.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };
  const removeResident = (id: string) => {
    const r = residents.find((x) => x.id === id);
    if (!r) return;
    setResidents((p) => p.filter((x) => x.id !== id));
    setRooms((p) => p.map((rm) => (rm.id === r.roomId ? { ...rm, beds: rm.beds.map((b) => (b.residentId === id ? { label: b.label, status: 'vacant' as const } : b)) } : rm)));
    addToast('Resident checked out', `${r.name}'s bed is now vacant.`, 'info');
  };

  const resetStore = () => {
    const fresh = buildAllRooms();
    setAccounts(INITIAL_ACCOUNTS);
    setComplaints(INITIAL_COMPLAINTS);
    setReviews(INITIAL_REVIEWS);
    setRooms(fresh.rooms);
    setResidents(fresh.residents);
    setActivePropertyId('all');
  };

  return {
    storeReady, accounts, complaints, reviews, rooms, residents, currentAccount, activePropertyId,
    setActivePropertyId, login, logout, addManager, assignManagerProperty, toggleSuspend, removeAccount,
    removeProperty, seedProperty, addComplaint, updateComplaint, addReview, setBedStatus, allocateBed,
    updateResident, removeResident, resetStore,
  };
}
export type ComplaintStatusT = ComplaintStatus;
