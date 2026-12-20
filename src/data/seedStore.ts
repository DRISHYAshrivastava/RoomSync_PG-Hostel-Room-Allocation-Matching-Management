// Builds the default (demo) StoreData. All people and documents here are fictional.
import type {
  StoreData, Resident, Room, Property, Account, Complaint, Review, Enquiry, StayRecord, MessMenu, MessReview, PaymentRecord,
  DocumentRecord, Conversation, Message, Notification, Technician, CheckoutRequest, RoommateChangeRequest,
  ListingReport, ModerationAction, SearchHistoryEntry, ManagerRegistrationRequest,
} from '@/types';
import { INITIAL_PROPERTIES, INITIAL_ENQUIRIES, INITIAL_TENANT_PROFILE } from '@/data/mockData';
import { matchProfileFrom } from '@/lib/bedFit';
import { INITIAL_ACCOUNTS, INITIAL_COMPLAINTS, INITIAL_REVIEWS, buildAllRooms } from '@/data/demoData';
import { SCHEMA_VERSION, recompute, stayForResident, paymentFor, payStatusFor } from '@/lib/storeCore';
import { unmaskPhone } from '@/lib/phone';
import { defaultMenuFor } from '@/lib/mess';
import { enquiryTimeline } from '@/lib/ops/enquiries';

export const SEED_NOW = '2026-12-10T10:00:00.000Z';
const SEED_DAY = '2026-12-10';
const dayAgo = (n: number) => new Date(new Date(SEED_NOW).getTime() - n * 86400000).toISOString();

const hashNum = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const pad = (n: number) => String(n).padStart(2, '0');
function addMonths(ymd: string, m: number): string {
  const [y, mo, d] = ymd.split('-').map(Number);
  const t = (y * 12 + (mo - 1)) + m;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}-${pad(d)}`;
}

/** The first seven collections: fill in any missing optional fields without changing existing values. */
export function normalizeCore<T extends Pick<StoreData, 'accounts' | 'properties' | 'enquiries' | 'complaints' | 'reviews' | 'rooms' | 'residents'>>(core: T, forSeed = false): T {
  const noticeIds = new Set<string>();
  for (const room of core.rooms) for (const b of room.beds) if (b.status === 'notice' && b.residentId) noticeIds.add(b.residentId);
  const propById = new Map(core.properties.map((p) => [p.id, p]));
  const residents = core.residents.map((r): Resident => {
    const n = hashNum(r.id);
    const checkIn = r.checkInDate ?? `2026-${pad(1 + (n % 10))}-01`;
    return {
      ...r,
      status: r.status ?? (noticeIds.has(r.id) ? 'notice' : 'active'),
      checkInDate: checkIn,
      expectedCheckout: r.expectedCheckout ?? addMonths(checkIn, 6),
      deposit: r.deposit ?? propById.get(r.propertyId)?.securityDeposit ?? r.rent,
      // Older saved data holds masked placeholders ("+91 98XXX 21XXX") that a phone cannot dial. Swap them for fictional numbers.
      phone: unmaskPhone(r.phone, r.id),
      ...(forSeed && !r.emergencyContact ? { emergencyContact: `+91 90000 ${String(10000 + (n % 80000)).slice(0, 5)}` } : {}),
    };
  });
  return {
    ...core,
    accounts: core.accounts.map((a): Account => ({ ...a, status: a.status ?? 'active', phone: unmaskPhone(a.phone, a.id), ...(a.id === 'tenant-demo' && !a.matchProfile ? { matchProfile: matchProfileFrom(INITIAL_TENANT_PROFILE) } : {}) })),
    properties: core.properties.map((p): Property => ({ ...p, listingStatus: p.listingStatus ?? 'active' })),
    enquiries: core.enquiries.map((e) => (e.timeline && e.thread ? e : { ...e, timeline: enquiryTimeline(e), thread: e.thread ?? [] })),
    complaints: core.complaints,
    reviews: core.reviews.map((r): Review => ({ ...r, anonymous: r.anonymous ?? r.tenantName === 'Verified resident' })),
    rooms: core.rooms.map((room): Room => room),
    residents,
  };
}

type NewCollections = Pick<StoreData,
  'stays' | 'payments' | 'documents' | 'conversations' | 'messages' | 'notifications' | 'technicians' |
  'checkoutRequests' | 'roommateChangeRequests' | 'listingReports' | 'moderationActions' | 'accountActions' | 'searchHistory' | 'managerRegistrations' | 'messMenus' | 'messReviews' | 'bedOffers'>;

/** Builds the new collections from whatever core records exist, so every reference is valid. */
export function seedNewCollections(base: StoreData): NewCollections {
  const hasAcc = (id: string) => base.accounts.some((a) => a.id === id && a.status !== 'archived');
  const hasProp = (id: string) => base.properties.some((p) => p.id === id);
  const res = (id: string) => base.residents.find((r) => r.id === id);
  const propDeposit = new Map(base.properties.map((p) => [p.id, p.securityDeposit]));

  const stays: StayRecord[] = [];
  const payments: PaymentRecord[] = [];
  for (const r of base.residents) {
    stays.push(stayForResident(r, dayAgo(60), propDeposit.get(r.propertyId) ?? r.rent, undefined, `stay-${r.id}`));
    if (r.status === 'checked-out') continue;
    if (['prop-1', 'prop-2', 'prop-3'].includes(r.propertyId)) {
      payments.push(paymentFor(r, '2026-11', r.rent, { dueDate: '2026-11-05', paidDate: '2026-11-03', id: `pay-${r.id}-2026-11`, receiptId: `RCP-${hashNum(r.id + '11').toString(36).toUpperCase().slice(0, 7)}` }));
    }
    const cur = paymentFor(r, '2026-12', r.paid, { dueDate: '2026-12-05', paidDate: r.paid > 0 ? '2026-12-04' : undefined, id: `pay-${r.id}-2026-12`, receiptId: `RCP-${hashNum(r.id + '12').toString(36).toUpperCase().slice(0, 7)}` });
    payments.push({ ...cur, status: payStatusFor(cur, SEED_DAY) });
  }

  const documents: DocumentRecord[] = [];
  for (const r of base.residents) {
    if (!(['prop-1', 'prop-2'].includes(r.propertyId) || r.tenantId === 'tenant-demo')) continue;
    const owner = base.properties.find((p) => p.id === r.propertyId)?.ownerId;
    if (!owner) continue;
    if (r.docs?.idProof) {
      documents.push({
        id: `doc-${r.id}-id`, category: 'id-proof', title: 'ID proof (demo)', fileName: `id-proof-${r.roomNo}${r.bed}.pdf`, mimeType: 'application/pdf',
        sizeBytes: 84000 + (hashNum(r.id) % 9000), propertyId: r.propertyId, residentId: r.id, uploadedBy: r.tenantId ?? owner,
        uploadedByRole: r.tenantId ? 'tenant' : 'owner', uploadedAt: dayAgo(50), verification: 'verified',
        maskedId: `XXXX XXXX ${String(1000 + (hashNum(r.id) % 9000))}`, demo: true,
      });
    }
    if (r.docs?.agreement) {
      documents.push({
        id: `doc-${r.id}-agr`, category: 'agreement', title: 'PG rental agreement (demo)', fileName: `agreement-${r.roomNo}${r.bed}.pdf`, mimeType: 'application/pdf',
        sizeBytes: 152000 + (hashNum(r.id) % 12000), propertyId: r.propertyId, residentId: r.id, uploadedBy: owner, uploadedByRole: 'owner',
        uploadedAt: dayAgo(55), verification: 'verified', demo: true,
      });
    }
  }

  // Extra fictional documents for the demo resident so the Document vault is not empty.
  const demoRes = base.residents.find((r) => r.tenantId === 'tenant-demo');
  const demoOwner = demoRes ? base.properties.find((p) => p.id === demoRes.propertyId)?.ownerId : undefined;
  if (demoRes && demoOwner) {
    const common = { propertyId: demoRes.propertyId, residentId: demoRes.id, uploadedBy: 'tenant-demo', uploadedByRole: 'tenant' as const, demo: true };
    if (!documents.some((d) => d.id === `doc-${demoRes.id}-id`)) {
      documents.push({ ...common, id: `doc-${demoRes.id}-id`, category: 'id-proof', title: 'Aadhaar card (demo)', fileName: 'aadhaar-demo.pdf', mimeType: 'application/pdf', sizeBytes: 91000, uploadedAt: dayAgo(30), verification: 'verified', maskedId: 'XXXX XXXX 4821' });
    }
    documents.push({ ...common, id: `doc-${demoRes.id}-college`, category: 'supporting', title: 'College ID card (demo)', fileName: 'college-id-demo.png', mimeType: 'image/png', sizeBytes: 64000, uploadedAt: dayAgo(4), verification: 'pending' });
    documents.push({ ...common, id: `doc-${demoRes.id}-addr`, category: 'supporting', title: 'Address proof (demo)', fileName: 'address-proof-demo.pdf', mimeType: 'application/pdf', sizeBytes: 72000, uploadedAt: dayAgo(8), verification: 'correction-requested', verificationNote: 'The page is cut off. Please upload a full, clear scan.' });
    if (!documents.some((d) => d.id === `doc-${demoRes.id}-agr`)) {
      documents.push({ ...common, id: `doc-${demoRes.id}-agr`, uploadedBy: demoOwner, uploadedByRole: 'owner', category: 'agreement', title: 'PG rental agreement (demo)', fileName: 'agreement-demo.pdf', mimeType: 'application/pdf', sizeBytes: 150000, uploadedAt: dayAgo(55), verification: 'verified' });
    }
  }

  const demo = base.residents.find((r) => r.tenantId === 'tenant-demo' && (r.status ?? 'active') !== 'checked-out');
  const conversations: Conversation[] = [];
  const messages: Message[] = [];
  if (demo && hasAcc('tenant-demo') && hasProp(demo.propertyId)) {
    const pid = demo.propertyId;
    const owner = base.properties.find((p) => p.id === pid)!.ownerId;
    const mgr = base.accounts.find((a) => a.role === 'manager' && a.status === 'active' && (a.propertyIds ?? []).includes(pid));
    const mk = (id: string, kind: Conversation['kind'], ids: string[], msgs: [string, string, number, string[]][]) => {
      conversations.push({ id, kind, propertyId: pid, participantIds: ids, createdAt: dayAgo(8), lastMessageAt: dayAgo(msgs[msgs.length - 1][2]) });
      msgs.forEach(([sender, body, ago, readBy], i) => messages.push({ id: `${id}-m${i + 1}`, conversationId: id, senderId: sender, body, attachmentIds: [], createdAt: dayAgo(ago), readBy }));
    };
    if (hasAcc(owner)) {
      mk('conv-seed-owner-tenant', 'owner-resident', [owner, 'tenant-demo'], [
        ['tenant-demo', 'Hello, could you share the agreement copy for my records?', 3, ['tenant-demo', owner]],
        [owner, 'Sure. It is uploaded in your documents. Let me know if anything looks wrong.', 2, [owner]],
      ]);
    }
    if (mgr) {
      mk('conv-seed-mgr-tenant', 'manager-resident', [mgr.id, 'tenant-demo'], [
        ['tenant-demo', 'The AC in my room is still not cooling. Can someone visit this week?', 3, ['tenant-demo', mgr.id]],
        [mgr.id, 'An electrician is assigned. He will visit tomorrow afternoon.', 1, [mgr.id]],
      ]);
      if (hasAcc(owner)) {
        mk('conv-seed-owner-mgr', 'owner-manager', [owner, mgr.id], [
          [mgr.id, 'Two residents are on notice this month. I will update the vacancy list.', 2, [mgr.id]],
          [owner, 'Thanks. Please share the rent summary by Friday.', 1, [owner]],
        ]);
      }
    }
  }

  const technicians: Technician[] = [];
  const mkTech = (id: string, ownerId: string, name: string, skill: string, phone: string, availability: Technician['availability']) => {
    if (!hasAcc(ownerId)) return;
    const propertyIds = base.properties.filter((p) => p.ownerId === ownerId).map((p) => p.id);
    technicians.push({ id, ownerId, name, skill, phone, availability, propertyIds, active: true });
  };
  mkTech('tech-seed-1', 'owner-rajesh', 'Sandeep Rawat', 'Electrician', '+91 90000 11101', 'available');
  mkTech('tech-seed-2', 'owner-rajesh', 'Manoj Tiwari', 'Plumber', '+91 90000 11102', 'available');
  mkTech('tech-seed-3', 'owner-rajesh', 'Gagan Deep', 'Wi-Fi and network', '+91 90000 11103', 'busy');
  mkTech('tech-seed-4', 'owner-rajesh', 'Harjit Bedi', 'Carpenter', '+91 90000 11104', 'off-duty');
  mkTech('tech-seed-5', 'owner-manpreet', 'Lakhwinder Pal', 'Electrician and plumber', '+91 90000 22201', 'available');

  const checkoutRequests: CheckoutRequest[] = [];
  const r14 = res('res-prop-1-4');
  if (r14 && (r14.status ?? 'active') !== 'checked-out') {
    checkoutRequests.push({ id: 'co-seed-1', residentId: r14.id, stayId: `stay-${r14.id}`, propertyId: r14.propertyId, tenantId: r14.tenantId, reason: 'Moving back home after the semester ends.', proposedDate: '2026-12-31', status: 'pending', createdAt: dayAgo(2) });
  }
  const roommateChangeRequests: RoommateChangeRequest[] = [];
  const r22 = res('res-prop-2-2');
  if (r22 && (r22.status ?? 'active') !== 'checked-out') {
    roommateChangeRequests.push({ id: 'rc-seed-1', residentId: r22.id, propertyId: r22.propertyId, tenantId: r22.tenantId, reason: 'My sleep schedule does not match my current roommate.', status: 'pending', createdAt: dayAgo(1) });
  }

  const listingReports: ListingReport[] = [];
  const moderationActions: ModerationAction[] = [];
  if (hasAcc('tenant-demo') && hasAcc('admin-1')) {
    if (hasProp('prop-4')) listingReports.push({ id: 'rep-seed-1', propertyId: 'prop-4', reporterId: 'tenant-demo', category: 'Misleading photos', description: 'The photos on the listing look different from what the building shows on the street.', evidenceDocumentIds: [], status: 'pending', createdAt: dayAgo(1), updatedAt: dayAgo(1) });
    if (hasProp('prop-5')) {
      listingReports.push({ id: 'rep-seed-2', propertyId: 'prop-5', reporterId: 'tenant-demo', category: 'Incorrect rent', description: 'Listing shows a lower rent than what the owner quoted on the call.', evidenceDocumentIds: [], status: 'closed', adminNotes: 'Owner confirmed the rent was updated on the listing.', createdAt: dayAgo(9), updatedAt: dayAgo(6) });
      moderationActions.push(
        { id: 'mod-seed-1', reportId: 'rep-seed-2', propertyId: 'prop-5', adminId: 'admin-1', action: 'review', reason: 'Started review of the rent mismatch.', at: dayAgo(8) },
        { id: 'mod-seed-2', reportId: 'rep-seed-2', propertyId: 'prop-5', adminId: 'admin-1', action: 'close', reason: 'Owner corrected the rent. No further action.', at: dayAgo(6) },
      );
    }
  }

  const searchHistory: SearchHistoryEntry[] = hasAcc('tenant-demo') ? [
    { id: 'sh-seed-1', tenantId: 'tenant-demo', query: 'PG near Panjab University', filters: { maxRent: '9000', gender: 'boys' }, at: dayAgo(6) },
    { id: 'sh-seed-2', tenantId: 'tenant-demo', query: 'Sector 15 double sharing', filters: { sharing: 'double' }, at: dayAgo(5) },
    { id: 'sh-seed-3', tenantId: 'tenant-demo', query: 'vegetarian mess PG', filters: { food: 'vegetarian' }, at: dayAgo(3) },
    { id: 'sh-seed-4', tenantId: 'tenant-demo', query: 'Sector 22 hostel', filters: {}, at: dayAgo(1) },
  ] : [];

  const managerRegistrations: ManagerRegistrationRequest[] = [];
  if (hasAcc('owner-rajesh')) {
    const ids = ['prop-1', 'prop-2'].filter(hasProp);
    managerRegistrations.push(
      { id: 'mreg-seed-1', name: 'Ravi Kumar', email: 'ravi.manager@roomsync.com', phone: '+91 90000 33301', ownerId: 'owner-rajesh', requestedPropertyIds: ids, status: 'pending', createdAt: dayAgo(1) },
      { id: 'mreg-seed-2', name: 'Amit Verma', email: 'amit.manager@roomsync.com', phone: '+91 90000 33302', ownerId: 'owner-rajesh', requestedPropertyIds: ids.slice(0, 1), status: 'rejected', createdAt: dayAgo(12), decidedBy: 'owner-rajesh', decidedAt: dayAgo(10), decisionNote: 'Position already filled.' },
    );
  }

  const notifications: Notification[] = [];
  const nf = (id: string, recipientId: string, type: Notification['type'], title: string, body: string, ago: number, href: string, read = false, refType?: string, refId?: string) => {
    if (hasAcc(recipientId)) notifications.push({ id, recipientId, type, title, body, createdAt: dayAgo(ago), read, ...(read ? { readAt: dayAgo(ago) } : {}), href, refType, refId });
  };
  nf('ntf-seed-1', 'tenant-demo', 'rent', 'Rent due', 'Your December rent is partly paid. Please upload the payment proof.', 1, '/tenant/resident');
  nf('ntf-seed-2', 'tenant-demo', 'complaint', 'Complaint assigned', 'Your AC complaint was assigned to an electrician.', 2, '/tenant/resident/complaints', false, 'complaint', 'C-14');
  nf('ntf-seed-3', 'tenant-demo', 'message', 'New message', 'You have a new reply from the manager.', 1, '/tenant/resident', true);
  nf('ntf-seed-4', 'owner-rajesh', 'registration', 'Manager request', 'Ravi Kumar asked to join as a manager.', 1, '/owner/managers', false, 'manager-registration', 'mreg-seed-1');
  nf('ntf-seed-5', 'owner-rajesh', 'checkout', 'Checkout request', 'A resident asked to check out on 31 Dec.', 2, '/owner/tenants', false, 'checkout', 'co-seed-1');
  nf('ntf-seed-6', 'mgr-1', 'complaint', 'Open complaint', 'Wi-Fi down on the 3rd floor is still open.', 2, '/manager/complaints', false, 'complaint', 'C-09');
  nf('ntf-seed-7', 'admin-1', 'moderation', 'Listing report', 'A new report about a listing is waiting for review.', 1, '/admin/listings', false, 'listing-report', 'rep-seed-1');

  // Mess: every property that includes meals gets a starter weekly menu, and a few residents' reviews so the demo is not empty.
  const messMenus: MessMenu[] = base.properties.filter((p) => p.mealsIncluded).map((p) => {
    const m = defaultMenuFor(p.id, p.foodOptions);
    return { ...m, updatedAt: dayAgo(3), updatedBy: p.ownerId, updatedByName: p.ownerName };
  });
  const messReviews: MessReview[] = [];
  const reviewTexts: [number, number, number, string][] = [[5, 4, 4, 'Food is home-style and fresh. Dinner is the best meal here.'], [4, 5, 3, 'Very clean kitchen. Portions at lunch could be a little bigger.'], [3, 4, 4, 'Decent overall. Would like more variety in breakfast.']];
  for (const p of base.properties.filter((x) => x.mealsIncluded)) {
    const rs = base.residents.filter((r) => r.propertyId === p.id && (r.status ?? 'active') !== 'checked-out').slice(0, 3);
    rs.forEach((r, i) => {
      const [taste, hygiene, quantity, comment] = reviewTexts[i % reviewTexts.length];
      const nm = r.name.trim().split(/\s+/);
      messReviews.push({ id: `mrev-${p.id}-${i + 1}`, propertyId: p.id, tenantId: r.tenantId ?? `res:${r.id}`, residentId: r.id, authorName: nm.length > 1 ? `${nm[0]} ${nm[nm.length - 1][0]}.` : nm[0], taste, hygiene, quantity, comment, createdAt: dayAgo(5 + i * 4) });
    });
  }
  return { stays, payments, documents, conversations, messages, notifications, technicians, checkoutRequests, roommateChangeRequests, listingReports, moderationActions, accountActions: [], searchHistory, managerRegistrations, messMenus, messReviews, bedOffers: [] };
}

export function coreSeed(): Pick<StoreData, 'accounts' | 'properties' | 'enquiries' | 'complaints' | 'reviews' | 'rooms' | 'residents'> {
  const { rooms, residents } = buildAllRooms();
  return normalizeCore({
    accounts: INITIAL_ACCOUNTS.map((a) => ({ ...a })),
    properties: INITIAL_PROPERTIES.map((p) => ({ ...p })),
    enquiries: INITIAL_ENQUIRIES.map((e) => ({ ...e })),
    complaints: INITIAL_COMPLAINTS.map((c): Complaint => ({ ...c, updates: [...c.updates] })),
    reviews: INITIAL_REVIEWS.map((r) => ({ ...r })),
    rooms,
    residents,
  }, true);
}

export function buildSeedStore(): StoreData {
  const core = coreSeed();
  const empty: StoreData = {
    schemaVersion: SCHEMA_VERSION, ...core,
    stays: [], payments: [], documents: [], conversations: [], messages: [], notifications: [], technicians: [],
    checkoutRequests: [], roommateChangeRequests: [], listingReports: [], moderationActions: [], accountActions: [], searchHistory: [], managerRegistrations: [],
    messMenus: [], messReviews: [], bedOffers: [],
  };
  return recompute({ ...empty, ...seedNewCollections(empty) });
}

export type { Enquiry };
