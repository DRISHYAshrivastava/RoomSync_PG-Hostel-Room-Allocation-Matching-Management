// Role and property permission checks. Used INSIDE the shared store operations so access is
// enforced no matter which page (or console call) triggers a change.
import type { StoreData, Resident, Property, UserRole } from '@/types';

export interface Actor {
  id: string;
  role: UserRole;
  name: string;
  ownerId?: string;
  propertyIds: string[];
}

export const ERR = {
  signIn: 'Please sign in to continue.',
  notAllowed: 'You do not have permission to do that.',
  ownerProperty: 'You can only manage properties you own.',
  managerProperty: 'You can only manage properties you are assigned to.',
  notFound: 'That record could not be found.',
} as const;

/** The signed-in actor, or null if the account is missing or not active. */
export function actorFor(data: StoreData, accountId: string | null | undefined): Actor | null {
  if (!accountId) return null;
  const a = data.accounts.find((x) => x.id === accountId);
  if (!a || a.status !== 'active') return null;
  return { id: a.id, role: a.role, name: a.name, ownerId: a.ownerId, propertyIds: a.propertyIds ?? [] };
}

export function findProperty(data: StoreData, propertyId: string): Property | undefined {
  return data.properties.find((p) => p.id === propertyId);
}

const isLive = (p: Property | undefined): p is Property => !!p && p.listingStatus !== 'removed' && !p.archivedAt;

/** Owner: the property exists, is not archived and ownerId matches the actor. */
export function ownsProperty(data: StoreData, actor: Actor | null, propertyId: string, allowArchived = false): boolean {
  if (!actor || actor.role !== 'owner') return false;
  const p = findProperty(data, propertyId);
  if (!p || p.ownerId !== actor.id) return false;
  return allowArchived || isLive(p);
}

/**
 * Manager: the property is explicitly in the manager's assignment list, belongs to the owner that
 * employs the manager, and is not archived. Never falls back to propertyIds[0].
 */
export function managesProperty(data: StoreData, actor: Actor | null, propertyId: string, allowArchived = false): boolean {
  if (!actor || actor.role !== 'manager') return false;
  const acc = data.accounts.find((a) => a.id === actor.id);
  if (!acc || acc.status !== 'active' || !(acc.propertyIds ?? []).includes(propertyId)) return false;
  const p = findProperty(data, propertyId);
  if (!p || (acc.ownerId && p.ownerId !== acc.ownerId)) return false;
  return allowArchived || isLive(p);
}

/** Owner or assigned manager of this property. */
export function operatesProperty(data: StoreData, actor: Actor | null, propertyId: string, allowArchived = false): boolean {
  return ownsProperty(data, actor, propertyId, allowArchived) || managesProperty(data, actor, propertyId, allowArchived);
}

export const isActiveResident = (r: Resident) => (r.status ?? 'active') !== 'checked-out';
export const ownsResidentRecord = (actor: Actor | null, r: Resident) => !!actor && actor.role === 'tenant' && !!r.tenantId && r.tenantId === actor.id;

/** Why can't this actor operate on a property? Gives owner/manager specific wording. */
export function propertyDenial(actor: Actor | null): string {
  if (!actor) return ERR.signIn;
  if (actor.role === 'owner') return ERR.ownerProperty;
  if (actor.role === 'manager') return ERR.managerProperty;
  return ERR.notAllowed;
}

/** Ids of the owner and the active managers assigned to a property. */
export function propertyStaffIds(data: StoreData, propertyId: string): string[] {
  const p = findProperty(data, propertyId);
  const ids = new Set<string>();
  if (p) ids.add(p.ownerId);
  for (const a of data.accounts) {
    if (a.role === 'manager' && a.status === 'active' && (a.propertyIds ?? []).includes(propertyId) && (!a.ownerId || a.ownerId === p?.ownerId)) ids.add(a.id);
  }
  return [...ids];
}
