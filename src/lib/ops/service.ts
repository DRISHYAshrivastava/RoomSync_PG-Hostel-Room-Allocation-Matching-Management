import type { StoreData, Enquiry, EnquiryStatus, Complaint, ComplaintStatus, Review, Technician, SearchHistoryEntry } from '@/types';
import { newId, newComplaintId } from '../ids';
import { operatesProperty, ownsProperty, propertyDenial, findProperty, propertyStaffIds, ERR, type Actor } from '../permissions';
import { fail, nowIso, isLiveResident, type OpResult } from '../storeCore';
import { STAFF_NEXT } from '../complaints';
import { done, guard, isFail, notify, idsOf } from './helpers';

/* ------------------------- enquiries ------------------------- */

export type NewEnquiry = Omit<Enquiry, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'archived' | 'archivedAt'>;
const OPEN_ENQUIRY: EnquiryStatus[] = ['pending', 'accepted', 'visit-scheduled'];

export function addEnquiry(data: StoreData, actorId: string | null, input: NewEnquiry): OpResult<string> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  if (input.tenantId !== actor.id) return fail('You can only send enquiries from your own account.');
  const p = findProperty(data, input.propertyId);
  if (!p || (p.listingStatus ?? 'active') !== 'active') return fail('This listing is not available for enquiries.');
  if (data.enquiries.some((e) => !e.archived && e.tenantId === actor.id && e.propertyId === p.id && OPEN_ENQUIRY.includes(e.status))) return fail('You already have an open enquiry for this property.');
  const id = newId('enq', idsOf(data.enquiries));
  const now = nowIso();
  const enquiry: Enquiry = { ...input, ownerId: p.ownerId, ownerName: p.ownerName, propertyName: p.name, id, status: 'pending', createdAt: now, updatedAt: now };
  const next = notify({ ...data, enquiries: [enquiry, ...data.enquiries] }, propertyStaffIds(data, p.id), { type: 'enquiry', title: 'New enquiry', body: `${enquiry.tenantName} asked about ${p.name}.`, refType: 'enquiry', refId: id, href: '/owner/requests' }, actor.id);
  return done(next, id, { title: 'Enquiry sent', message: `Your enquiry for ${p.name} has been delivered to ${p.ownerName}.`, type: 'success' });
}

const ENQUIRY_LABEL = (s: EnquiryStatus, visit?: string): string => ({
  pending: 'Marked as pending', accepted: 'Accepted. The tenant will see the update.', rejected: 'Declined.',
  'visit-scheduled': `Visit scheduled for ${visit || 'the upcoming slot'}`, completed: 'Marked as completed and bed allocated.',
}[s]);

export function updateEnquiryStatus(data: StoreData, actorId: string | null, enquiryId: string, status: EnquiryStatus, visitDate?: string): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const e = data.enquiries.find((x) => x.id === enquiryId);
  if (!e || e.archived) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, e.propertyId, true)) return fail(propertyDenial(actor));
  if (e.status === 'rejected' || e.status === 'completed') return fail('This enquiry is closed and can no longer change.');
  if (status === 'visit-scheduled' && !(visitDate ?? e.visitDate)) return fail('Choose a visit date and time.');
  const enquiries = data.enquiries.map((x) => (x.id === enquiryId ? { ...x, status, visitDate: visitDate || x.visitDate, updatedAt: nowIso() } : x));
  const next = notify({ ...data, enquiries }, [e.tenantId], { type: status === 'visit-scheduled' ? 'visit' : 'enquiry', title: 'Enquiry update', body: `${e.propertyName}: ${ENQUIRY_LABEL(status, visitDate)}`, refType: 'enquiry', refId: e.id, href: '/tenant/requests' }, actor.id);
  return done(next, undefined, { title: 'Enquiry updated', message: ENQUIRY_LABEL(status, visitDate), type: 'success' });
}

/** Tenant withdraws their own enquiry. It is archived, not deleted. */
export function cancelEnquiry(data: StoreData, actorId: string | null, enquiryId: string): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const e = data.enquiries.find((x) => x.id === enquiryId);
  if (!e || e.archived) return fail(ERR.notFound);
  if (e.tenantId !== actor.id) return fail('You can only withdraw your own enquiries.');
  const at = nowIso();
  const enquiries = data.enquiries.map((x) => (x.id === enquiryId ? { ...x, archived: true, archivedAt: at, updatedAt: at } : x));
  const next = notify({ ...data, enquiries }, propertyStaffIds(data, e.propertyId), { type: 'enquiry', title: 'Enquiry withdrawn', body: `${e.tenantName} withdrew the enquiry for ${e.propertyName}.`, refType: 'enquiry', refId: e.id }, actor.id);
  return done(next, undefined, { title: 'Enquiry withdrawn', message: 'Your enquiry was withdrawn. It stays in your history.', type: 'info' });
}

/* ------------------------- complaints ------------------------- */

export type NewComplaint = Omit<Complaint, 'id' | 'createdAt' | 'updates' | 'status' | 'archived'>;

export function addComplaint(data: StoreData, actorId: string | null, input: NewComplaint): OpResult<string> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const resident = data.residents.find((r) => isLiveResident(r) && r.tenantId === actor.id && r.propertyId === input.propertyId);
  if (!resident) return fail('Only current residents of this property can raise a complaint.');
  const p = findProperty(data, input.propertyId)!;
  if (!input.title.trim() || !input.description.trim()) return fail('Add a title and a description.');
  if (!['low', 'medium', 'high'].includes(input.priority)) return fail('Choose a priority.');
  const id = newComplaintId(idsOf(data.complaints));
  const at = nowIso();
  const c: Complaint = {
    ...input, id, tenantId: actor.id, residentId: resident.id, residentName: resident.name, propertyName: p.name, status: 'open', createdAt: at, roomNo: resident.roomNo, bed: resident.bed,
    updates: [{ at, by: resident.name, role: 'tenant', status: 'open', note: 'Complaint submitted' }],
  };
  const next = notify({ ...data, complaints: [c, ...data.complaints] }, propertyStaffIds(data, p.id), { type: 'complaint', title: 'New complaint', body: `${c.title} (${c.priority} priority) at ${p.name}.`, refType: 'complaint', refId: id, href: '/manager/complaints' }, actor.id);
  return done(next, id, { title: 'Complaint raised', message: 'Your manager has been notified.', type: 'success' });
}

const STAFF_COMPLAINT_FIELDS = new Set(['status', 'assignedTo', 'technicianId', 'visitAt', 'priority']);

const STEP_TEXT: Partial<Record<ComplaintStatus, string>> = {
  seen: 'Seen by management', 'in-progress': 'Work started', resolved: 'Resolution submitted, waiting for the resident to confirm',
  confirmed: 'Resident confirmed the fix', closed: 'Complaint closed', reopened: 'Resident reopened the complaint', escalated: 'Escalated',
};
const dtLabel = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function updateComplaint(data: StoreData, actorId: string | null, complaintId: string, patch: Partial<Complaint>, note?: string): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager', 'tenant']); if (isFail(actor)) return actor;
  const c = data.complaints.find((x) => x.id === complaintId);
  if (!c) return fail(ERR.notFound);
  const keys = Object.keys(patch);
  const text = (note ?? '').trim();
  let next: Complaint = { ...c };
  let status: ComplaintStatus | undefined;
  let auto = '';

  if (actor.role === 'tenant') {
    if (c.tenantId !== actor.id) return fail('You can only update your own complaints.');
    if (keys.some((k) => k !== 'status')) return fail('Residents can only confirm or reopen a complaint.');
    if (patch.status === 'confirmed') {
      if (c.status !== 'resolved') return fail('You can confirm a fix once the manager submits the resolution.');
    } else if (patch.status === 'open' || patch.status === 'reopened') {
      if (!['resolved', 'confirmed', 'closed'].includes(c.status)) return fail('Only a resolved complaint can be reopened.');
      patch = { status: 'reopened' };
    } else return fail('Residents can only confirm or reopen a complaint.');
    status = patch.status;
    if (status === 'reopened') { if (!text) return fail('Tell us what is still wrong so it can be reopened.'); next = { ...next, resolutionNote: undefined }; }
  } else {
    if (!operatesProperty(data, actor, c.propertyId, true)) return fail(propertyDenial(actor));
    const bad = keys.find((k) => !STAFF_COMPLAINT_FIELDS.has(k));
    if (bad) return fail(`"${bad}" cannot be changed.`);
    if (c.status === 'closed') return fail('This complaint is closed. Only the resident can reopen it.');
    if (patch.priority !== undefined) {
      if (!['low', 'medium', 'high'].includes(patch.priority)) return fail('Choose a priority.');
      if (patch.priority !== c.priority) { next.priority = patch.priority; auto += `Priority set to ${patch.priority}. `; }
    }
    if (patch.technicianId !== undefined) {
      const t = data.technicians.find((x) => x.id === patch.technicianId);
      if (!t || !t.active || !t.propertyIds.includes(c.propertyId)) return fail('Choose a technician who serves this property.');
      if (t.availability === 'off-duty') return fail(`${t.name} is off duty. Pick another technician.`);
      next = { ...next, technicianId: t.id, technician: { id: t.id, name: t.name, skill: t.skill, phone: t.phone }, assignedTo: `${t.name} (${t.skill})` };
      auto += `Technician assigned: ${t.name} (${t.skill}). `;
      status = 'assigned';
    }
    if (patch.visitAt !== undefined) {
      if (!next.technicianId) return fail('Assign a technician before scheduling a visit.');
      const when = new Date(patch.visitAt);
      if (Number.isNaN(when.getTime())) return fail('Choose a valid visit date and time.');
      if (when.getTime() < new Date(c.createdAt).getTime()) return fail('The visit cannot be before the complaint was raised.');
      next.visitAt = when.toISOString();
      auto += `Visit scheduled for ${dtLabel(next.visitAt)}. `;
      status = 'visit-scheduled';
    }
    if (patch.status !== undefined) {
      if (!(patch.status in STAFF_NEXT)) return fail('Unknown status.');
      status = patch.status;
    }
    if (status && status !== c.status || (status && (patch.technicianId !== undefined || patch.visitAt !== undefined))) {
      const from = c.status;
      if (!STAFF_NEXT[from].includes(status!)) return fail(`A complaint that is "${from.replace('-', ' ')}" cannot move to "${status!.replace('-', ' ')}".`);
      if (status === 'resolved' && !text) return fail('Describe what was done before submitting the resolution.');
      if (status === 'resolved') next.resolutionNote = text;
    }
    if (!status && !auto && !text) return fail('Nothing to change.');
  }

  if (status) next.status = status;
  const step = auto.trim() || (status ? (STEP_TEXT[status] ?? status) : '');
  const line = [step, text].filter(Boolean).join(': ');
  const entry = { at: nowIso(), by: actor.name, role: actor.role, ...(status ? { status } : {}), note: line || text };
  next.updates = [...c.updates, entry];
  const complaints = data.complaints.map((x) => (x.id === complaintId ? next : x));
  const toStaff = actor.role === 'tenant';
  const tech = next.technician ? ` (${next.technician.name})` : '';
  const withNote = notify({ ...data, complaints }, toStaff ? propertyStaffIds(data, c.propertyId) : [c.tenantId],
    { type: 'complaint', title: status === 'visit-scheduled' ? 'Visit scheduled' : 'Complaint update', body: `${c.title}${tech}: ${entry.note || 'updated'}`, refType: 'complaint', refId: c.id, href: toStaff ? '/manager/complaints' : '/tenant/resident/complaints' }, actor.id);
  // Owners are also told when a manager acts, so the owner timeline view stays current.
  const owner = findProperty(data, c.propertyId)?.ownerId;
  const out = !toStaff && actor.role === 'manager' && owner
    ? notify(withNote, [owner], { type: 'complaint', title: 'Complaint update', body: `${c.title}: ${entry.note || 'updated'}`, refType: 'complaint', refId: c.id, href: '/owner/complaints' }, actor.id)
    : withNote;
  return done(out, undefined, { title: 'Complaint updated', message: 'The update is visible to the resident, manager and owner.', type: 'success' });
}

/* ------------------------- reviews ------------------------- */

export type NewReview = Omit<Review, 'id' | 'createdAt' | 'archived' | 'archivedAt'>;

export function addReview(data: StoreData, actorId: string | null, input: NewReview): OpResult<string> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const lived = data.residents.some((r) => r.tenantId === actor.id && r.propertyId === input.propertyId);
  if (!lived) return fail('Only people who have stayed at this property can review it.');
  for (const v of [input.rating, input.cleanliness, input.food, input.safety]) if (!Number.isInteger(v) || v < 1 || v > 5) return fail('Ratings must be whole numbers from 1 to 5.');
  if (input.text.trim().length < 5) return fail('Write a short review.');
  const id = newId('rev', idsOf(data.reviews));
  const at = nowIso();
  const anonymous = input.anonymous === false ? false : true; // anonymous unless the resident explicitly chose to be named
  const review: Review = { ...input, id, tenantId: actor.id, tenantName: anonymous ? 'Verified resident' : actor.name, anonymous, createdAt: at };
  // A new review replaces the old one. The old one is archived, never deleted.
  const reviews = data.reviews.map((r) => (r.propertyId === input.propertyId && r.tenantId === actor.id && !r.archived ? { ...r, archived: true, archivedAt: at } : r));
  const next = notify({ ...data, reviews: [review, ...reviews] }, [findProperty(data, input.propertyId)?.ownerId], { type: 'system', title: 'New review', body: `A resident rated your property ${input.rating} out of 5.`, refType: 'review', refId: id, href: '/owner/complaints' });
  return done(next, id, { title: 'Review posted', message: 'Thank you. Your review is live.', type: 'success' });
}

/* ------------------------- technicians ------------------------- */

export interface TechnicianInput { name: string; skill: string; phone: string; availability?: Technician['availability']; propertyIds: string[] }
const phoneOk = (v: string) => /^[+\d][\d\s-]{7,16}$/.test(v.trim());

function techOwnerId(actor: Actor): string | undefined { return actor.role === 'owner' ? actor.id : actor.ownerId; }

export function addTechnician(data: StoreData, actorId: string | null, input: TechnicianInput): OpResult<string> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const ownerId = techOwnerId(actor); if (!ownerId) return fail(ERR.notAllowed);
  if (input.name.trim().length < 2 || !input.skill.trim()) return fail('Enter the technician\'s name and skill.');
  if (!phoneOk(input.phone)) return fail('Enter a valid phone number.');
  if (!input.propertyIds.length) return fail('Choose at least one property.');
  for (const pid of input.propertyIds) if (!operatesProperty(data, actor, pid)) return fail(propertyDenial(actor));
  const id = newId('tech', idsOf(data.technicians));
  const t: Technician = { id, ownerId, name: input.name.trim(), skill: input.skill.trim(), phone: input.phone.trim(), availability: input.availability ?? 'available', propertyIds: [...new Set(input.propertyIds)], active: true };
  return done({ ...data, technicians: [...data.technicians, t] }, id, { title: 'Technician added', message: `${t.name} is in the directory.`, type: 'success' });
}

export function updateTechnician(data: StoreData, actorId: string | null, techId: string, patch: Partial<Pick<Technician, 'name' | 'skill' | 'phone' | 'availability' | 'propertyIds' | 'active'>>): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const t = data.technicians.find((x) => x.id === techId);
  if (!t) return fail(ERR.notFound);
  const allowed = actor.role === 'owner' ? t.ownerId === actor.id : t.ownerId === actor.ownerId && t.propertyIds.some((pid) => operatesProperty(data, actor, pid));
  if (!allowed) return fail(ERR.notAllowed);
  const bad = Object.keys(patch).find((k) => !['name', 'skill', 'phone', 'availability', 'propertyIds', 'active'].includes(k));
  if (bad) return fail(`"${bad}" cannot be changed.`);
  if (patch.phone !== undefined && !phoneOk(patch.phone)) return fail('Enter a valid phone number.');
  if (patch.name !== undefined && patch.name.trim().length < 2) return fail('Enter the staff member\'s name.');
  if (patch.skill !== undefined && !patch.skill.trim()) return fail('Enter a skill or role.');
  if (patch.active === true && !t.active) return fail('Removed staff cannot be restored here. Add them again.');
  if (patch.propertyIds) {
    if (!patch.propertyIds.length) return fail('Choose at least one property.');
    for (const pid of patch.propertyIds) if (!ownsProperty(data, { id: t.ownerId, role: 'owner', name: '', propertyIds: [] }, pid)) return fail('Technicians can only serve properties of the same owner.');
  }
  return done({ ...data, technicians: data.technicians.map((x) => (x.id === techId ? { ...x, ...patch } : x)) }, undefined, { title: 'Technician updated', message: 'Directory updated.', type: 'success' });
}

export function removeTechnician(data: StoreData, actorId: string | null, techId: string): OpResult<string> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const t = data.technicians.find((x) => x.id === techId);
  if (!t || !t.active) return fail(ERR.notFound);
  const allowed = actor.role === 'owner' ? t.ownerId === actor.id : t.ownerId === actor.ownerId && t.propertyIds.some((pid) => operatesProperty(data, actor, pid));
  if (!allowed) return fail(ERR.notAllowed);
  const busy = data.complaints.filter((c) => c.technicianId === t.id && !['resolved', 'confirmed', 'closed'].includes(c.status) && !c.archived);
  if (busy.length) return fail(`${t.name} is still assigned to ${busy.length} open complaint${busy.length === 1 ? '' : 's'}. Reassign or finish them first.`);
  const technicians = data.technicians.map((x) => (x.id === t.id ? { ...x, active: false, removedAt: nowIso(), removedBy: actor.id } : x));
  return done({ ...data, technicians }, t.name, { title: 'Staff removed', message: `${t.name} was removed. Past complaints keep their name.`, type: 'info' });
}

/* ------------------------- search history ------------------------- */

export function addSearchHistory(data: StoreData, actorId: string | null, input: { query: string; filters?: Record<string, string> }): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const query = input.query.trim().slice(0, 120);
  const filters = Object.fromEntries(Object.entries(input.filters ?? {}).filter(([, v]) => v !== '' && v != null).slice(0, 20).map(([k, v]) => [k.slice(0, 30), String(v).slice(0, 60)]));
  if (!query && !Object.keys(filters).length) return fail('Nothing to save.');
  const mine = data.searchHistory.filter((h) => h.tenantId === actor.id).sort((a, b) => b.at.localeCompare(a.at));
  if (mine[0] && mine[0].query === query && JSON.stringify(mine[0].filters) === JSON.stringify(filters)) return done(data, undefined);
  const entry: SearchHistoryEntry = { id: newId('sh', idsOf(data.searchHistory)), tenantId: actor.id, query, filters, at: nowIso() };
  const keep = new Set(mine.slice(0, 49).map((h) => h.id));
  const searchHistory = [entry, ...data.searchHistory.filter((h) => h.tenantId !== actor.id || keep.has(h.id))];
  return done({ ...data, searchHistory }, undefined);
}

export function clearSearchHistory(data: StoreData, actorId: string | null): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  return done({ ...data, searchHistory: data.searchHistory.filter((h) => h.tenantId !== actor.id) }, undefined, { title: 'Search history cleared', message: 'Your saved searches were removed.', type: 'info' });
}

export type { ComplaintStatus };
