import type { StoreData, MessMenu, MessReview, MessSettings, Property, MatchProfile, DayKey } from '@/types';
import { newId } from '../ids';
import { operatesProperty, propertyDenial, findProperty, propertyStaffIds } from '../permissions';
import { fail, nowIso, isLiveResident, type OpResult } from '../storeCore';
import { done, guard, isFail, notify, idsOf } from './helpers';
import { DAY_KEYS, MEAL_SLOTS, defaultMenuFor, emptyMenu } from '../mess';

const FOODS: Property['foodOptions'][] = ['vegetarian', 'non-vegetarian', 'both-allowed', 'self-cooking'];
const MAX_ITEM = 120;

export interface SaveMessInput {
  mealsIncluded: boolean;
  foodOptions: Property['foodOptions'];
  mess?: MessSettings;
  /** Weekly menu. Leave out to keep the current one. */
  menu?: MessMenu['days'];
}

/**
 * The hostel (its owner or a manager of that property) sets whether a mess exists, what kind of food it serves,
 * the meal times and the weekly menu. Residents are told when the menu changes.
 */
export function saveMess(data: StoreData, actorId: string | null, propertyId: string, input: SaveMessInput): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const property = findProperty(data, propertyId);
  if (!property) return fail('Choose a property.');
  if (!operatesProperty(data, actor, propertyId)) return fail(propertyDenial(actor));
  if (!FOODS.includes(input.foodOptions)) return fail('Choose the food type.');
  const mess = input.mess;
  if (input.mealsIncluded) {
    if (!mess?.meals?.length || mess.meals.some((m) => !MEAL_SLOTS.includes(m))) return fail('Choose at least one meal the mess serves.');
    if (mess.monthlyCharge !== undefined && (!Number.isFinite(mess.monthlyCharge) || mess.monthlyCharge < 0 || mess.monthlyCharge > 50000)) return fail('Enter a valid monthly mess charge.');
  }
  let menu: MessMenu | undefined;
  if (input.menu) {
    const days = {} as MessMenu['days'];
    for (const d of DAY_KEYS) {
      days[d] = {};
      for (const m of MEAL_SLOTS) {
        const v = (input.menu[d]?.[m] ?? '').trim().replace(/\s+/g, ' ');
        if (v.length > MAX_ITEM) return fail(`Keep each menu item under ${MAX_ITEM} characters.`);
        if (v) days[d][m] = v;
      }
    }
    if (input.mealsIncluded && !DAY_KEYS.some((d: DayKey) => Object.keys(days[d]).length)) return fail('Add at least one item to the weekly menu.');
    menu = { propertyId, days, updatedAt: nowIso(), updatedBy: actor.id, updatedByName: actor.name };
  }
  const cleanMess: MessSettings | undefined = input.mealsIncluded && mess
    ? { meals: [...new Set(mess.meals)], monthlyCharge: mess.monthlyCharge, timings: mess.timings?.trim().slice(0, 120) || undefined, note: mess.note?.trim().slice(0, 300) || undefined }
    : undefined;
  const properties = data.properties.map((p) => (p.id === propertyId ? { ...p, mealsIncluded: input.mealsIncluded, foodOptions: input.foodOptions, mess: cleanMess } : p));
  const old = data.messMenus.find((m) => m.propertyId === propertyId);
  const messMenus = menu ? [...data.messMenus.filter((m) => m.propertyId !== propertyId), menu] : data.messMenus;
  let next: StoreData = { ...data, properties, messMenus };
  const menuChanged = !!menu && JSON.stringify(menu.days) !== JSON.stringify(old?.days);
  if (menuChanged || (old === undefined && input.mealsIncluded && menu)) {
    const residents = data.residents.filter((r) => isLiveResident(r) && r.propertyId === propertyId).map((r) => r.tenantId);
    next = notify(next, residents, { type: 'mess', title: 'Mess menu updated', body: `${property.name} updated this week's mess menu.`, refType: 'mess', refId: propertyId, href: { tenant: '/tenant/resident/mess' } }, actor.id);
  }
  return done(next, undefined, { title: 'Mess saved', message: input.mealsIncluded ? 'Tenants can now see the menu while they search and explore your property.' : 'Your property now shows as having no mess.', type: 'success' });
}

/** Turns a mess on with a starter menu, so a property that just started a mess is never blank. */
export function startMess(data: StoreData, actorId: string | null, propertyId: string, foodOptions: Property['foodOptions']): OpResult<void> {
  const base = defaultMenuFor(propertyId, foodOptions);
  return saveMess(data, actorId, propertyId, { mealsIncluded: true, foodOptions, mess: { meals: ['breakfast', 'lunch', 'dinner'] }, menu: base.days });
}
export { emptyMenu };

const clampStar = (n: number) => Number.isInteger(n) && n >= 1 && n <= 5;
const shortName = (full: string) => { const p = full.trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0]; };

export interface MessReviewInput { taste: number; hygiene: number; quantity: number; comment: string }

/** A current resident rates the mess of the property they live in. One review each; a second submit updates it. */
export function addMessReview(data: StoreData, actorId: string | null, propertyId: string, input: MessReviewInput): OpResult<string> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const property = findProperty(data, propertyId);
  if (!property) return fail('Choose a property.');
  const resident = data.residents.find((r) => isLiveResident(r) && r.tenantId === actor.id && r.propertyId === propertyId);
  if (!resident) return fail('Only people who currently stay here can review the mess.');
  if (!property.mealsIncluded) return fail('This property has no mess to review.');
  if (![input.taste, input.hygiene, input.quantity].every(clampStar)) return fail('Rate taste, hygiene and quantity from 1 to 5 stars.');
  const comment = input.comment.trim().slice(0, 400);
  const at = nowIso();
  const existing = data.messReviews.find((r) => r.propertyId === propertyId && r.tenantId === actor.id);
  const acct = data.accounts.find((a) => a.id === actor.id)!;
  const review: MessReview = existing
    ? { ...existing, taste: input.taste, hygiene: input.hygiene, quantity: input.quantity, comment, updatedAt: at }
    : { id: newId('mrev', idsOf(data.messReviews)), propertyId, tenantId: actor.id, residentId: resident.id, authorName: shortName(acct.name), taste: input.taste, hygiene: input.hygiene, quantity: input.quantity, comment, createdAt: at };
  let next: StoreData = { ...data, messReviews: existing ? data.messReviews.map((r) => (r.id === existing.id ? review : r)) : [review, ...data.messReviews] };
  if (!existing) next = notify(next, propertyStaffIds(data, propertyId), { type: 'mess', title: 'New mess review', body: `${review.authorName} rated the mess at ${property.name}.`, refType: 'mess', refId: propertyId, href: { owner: '/owner/mess', manager: '/manager/mess' } }, actor.id);
  return done(next, review.id, { title: existing ? 'Review updated' : 'Review posted', message: 'Thanks. Future residents will see your rating.', type: 'success' });
}

/** Saves the lifestyle from the match quiz on the tenant's account so staff can rank beds for them. */
export function saveMatchProfile(data: StoreData, actorId: string | null, profile: MatchProfile): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  if (!(profile.budgetMonthly >= 0)) return fail('Enter a valid budget.');
  return done({ ...data, accounts: data.accounts.map((a) => (a.id === actor.id ? { ...a, matchProfile: profile } : a)) }, undefined);
}
