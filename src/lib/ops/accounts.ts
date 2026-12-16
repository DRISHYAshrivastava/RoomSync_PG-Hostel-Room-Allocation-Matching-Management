import type { StoreData, Account, ManagerRegistrationRequest, AssignmentEvent } from '@/types';
import { DEMO_PASSWORD } from '@/data/demoData';
import { newId } from '../ids';
import { ownsProperty, propertyDenial, ERR } from '../permissions';
import { fail, nowIso, type OpResult } from '../storeCore';
import { done, guard, isFail, notify, idsOf, emailOk } from './helpers';

/** Demo sign-in. Blocks suspended, archived and not-yet-approved accounts. Not production authentication. */
export function authenticate(data: StoreData, email: string, password: string):
  { ok: true; accountId: string; role: Account['role'] } | { ok: false; error: string } {
  const mail = email.trim().toLowerCase();
  const a = data.accounts.find((x) => x.email.toLowerCase() === mail);
  if (!a) {
    // A manager who asked to join has no account until the owner approves, so there is nothing to sign in to.
    const req = password === DEMO_PASSWORD ? data.managerRegistrations.find((r) => r.email.toLowerCase() === mail && r.status !== 'approved') : undefined;
    if (req?.status === 'pending') return fail('Your manager request is waiting for the owner\'s approval. You cannot sign in, and no property is visible, until it is approved.');
    if (req?.status === 'rejected') return fail('Your manager request was not approved. Please contact the owner.');
    return fail('Incorrect email or password.');
  }
  if (a.password !== password) return fail('Incorrect email or password.');
  if (a.status === 'suspended') return fail(a.suspendedByRole === 'owner' ? 'Your owner has deactivated this account. Please contact them.' : 'This account has been suspended by the platform admin.');
  if (a.status === 'archived') return fail('This account has been removed. Please contact the platform admin.');
  if (a.status === 'pending') return fail('This account is waiting for approval.');
  return { ok: true, accountId: a.id, role: a.role };
}

export interface AddManagerInput { name: string; email: string; phone: string; propertyId?: string; propertyIds?: string[] }

export function addManager(data: StoreData, actorId: string | null, ownerId: string, input: AddManagerInput): OpResult<string> {
  const actor = guard(data, actorId, ['owner']); if (isFail(actor)) return actor;
  if (ownerId !== actor.id) return fail('You can only add managers to your own account.');
  const name = input.name.trim(), email = input.email.trim().toLowerCase();
  if (name.length < 2) return fail('Enter the manager\'s name.');
  if (!emailOk(email)) return fail('Enter a valid email address.');
  if (data.accounts.some((a) => a.email.toLowerCase() === email)) return fail('An account with this email already exists.');
  if (data.managerRegistrations.some((r) => r.status === 'pending' && r.email.toLowerCase() === email)) return fail('This email already has a pending manager request. Review it instead.');
  const propertyIds = [...new Set(input.propertyIds ?? (input.propertyId ? [input.propertyId] : []))];
  if (!propertyIds.length) return fail('Choose at least one of your properties.');
  for (const pid of propertyIds) if (!ownsProperty(data, actor, pid)) return fail(ERR.ownerProperty);
  const id = newId('mgr', idsOf(data.accounts));
  const at = nowIso();
  const history: AssignmentEvent[] = propertyIds.map((propertyId) => ({ propertyId, action: 'assigned', at, by: actor.id }));
  const account: Account = { id, email, password: DEMO_PASSWORD, name, role: 'manager', phone: input.phone.trim(), ownerId: actor.id, propertyIds, status: 'active', createdAt: at, assignmentHistory: history };
  return done({ ...data, accounts: [...data.accounts, account] }, id, { title: 'Manager added', message: `${name} can now log in with ${email}.`, type: 'success' });
}

export interface ManagerPatch { name?: string; phone?: string; email?: string }

/** Owner edits one of their own managers. Property access is changed separately and never touched here. */
export function updateManager(data: StoreData, actorId: string | null, managerId: string, patch: ManagerPatch): OpResult<void> {
  const actor = guard(data, actorId, ['owner']); if (isFail(actor)) return actor;
  const m = data.accounts.find((a) => a.id === managerId);
  if (!m || m.role !== 'manager' || m.ownerId !== actor.id) return fail('You can only change your own managers.');
  if (m.status === 'archived') return fail('This manager account has been removed.');
  const bad = Object.keys(patch).find((k) => !['name', 'phone', 'email'].includes(k));
  if (bad) return fail(`"${bad}" cannot be changed here.`);
  const next: Partial<Account> = {};
  if (patch.name !== undefined) { const n = patch.name.trim(); if (n.length < 2) return fail('Enter the manager\'s name.'); next.name = n; }
  if (patch.phone !== undefined) { const ph = patch.phone.trim(); if (ph.replace(/\D/g, '').length < 8) return fail('Enter a valid phone number.'); next.phone = ph; }
  if (patch.email !== undefined) {
    const e = patch.email.trim().toLowerCase();
    if (!emailOk(e)) return fail('Enter a valid email address.');
    if (data.accounts.some((a) => a.id !== m.id && a.email.toLowerCase() === e)) return fail('An account with this email already exists.');
    next.email = e;
  }
  if (!Object.keys(next).length) return fail('Nothing to change.');
  return done({ ...data, accounts: data.accounts.map((a) => (a.id === m.id ? { ...a, ...next } : a)) }, undefined, { title: 'Manager updated', message: `${next.name ?? m.name}'s details were saved.`, type: 'success' });
}

/** Toggles one property on a manager. Other assignments are never touched. */
export function assignManagerProperty(data: StoreData, actorId: string | null, managerId: string, propertyId: string): OpResult<boolean> {
  const actor = guard(data, actorId, ['owner']); if (isFail(actor)) return actor;
  const mgr = data.accounts.find((a) => a.id === managerId);
  if (!mgr || mgr.role !== 'manager' || mgr.ownerId !== actor.id) return fail('You can only change your own managers.');
  if (mgr.status === 'archived') return fail('This manager account has been removed.');
  const current = mgr.propertyIds ?? [];
  const has = current.includes(propertyId);
  if (!has && !ownsProperty(data, actor, propertyId)) return fail(ERR.ownerProperty);
  if (has && !ownsProperty(data, actor, propertyId, true)) return fail(ERR.ownerProperty);
  const next = has ? current.filter((x) => x !== propertyId) : [...current, propertyId];
  const event: AssignmentEvent = { propertyId, action: has ? 'removed' : 'assigned', at: nowIso(), by: actor.id };
  const accounts = data.accounts.map((a) => a.id === managerId ? { ...a, propertyIds: next, assignmentHistory: [...(a.assignmentHistory ?? []), event] } : a);
  return done({ ...data, accounts }, !has, { title: has ? 'Access removed' : 'Property assigned', message: has ? 'Manager access removed. Past records are kept.' : 'Manager can now operate this property.', type: 'info' });
}

export function toggleSuspend(data: StoreData, actorId: string | null, accountId: string): OpResult<Account['status']> {
  const actor = guard(data, actorId, ['admin', 'owner']); if (isFail(actor)) return actor;
  const t = data.accounts.find((a) => a.id === accountId);
  if (!t) return fail(ERR.notFound);
  if (t.id === actor.id) return fail('You cannot suspend your own account.');
  if (t.role === 'admin') return fail('Admin accounts cannot be suspended here.');
  if (t.status !== 'active' && t.status !== 'suspended') return fail('Only active or suspended accounts can be changed.');
  if (actor.role === 'owner' && !(t.role === 'manager' && t.ownerId === actor.id)) return fail('You can only suspend your own managers.');
  if (t.status === 'suspended' && actor.role === 'owner' && t.suspendedByRole === 'admin') return fail('The platform admin suspended this account. Only an admin can reactivate it.');
  const status: Account['status'] = t.status === 'active' ? 'suspended' : 'active';
  const accounts = data.accounts.map((a) => (a.id === accountId ? { ...a, status, suspendedByRole: status === 'suspended' ? (actor.role as 'admin' | 'owner') : undefined } : a));
  const byOwner = actor.role === 'owner';
  return done({ ...data, accounts }, status, {
    title: status === 'suspended' ? (byOwner ? 'Manager deactivated' : 'Account suspended') : (byOwner ? 'Manager reactivated' : 'Account reactivated'),
    message: status === 'suspended' ? `${t.name} can no longer sign in. Their past records are kept.` : `${t.name} can sign in again.`, type: 'info',
  });
}

/** "Removing" an account archives it: it can no longer sign in, but its records and history stay. */
export function removeAccount(data: StoreData, actorId: string | null, accountId: string): OpResult<string[]> {
  const actor = guard(data, actorId, ['admin', 'owner']); if (isFail(actor)) return actor;
  const t = data.accounts.find((a) => a.id === accountId);
  if (!t) return fail(ERR.notFound);
  if (t.id === actor.id) return fail('You cannot remove your own account.');
  if (t.role === 'admin') return fail('Admin accounts cannot be removed here.');
  if (t.status === 'archived') return fail('This account has already been removed.');
  if (actor.role === 'owner' && !(t.role === 'manager' && t.ownerId === actor.id)) return fail('You can only remove your own managers.');
  const at = nowIso();
  const archiveIds = new Set<string>([t.id]);
  if (t.role === 'owner') for (const a of data.accounts) if (a.role === 'manager' && a.ownerId === t.id) archiveIds.add(a.id);
  const accounts = data.accounts.map((a) => (archiveIds.has(a.id) ? { ...a, status: 'archived' as const, archivedAt: at, archivedBy: actor.id } : a));
  // Listings of an archived owner are hidden, not deleted. Residents, payments, documents and complaints are untouched.
  const properties = t.role === 'owner'
    ? data.properties.map((p) => (p.ownerId === t.id && p.listingStatus !== 'removed' ? { ...p, listingStatus: 'suspended' as const, statusReason: 'Owner account archived' } : p))
    : data.properties;
  return done({ ...data, accounts, properties }, [...archiveIds], { title: 'Account removed', message: `${t.name} was archived. Their records are kept for history.`, type: 'info' });
}

export interface ManagerRegistrationInput { name: string; email: string; phone: string; ownerId: string; requestedPropertyIds: string[] }

/** Public: submits a pending request. No account and no property access is created until the owner approves. */
export function submitManagerRegistration(data: StoreData, input: ManagerRegistrationInput): OpResult<string> {
  const name = input.name.trim(), email = input.email.trim().toLowerCase(), phone = input.phone.trim();
  if (name.length < 2) return fail('Enter your name.');
  if (!emailOk(email)) return fail('Enter a valid email address.');
  if (phone.length < 8) return fail('Enter a valid phone number.');
  const owner = data.accounts.find((a) => a.id === input.ownerId && a.role === 'owner' && a.status === 'active');
  if (!owner) return fail('Choose a valid owner.');
  const ids = [...new Set(input.requestedPropertyIds)];
  for (const pid of ids) if (!data.properties.some((p) => p.id === pid && p.ownerId === owner.id && p.listingStatus !== 'removed')) return fail('You can only request properties of the chosen owner.');
  if (data.accounts.some((a) => a.email.toLowerCase() === email)) return fail('An account with this email already exists.');
  if (data.managerRegistrations.some((r) => r.status === 'pending' && r.email.toLowerCase() === email)) return fail('A request with this email is already pending.');
  const id = newId('mreg', idsOf(data.managerRegistrations));
  const req: ManagerRegistrationRequest = { id, name, email, phone, ownerId: owner.id, requestedPropertyIds: ids, status: 'pending', createdAt: nowIso() };
  let next: StoreData = { ...data, managerRegistrations: [req, ...data.managerRegistrations] };
  next = notify(next, [owner.id], { type: 'registration', title: 'Manager request', body: `${name} asked to join as a manager.`, refType: 'manager-registration', refId: id, href: '/owner/managers' });
  return done(next, id, { title: 'Request sent', message: 'The owner will review your request. You get no access until it is approved.', type: 'success' });
}

export function decideManagerRegistration(data: StoreData, actorId: string | null, requestId: string, decision: 'approved' | 'rejected', opts: { propertyIds?: string[]; note?: string } = {}): OpResult<string | undefined> {
  const actor = guard(data, actorId, ['owner']); if (isFail(actor)) return actor;
  const req = data.managerRegistrations.find((r) => r.id === requestId);
  if (!req || req.ownerId !== actor.id) return fail('You can only review requests sent to you.');
  if (req.status !== 'pending') return fail('This request has already been decided.');
  const at = nowIso();
  if (decision === 'rejected') {
    const managerRegistrations = data.managerRegistrations.map((r) => r.id === requestId ? { ...r, status: 'rejected' as const, decidedBy: actor.id, decidedAt: at, decisionNote: opts.note } : r);
    return done({ ...data, managerRegistrations }, undefined, { title: 'Request rejected', message: `${req.name}'s request was rejected.`, type: 'info' });
  }
  const propertyIds = [...new Set(opts.propertyIds ?? req.requestedPropertyIds)];
  for (const pid of propertyIds) if (!ownsProperty(data, actor, pid)) return fail(ERR.ownerProperty);
  if (data.accounts.some((a) => a.email.toLowerCase() === req.email.toLowerCase())) return fail('An account with this email already exists.');
  const id = newId('mgr', idsOf(data.accounts));
  const account: Account = {
    id, email: req.email, password: DEMO_PASSWORD, name: req.name, role: 'manager', phone: req.phone, ownerId: actor.id, propertyIds, status: 'active', createdAt: at,
    assignmentHistory: propertyIds.map((propertyId) => ({ propertyId, action: 'assigned' as const, at, by: actor.id })),
  };
  const managerRegistrations = data.managerRegistrations.map((r) => r.id === requestId ? { ...r, status: 'approved' as const, decidedBy: actor.id, decidedAt: at, decisionNote: opts.note, accountId: id } : r);
  return done({ ...data, accounts: [...data.accounts, account], managerRegistrations }, id, { title: 'Manager approved', message: `${req.name} now has access to ${propertyIds.length} propert${propertyIds.length === 1 ? 'y' : 'ies'}.`, type: 'success' });
}

export { propertyDenial };

export const AVATAR_KEY = /^avatar:([^:]+):\d+$/;
export interface ProfilePatch { name?: string; phone?: string; /** null removes the photo */ avatarRef?: string | null }

/** Every role edits ONLY their own profile: display name, phone and profile photo. Email and role are never changed here. */
export function updateProfile(data: StoreData, actorId: string | null, patch: ProfilePatch): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager', 'tenant']); if (isFail(actor)) return actor;
  const me = data.accounts.find((a) => a.id === actor.id);
  if (!me || me.status === 'archived') return fail('Account not found.');
  const bad = Object.keys(patch).find((k) => !['name', 'phone', 'avatarRef'].includes(k));
  if (bad) return fail(`"${bad}" cannot be changed here.`);
  const next: Partial<Account> = {};
  if (patch.name !== undefined) { const n = patch.name.trim().replace(/\s+/g, ' '); if (n.length < 2 || n.length > 60) return fail('Name must be 2 to 60 characters.'); next.name = n; }
  if (patch.phone !== undefined) { const ph = patch.phone.trim(); if (ph.replace(/\D/g, '').length < 8 || ph.replace(/\D/g, '').length > 15) return fail('Enter a valid phone number.'); next.phone = ph; }
  if (patch.avatarRef !== undefined) {
    if (patch.avatarRef !== null) {
      const m = AVATAR_KEY.exec(patch.avatarRef);
      if (!m || m[1] !== actor.id) return fail('That photo does not belong to your account.');
    }
  }
  const changed = Object.keys(next).length > 0 || patch.avatarRef !== undefined;
  if (!changed) return fail('Nothing to change.');
  const accounts = data.accounts.map((a) => {
    if (a.id !== me.id) return a;
    const upd: Account = { ...a, ...next };
    if (patch.avatarRef === null) delete upd.avatarRef; else if (patch.avatarRef !== undefined) upd.avatarRef = patch.avatarRef;
    return upd;
  });
  const what = patch.avatarRef === null ? 'Profile photo removed.' : patch.avatarRef ? 'Profile photo updated.' : 'Profile saved.';
  return done({ ...data, accounts }, undefined, { title: 'Profile', message: what, type: 'success' });
}
