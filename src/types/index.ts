export type UserRole = 'tenant' | 'owner' | 'manager' | 'admin';

export type GenderType = 'boys' | 'girls' | 'co-ed';
export type SharingType = 'single' | 'double' | 'triple' | 'four' | 'any';
export type FoodPreference = 'vegetarian' | 'non-vegetarian' | 'vegan' | 'no-preference';
export type SleepSchedule = 'early-sleeper' | 'night-owl' | 'flexible';
export type CleanlinessLevel = 'very-particular' | 'moderately-particular' | 'flexible';
export type NoiseTolerance = 'quiet' | 'moderate' | 'social';
export type SmokingPreference = 'non-smoking' | 'no-preference';
export type SocialHabit = 'introverted' | 'balanced' | 'extroverted';

export interface TenantProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  occupation: 'student' | 'working-professional' | 'intern';
  collegeOrWorkplace: string;
  city: string;
  photoUrl: string;
  bio: string;
  
  // Budget & Location criteria
  budgetMin: number;
  budgetMax: number;
  preferredLocation: string; // e.g. "Sector 15, Chandigarh"
  maxDistanceKm: number;
  preferredMoveInDate: string; // YYYY-MM-DD
  stayDurationMonths: number;

  // Accommodation Preferences
  sharingPreference: SharingType;
  essentialAmenities: string[];

  // Lifestyle Preferences
  foodPreference: FoodPreference;
  sleepSchedule: SleepSchedule;
  cleanliness: CleanlinessLevel;
  noiseTolerance: NoiseTolerance;
  smokingPreference: SmokingPreference;
  socialHabit: SocialHabit;
}

export interface LandmarkDistance {
  landmark: string;
  distanceKm: number;
}

export interface Property {
  id: string;
  name: string;
  tagline: string;
  address: string;
  locality: string; // e.g. "Sector 15", "Sector 22", "Mohali Phase 7"
  city: string;
  genderType: GenderType;
  monthlyRent: number;
  securityDeposit: number;
  roomTypes: SharingType[];
  totalBeds: number;
  availableBeds: number;
  amenities: string[];
  foodOptions: 'vegetarian' | 'non-vegetarian' | 'both-allowed' | 'self-cooking';
  mealsIncluded: boolean;
  /** Mess details (only meaningful when mealsIncluded). The weekly menu lives in StoreData.messMenus. */
  mess?: MessSettings;
  houseRules: string[];
  distanceLandmarks: LandmarkDistance[];
  images: string[];
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  ownerRating: number;
  verified: boolean;
  featured?: boolean;
  description: string;
  availableFrom: string; // YYYY-MM-DD
  quietHours: string;
  currentOccupantIds?: string[];
  /** Public visibility. 'removed' = archived (hidden, history kept); 'suspended' = hidden by admin or owner-account archival. */
  listingStatus?: ListingStatus;
  statusReason?: string;
  /** Who set a non-active status: an admin (moderation), the owner, or the system (owner account archived). */
  statusBy?: 'admin' | 'owner' | 'system';
  statusAt?: string;
  createdAt?: string;
  archivedAt?: string;
}

export type MealSlot = 'breakfast' | 'lunch' | 'snacks' | 'dinner';
export interface MessSettings { meals: MealSlot[]; monthlyCharge?: number; timings?: string; note?: string }

export type ListingStatus = 'active' | 'suspended' | 'removed';

export interface RoommateProfile {
  id: string;
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  occupation: string;
  collegeOrWorkplace: string;
  location: string;
  budgetMonthly: number;
  photoUrl: string;
  bio: string;
  foodPreference: FoodPreference;
  sleepSchedule: SleepSchedule;
  cleanliness: CleanlinessLevel;
  noiseTolerance: NoiseTolerance;
  smokingPreference: SmokingPreference;
  socialHabit: SocialHabit;
  sharingPreference: SharingType;
  currentPropertyId?: string;
  currentPropertyName?: string;
}

export type EnquiryStatus = 'pending' | 'viewed' | 'accepted' | 'rejected' | 'visit-scheduled' | 'rescheduled' | 'completed' | 'withdrawn';

/** One step in an enquiry's status timeline. Every entry is written by a real action. */
export interface EnquiryEvent {
  at: string;
  by: string;
  role: UserRole;
  /** The status the enquiry moved to, absent for plain notes (visit preference changes, messages). */
  status?: EnquiryStatus;
  note: string;
}
/** A message in the enquiry's conversation thread (the first message is the enquiry text itself). */
export interface EnquiryMessage {
  id: string; senderId: string; senderName: string; role: UserRole; body: string; at: string;
  /** 'call-request' and 'bed-request' are system-style messages the tenant sends from the chat; the default is plain text. */
  kind?: 'text' | 'call-request' | 'bed-request' | 'offer-change';
  /** DocumentRecord ids (category 'attachment') sent with the message. */
  attachmentIds?: string[];
}
/** What the tenant would like for the visit. The owner's confirmed slot is `Enquiry.visitDate`. */
export interface VisitPreference { date: string; time?: string; note?: string }

export interface Enquiry {
  id: string;
  propertyId: string;
  propertyName: string;
  propertyImage: string;
  propertyLocality: string;
  monthlyRent: number;
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  tenantPhone: string;
  tenantCollege: string;
  ownerId: string;
  ownerName: string;
  status: EnquiryStatus;
  message: string;
  preferredMoveInDate: string;
  visitDate?: string;
  /** Tenant's preferred visit slot. Can be changed while the enquiry is open. */
  preferredVisit?: VisitPreference;
  /** Owner or manager's reply to the enquiry (shown to the tenant). */
  ownerResponse?: string;
  /** Required when an enquiry is declined. */
  rejectionReason?: string;
  viewedAt?: string;
  /** Set when the tenant asks the property to allocate a bed. Cleared by nothing: the offer that follows carries on from it. */
  bedRequest?: { at: string; note?: string };
  withdrawnAt?: string;
  withdrawReason?: string;
  /** Status history and conversation. Older saved enquiries get these filled from their real dates on load. */
  timeline?: EnquiryEvent[];
  thread?: EnquiryMessage[];
  createdAt: string;
  updatedAt: string;
  /** Withdrawn enquiries are archived, never deleted. */
  archived?: boolean;
  archivedAt?: string;
}

export interface RoomScoreBreakdown {
  budgetScore: number;      // max 30
  locationScore: number;    // max 25
  roomTypeScore: number;    // max 15
  amenitiesScore: number;   // max 15
  lifestyleScore: number;   // max 10
  availabilityScore: number;// max 5
  totalScore: number;       // max 100
  pros: string[];
  concerns: string[];
}

export interface RoommateScoreBreakdown {
  sleepScore: number;       // max 20
  cleanlinessScore: number; // max 20
  foodScore: number;        // max 15
  noiseScore: number;       // max 15
  socialScore: number;      // max 15
  budgetScore: number;      // max 10
  smokingScore: number;     // max 5
  totalScore: number;       // max 100
  pros: string[];
  concerns: string[];
}

export interface NotificationToast {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
  timestamp: string;
}

/* ---------- Accounts & operations (prototype) ---------- */
export interface MatchProfile {
  gender: 'male' | 'female' | 'other';
  age?: number;
  occupation?: string;
  collegeOrWorkplace?: string;
  budgetMonthly: number;
  foodPreference: FoodPreference;
  sleepSchedule: SleepSchedule;
  cleanliness: CleanlinessLevel;
  noiseTolerance: NoiseTolerance;
  smokingPreference: SmokingPreference;
  socialHabit: SocialHabit;
  sharingPreference: SharingType;
}

export interface Account {
  id: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  phone: string;
  /** Key of the profile photo in IndexedDB (`avatar:<accountId>:<n>`). Bytes are never stored in localStorage. */
  avatarRef?: string;
  /** Tenants: lifestyle and budget saved from the match quiz. Used to rank beds when an owner or manager offers one. */
  matchProfile?: MatchProfile;
  ownerId?: string; // managers: the owner who added them
  propertyIds?: string[]; // managers: assigned properties (explicit, may be several)
  status: AccountStatus;
  createdAt?: string;
  archivedAt?: string;
  archivedBy?: string;
  /** Keeps a record of when manager access was granted / removed. */
  assignmentHistory?: AssignmentEvent[];
  /** Who suspended the account. An owner cannot reactivate a manager that the platform admin suspended. */
  suspendedByRole?: 'admin' | 'owner';
}
export type AccountStatus = 'active' | 'suspended' | 'archived' | 'pending';
export interface AssignmentEvent { propertyId: string; action: 'assigned' | 'removed'; at: string; by: string }
/** What the UI receives: an account without its password. */
export type PublicAccount = Omit<Account, 'password'>;

/** Lifecycle: open (submitted) → seen → assigned (technician) → visit-scheduled → in-progress → resolved (resolution submitted)
 *  → confirmed (resident confirms) → closed. A resident can reopen from resolved / confirmed / closed. */
export type ComplaintStatus = 'open' | 'seen' | 'assigned' | 'visit-scheduled' | 'in-progress' | 'resolved' | 'confirmed' | 'closed' | 'reopened' | 'escalated';

export interface ComplaintUpdate {
  at: string;
  by: string;
  note: string;
  /** Who acted, and the status the complaint moved to (absent on plain notes). */
  role?: UserRole;
  status?: ComplaintStatus;
}

/** Copy of the technician's directory entry, kept on the complaint so the resident can see who is coming. */
export interface ComplaintTechnician { id: string; name: string; skill: string; phone: string }

export interface Complaint {
  id: string;
  propertyId: string;
  propertyName: string;
  tenantId: string;
  residentName: string;
  category: string;
  title: string;
  description: string;
  photos: string[];
  priority: 'low' | 'medium' | 'high';
  status: ComplaintStatus;
  assignedTo?: string;
  technicianId?: string;
  technician?: ComplaintTechnician;
  visitAt?: string;
  roomNo?: string;
  bed?: string;
  resolutionNote?: string;
  residentId?: string;
  createdAt: string;
  updates: ComplaintUpdate[];
  archived?: boolean;
}

export interface Review {
  id: string;
  propertyId: string;
  tenantId: string;
  tenantName: string;
  rating: number;
  cleanliness: number;
  food: number;
  safety: number;
  text: string;
  photos: string[];
  createdAt: string;
  /** If true the owner/manager must never be shown who wrote this review. */
  anonymous?: boolean;
  /** Replaced or withdrawn reviews are archived, never deleted. */
  archived?: boolean;
  archivedAt?: string;
}

/** 'held' = reserved by a bed offer that is waiting for the tenant to confirm. */
export type BedStatus = 'occupied' | 'vacant' | 'notice' | 'held';
export interface Bed {
  label: string;
  /** Derived from allocations by the store; do not set directly. */
  status: BedStatus;
  residentId?: string;
  /** Set while status is 'held'. */
  offerId?: string;
  allocatedAt?: string;
  archived?: boolean;
}
export interface Room {
  id: string;
  propertyId: string;
  roomNo: string;
  beds: Bed[];
  archived?: boolean;
}
export type ResidentStatus = 'active' | 'notice' | 'checked-out';
export interface Resident {
  id: string;
  propertyId: string;
  tenantId?: string;
  sourceId?: string;
  name: string;
  phone: string;
  occupation: string;
  institution: string;
  roomId: string;
  roomNo: string;
  bed: string;
  rent: number;
  paid: number;
  proof: 'none' | 'uploaded' | 'verified';
  docs: { agreement: boolean; idProof: boolean; deposit: boolean; emergency: boolean };
  foodPreference: FoodPreference;
  sleepSchedule: SleepSchedule;
  cleanliness: CleanlinessLevel;
  noiseTolerance: NoiseTolerance;
  socialHabit: SocialHabit;
  smokingPreference: SmokingPreference;
  /** Defaults to 'active'. Checked-out residents are kept as history. */
  status?: ResidentStatus;
  email?: string;
  emergencyContact?: string;
  deposit?: number;
  checkInDate?: string;
  expectedCheckout?: string;
  stayId?: string;
  archivedAt?: string;
  /** Private note written by the owner or manager when registering the resident. Never shown to residents or roommates. */
  notes?: string;
}

/* =====================================================================
 * Shared-store entities (prototype data layer)
 * Everything below lives in one StoreData snapshot so every role reads
 * and writes the same records. IDs come from lib/ids.ts.
 * ===================================================================== */

export interface StayRecord {
  id: string;
  residentId: string;
  tenantId?: string;
  propertyId: string;
  roomId: string;
  roomNo: string;
  bed: string;
  checkIn: string; // YYYY-MM-DD
  expectedCheckout?: string;
  actualCheckout?: string;
  status: 'active' | 'notice' | 'checked-out';
  rent: number;
  deposit: number;
  createdAt: string;
  /** Earlier beds this resident has occupied during the same stay. */
  previousBeds?: { roomNo: string; bed: string; until: string }[];
}

export interface PaymentRecord {
  id: string;
  residentId: string;
  propertyId: string;
  tenantId?: string;
  period: string; // YYYY-MM
  amount: number;
  dueDate: string; // YYYY-MM-DD
  paidAmount: number;
  paidDate?: string;
  status: 'pending' | 'partial' | 'paid' | 'overdue' | 'waived';
  note?: string;
  receiptId?: string;
  recordedBy?: string;
  /** Always true in this prototype: no real payment processing exists. */
  demo: true;
}

export type DocumentCategory = 'id-proof' | 'agreement' | 'receipt' | 'supporting' | 'attachment' | 'evidence';
export type DocumentVerification = 'pending' | 'verified' | 'rejected' | 'correction-requested';
/** Metadata only. File bytes belong in IndexedDB (added in the documents phase) and are referenced by fileRef. */
export interface DocumentRecord {
  id: string;
  category: DocumentCategory;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  fileRef?: string;
  propertyId?: string;
  residentId?: string;
  uploadedBy: string; // account id
  uploadedByRole: UserRole;
  uploadedAt: string;
  verification: DocumentVerification;
  verificationNote?: string;
  /** Already-masked identifier, for example "XXXX XXXX 4821". Never store a full ID number. */
  maskedId?: string;
  demo?: boolean;
  archived?: boolean;
}

export type ConversationKind = 'owner-resident' | 'manager-resident' | 'owner-manager';
export interface Conversation {
  id: string;
  kind: ConversationKind;
  propertyId: string;
  participantIds: string[]; // account ids; only these may read or write
  createdAt: string;
  lastMessageAt: string;
}
export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  replyToId?: string;
  attachmentIds: string[]; // DocumentRecord ids
  createdAt: string;
  readBy: string[]; // account ids that have read it (sender included)
}

export type NotificationType =
  | 'message' | 'document' | 'complaint' | 'visit' | 'checkout' | 'rent'
  | 'enquiry' | 'moderation' | 'roommate-change' | 'registration' | 'bed-offer' | 'mess' | 'system';
export interface Notification {
  id: string;
  recipientId: string; // account id
  type: NotificationType;
  title: string;
  body: string;
  refType?: string;
  refId?: string;
  href?: string;
  createdAt: string;
  read: boolean;
  readAt?: string;
}

export interface Technician {
  id: string;
  ownerId: string;
  name: string;
  skill: string;
  phone: string;
  availability: 'available' | 'busy' | 'off-duty';
  propertyIds: string[];
  active: boolean;
  /** Removed staff are hidden, never erased: complaint history keeps their name. */
  removedAt?: string;
  removedBy?: string;
}

export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export interface CheckoutRequest {
  id: string;
  residentId: string;
  stayId?: string;
  propertyId: string;
  tenantId?: string;
  reason: string;
  proposedDate: string;
  status: RequestStatus;
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
  createdAt: string;
}
export interface RoommateChangeRequest {
  id: string;
  residentId: string;
  propertyId: string;
  tenantId?: string;
  reason: string;
  preferredRoomId?: string;
  preferredBed?: string;
  status: RequestStatus;
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
  createdAt: string;
}

export type ReportStatus = 'pending' | 'under-review' | 'info-requested' | 'closed' | 'actioned';
export interface ListingReport {
  id: string;
  propertyId: string;
  reporterId: string; // account id (admins see only a masked reference in the UI)
  category: string;
  description: string;
  evidenceDocumentIds: string[];
  status: ReportStatus;
  adminNotes?: string;
  /** Messages between the admin and the reporter (information requests, replies, the closing note). */
  thread?: ReportMessage[];
  /** Added by the read model for admins: a stable, non-reversible reference. The admin UI shows this, never the account. */
  reporterRef?: string;
  createdAt: string;
  updatedAt: string;
}
export interface ReportMessage { at: string; from: 'admin' | 'reporter'; text: string }
export type ModerationActionType = 'review' | 'request-info' | 'close' | 'suspend' | 'remove' | 'restore';
export interface ModerationAction {
  id: string;
  reportId?: string;
  propertyId: string;
  adminId: string;
  action: ModerationActionType;
  reason: string;
  at: string;
}

/** Audit entry for an account change (suspend, reactivate, remove). Written by the store, never by a page. */
export interface AccountAction {
  id: string;
  accountId: string;
  actorId: string;
  actorRole: UserRole;
  action: 'suspend' | 'reactivate' | 'remove';
  reason: string;
  at: string;
}

export interface SearchHistoryEntry {
  id: string;
  tenantId: string;
  query: string;
  filters: Record<string, string>;
  at: string;
  /** True when the tenant pinned this search. Saved searches survive "clear history". */
  saved?: boolean;
  label?: string;
  /** How many listings matched when it was run. */
  resultCount?: number;
}

export interface ManagerRegistrationRequest {
  id: string;
  name: string;
  email: string;
  phone: string;
  ownerId: string;
  /** The owner email the manager typed when registering (kept so the owner can see who the request was meant for). */
  ownerEmail?: string;
  /** Password the manager chose. Prototype only: removed as soon as the owner decides. */
  password?: string;
  requestedPropertyIds: string[];
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
  accountId?: string;
}

/** The single shared source of truth for every dashboard. */
export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export interface MessMenu {
  propertyId: string;
  days: Record<DayKey, Partial<Record<MealSlot, string>>>;
  updatedAt: string;
  updatedBy: string;
  updatedByName: string;
}
export interface MessReview {
  id: string;
  propertyId: string;
  tenantId: string;
  residentId: string;
  /** Shown publicly: first name and last initial only. */
  authorName: string;
  taste: number;
  hygiene: number;
  quantity: number;
  comment: string;
  createdAt: string;
  updatedAt?: string;
}

export type BedOfferStatus = 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled';
export interface OfferRoommate { firstName: string; occupation: string; food: string; sleep: string; cleanliness: string }
/** A bed offered to a tenant. The bed is only allocated when the tenant confirms. */
export interface BedOffer {
  id: string;
  propertyId: string;
  propertyName: string;
  roomId: string;
  roomNo: string;
  bedLabel: string;
  tenantId: string;
  tenantName: string;
  offeredBy: string;
  offeredByName: string;
  rent: number;
  deposit: number;
  checkInDate: string;
  durationMonths: number;
  note?: string;
  /** Snapshot taken when the offer was made: how well the staff's ranking thought this bed fits, and who shares the room. */
  fitScore?: number;
  fitNotes: string[];
  roommates: OfferRoommate[];
  status: BedOfferStatus;
  createdAt: string;
  expiresAt: string;
  decidedAt?: string;
  declineReason?: string;
  residentId?: string;
  /** The enquiry this offer grew out of, when there is one. */
  enquiryId?: string;
  /** The tenant asked for changes. Staff answer by revising the offer (which clears this) or by messaging / calling the tenant. */
  changeRequest?: { note: string; at: string; resolvedAt?: string };
  revisedAt?: string;
}

export interface StoreData {
  schemaVersion: number;
  accounts: Account[];
  properties: Property[];
  enquiries: Enquiry[];
  complaints: Complaint[];
  reviews: Review[];
  rooms: Room[];
  residents: Resident[];
  stays: StayRecord[];
  payments: PaymentRecord[];
  documents: DocumentRecord[];
  conversations: Conversation[];
  messages: Message[];
  notifications: Notification[];
  technicians: Technician[];
  checkoutRequests: CheckoutRequest[];
  roommateChangeRequests: RoommateChangeRequest[];
  listingReports: ListingReport[];
  moderationActions: ModerationAction[];
  accountActions: AccountAction[];
  searchHistory: SearchHistoryEntry[];
  managerRegistrations: ManagerRegistrationRequest[];
  messMenus: MessMenu[];
  messReviews: MessReview[];
  bedOffers: BedOffer[];
}
