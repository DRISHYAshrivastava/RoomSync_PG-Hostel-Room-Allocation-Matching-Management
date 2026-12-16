import {
  Account, Complaint, Review, Room, Resident, Property, RoommateProfile, TenantProfile,
} from '@/types';
import { INITIAL_PROPERTIES, INITIAL_TENANT_PROFILE } from '@/data/mockData';
import { demoPhone } from '@/lib/phone';

export const SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=600&q=70',
  'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=70',
  'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=600&q=70',
  'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=600&q=70',
];

export const DEMO_PASSWORD = '123';

export const INITIAL_ACCOUNTS: Account[] = [
  { id: 'tenant-demo', email: 'tenant@roomsync.com', password: '123', name: 'Demo Tenant', role: 'tenant', phone: '+91 98765 43210', status: 'active' },
  { id: 'owner-rajesh', email: 'owner@roomsync.com', password: '123', name: 'Demo Owner', role: 'owner', phone: '+91 98140 11223', status: 'active' },
  { id: 'mgr-1', email: 'manager@roomsync.com', password: '123', name: 'Demo Manager', role: 'manager', phone: '+91 90000 21001', ownerId: 'owner-rajesh', propertyIds: ['prop-1'], status: 'active' },
  { id: 'mgr-2', email: 'manager2@roomsync.com', password: '123', name: 'Demo Manager 2', role: 'manager', phone: '+91 90000 21002', ownerId: 'owner-rajesh', propertyIds: ['prop-2'], status: 'active' },
  { id: 'admin-1', email: 'admin@roomsync.com', password: '123', name: 'Demo Admin', role: 'admin', phone: '+91 90000 00001', status: 'active' },
  { id: 'owner-manpreet', email: 'owner2@roomsync.com', password: '123', name: 'Manpreet Singh', role: 'owner', phone: '+91 90000 41001', status: 'active' },
  { id: 'owner-sunita', email: 'owner3@roomsync.com', password: '123', name: 'Sunita Mehra', role: 'owner', phone: '+91 90000 41002', status: 'active' },
  { id: 'owner-harpreet', email: 'owner4@roomsync.com', password: '123', name: 'Harpreet Singh', role: 'owner', phone: '+91 90000 41003', status: 'active' },
  { id: 'owner-gurpreet', email: 'owner5@roomsync.com', password: '123', name: 'Gurpreet Singh', role: 'owner', phone: '+91 90000 41004', status: 'active' },
  { id: 'owner-balwinder', email: 'owner6@roomsync.com', password: '123', name: 'Balwinder Dhillon', role: 'owner', phone: '+91 90000 41005', status: 'active' },
  { id: 'mgr-3', email: 'manager3@roomsync.com', password: '123', name: 'Demo Manager 3', role: 'manager', phone: '+91 90000 21003', ownerId: 'owner-manpreet', propertyIds: ['prop-3'], status: 'active' },
];

const BOYS = ['Aarav Khanna', 'Vihaan Arora', 'Ishaan Kapoor', 'Arjun Reddy', 'Rohit Yadav', 'Dev Malik', 'Kabir Anand', 'Yash Chopra', 'Nikhil Bedi', 'Samar Gill'];
const GIRLS = ['Kavya Menon', 'Riya Sethi', 'Neha Bansal', 'Sneha Iyer', 'Meera Pillai', 'Tanvi Joshi', 'Diya Walia', 'Aisha Khan', 'Simran Kaur', 'Naina Thakur'];
const SLEEP = ['early-sleeper', 'night-owl', 'flexible', 'early-sleeper'] as const;
const FOOD = ['vegetarian', 'non-vegetarian', 'vegetarian', 'no-preference'] as const;
const CLEAN = ['very-particular', 'moderately-particular', 'flexible', 'very-particular'] as const;
const NOISE = ['quiet', 'moderate', 'social', 'quiet'] as const;
const SOCIAL = ['introverted', 'balanced', 'extroverted', 'balanced'] as const;
const PER: Record<string, number> = { single: 1, double: 2, triple: 3, four: 4, any: 2 };

export function buildRoomsFor(p: Property, propIndex = 0): { rooms: Room[]; residents: Resident[] } {
  const per = PER[p.roomTypes[0]] || 2;
  const nRooms = Math.ceil(p.totalBeds / per);
  const rooms: Room[] = [];
  const residents: Resident[] = [];
  let bedCount = 0;
  const occupiedLimit = p.totalBeds - p.availableBeds;
  for (let i = 0; i < nRooms; i++) {
    const roomNo = `${Math.floor(i / 4) + 1}0${(i % 4) + 1}`;
    const roomId = `${p.id}-r${roomNo}`;
    const beds = [];
    for (let b = 0; b < per && bedCount < p.totalBeds; b++, bedCount++) {
      const label = String.fromCharCode(65 + b);
      if (bedCount < occupiedLimit) {
        const k = bedCount;
        const pool = p.genderType === 'girls' || (p.genderType === 'co-ed' && k % 2) ? GIRLS : BOYS;
        const rent = p.monthlyRent;
        const mode = k % 4;
        const rid = `res-${p.id}-${k}`;
        residents.push({
          id: rid, propertyId: p.id, name: pool[(k + propIndex * 3) % pool.length],
          phone: demoPhone(rid), occupation: k % 3 === 0 ? 'Working professional' : 'Student',
          institution: k % 3 === 0 ? 'Tech Park Chandigarh' : 'Panjab University',
          roomId, roomNo, bed: label, rent,
          paid: mode === 1 ? Math.round(rent * 0.4) : mode === 3 ? 0 : rent,
          proof: mode === 1 ? 'uploaded' : mode === 3 ? 'none' : 'verified',
          docs: { agreement: true, idProof: k % 5 !== 2, deposit: true, emergency: k % 7 !== 3 },
          foodPreference: FOOD[(k + propIndex) % 4], sleepSchedule: SLEEP[(k + propIndex) % 4],
          cleanliness: CLEAN[k % 4], noiseTolerance: NOISE[(k + propIndex) % 4],
          socialHabit: SOCIAL[k % 4], smokingPreference: 'non-smoking',
        });
        beds.push({ label, status: (k % 9 === 4 ? 'notice' : 'occupied') as 'notice' | 'occupied', residentId: rid });
      } else {
        beds.push({ label, status: 'vacant' as const });
      }
    }
    rooms.push({ id: roomId, propertyId: p.id, roomNo, beds });
  }
  return { rooms, residents };
}

export function buildAllRooms() {
  const rooms: Room[] = [];
  const residents: Resident[] = [];
  INITIAL_PROPERTIES.forEach((p, i) => {
    const r = buildRoomsFor(p, i);
    // Demo tenant lives in prop-1 (first occupied bed): partial rent, no proof yet
    if (p.id === 'prop-1') {
      const first = r.residents[1];
      Object.assign(first, {
        name: 'Demo Tenant', tenantId: 'tenant-demo', phone: '+91 98765 43210', occupation: 'Student',
        institution: 'Panjab University (PU)', paid: 4000, proof: 'none',
        foodPreference: 'vegetarian', sleepSchedule: 'early-sleeper', cleanliness: 'very-particular',
        noiseTolerance: 'quiet', socialHabit: 'balanced',
        docs: { agreement: true, idProof: false, deposit: true, emergency: true },
      });
    }
    rooms.push(...r.rooms);
    residents.push(...r.residents);
  });
  return { rooms, residents };
}

const BASE = new Date('2026-12-10T10:00:00Z').getTime();
const d = (daysAgo: number) => new Date(BASE - daysAgo * 86400000).toISOString();
const n = (id: string) => INITIAL_PROPERTIES.find((p) => p.id === id)?.name || id;

export const INITIAL_COMPLAINTS: Complaint[] = [
  { id: 'C-14', propertyId: 'prop-1', propertyName: n('prop-1'), tenantId: 'tenant-demo', residentName: 'Demo Tenant', category: 'Electrical', title: 'AC not cooling', description: 'The AC in my room has not been cooling properly since last week.', photos: [SAMPLE_PHOTOS[1]], priority: 'medium', status: 'assigned', assignedTo: 'Electrician (Ramesh)', createdAt: d(3), updates: [
    { at: d(3), by: 'Demo Tenant', note: 'Complaint raised' }, { at: d(2), by: 'Demo Manager', note: 'Assigned to electrician' }] },
  { id: 'C-12', propertyId: 'prop-1', propertyName: n('prop-1'), tenantId: 'res-prop-1-3', residentName: 'Resident (Room 202)', category: 'Plumbing', title: 'Geyser not working', description: 'Geyser on the second floor does not heat water.', photos: [], priority: 'high', status: 'in-progress', assignedTo: 'Plumber (Sunil)', createdAt: d(5), updates: [
    { at: d(5), by: 'Resident', note: 'Complaint raised' }, { at: d(4), by: 'Demo Manager', note: 'Assigned to plumber' }, { at: d(1), by: 'Demo Manager', note: 'Part ordered, repair tomorrow' }] },
  { id: 'C-09', propertyId: 'prop-1', propertyName: n('prop-1'), tenantId: 'res-prop-1-5', residentName: 'Resident (Room 301)', category: 'Internet', title: 'Wi-Fi down on 3rd floor', description: 'No internet since morning, router lights are red.', photos: [], priority: 'medium', status: 'open', createdAt: d(1), updates: [{ at: d(1), by: 'Resident', note: 'Complaint raised' }] },
  { id: 'C-07', propertyId: 'prop-2', propertyName: n('prop-2'), tenantId: 'res-prop-2-2', residentName: 'Resident (Room 103)', category: 'Plumbing', title: 'Water leakage in bathroom', description: 'Ceiling is leaking into the bathroom.', photos: [SAMPLE_PHOTOS[2]], priority: 'high', status: 'escalated', assignedTo: 'Plumber (Sunil)', createdAt: d(9), updates: [
    { at: d(9), by: 'Resident', note: 'Complaint raised' }, { at: d(6), by: 'Demo Manager 2', note: 'Not fixed after 2 visits' }, { at: d(2), by: 'Demo Owner', note: 'Escalated to owner' }] },
  { id: 'C-05', propertyId: 'prop-2', propertyName: n('prop-2'), tenantId: 'res-prop-2-4', residentName: 'Resident (Room 201)', category: 'Plumbing', title: 'Leaking tap', description: 'Washbasin tap keeps dripping.', photos: [], priority: 'low', status: 'resolved', assignedTo: 'Plumber (Sunil)', createdAt: d(7), updates: [
    { at: d(7), by: 'Resident', note: 'Complaint raised' }, { at: d(1), by: 'Demo Manager 2', note: 'Tap washer replaced. Waiting for resident to confirm.' }] },
  { id: 'C-03', propertyId: 'prop-3', propertyName: n('prop-3'), tenantId: 'res-prop-3-1', residentName: 'Resident (Room 101)', category: 'Internet', title: 'Wi-Fi speed very slow', description: 'Speed drops at night.', photos: [], priority: 'low', status: 'confirmed', assignedTo: 'Technician', createdAt: d(14), updates: [
    { at: d(14), by: 'Resident', note: 'Complaint raised' }, { at: d(10), by: 'Demo Manager 3', note: 'Router replaced' }, { at: d(9), by: 'Resident', note: 'Fix confirmed' }] },
  { id: 'C-16', propertyId: 'prop-5', propertyName: n('prop-5'), tenantId: 'res-prop-5-2', residentName: 'Resident (Room 102)', category: 'Food & Mess', title: 'Mess food quality dropped', description: 'Dinner quality has been poor for a week.', photos: [], priority: 'medium', status: 'open', createdAt: d(1), updates: [{ at: d(1), by: 'Resident', note: 'Complaint raised' }] },
];

export const INITIAL_REVIEWS: Review[] = [
  { id: 'rev-1', propertyId: 'prop-1', tenantId: 'res-prop-1-0', tenantName: 'Verified resident', rating: 5, cleanliness: 5, food: 4, safety: 5, text: 'Very clean rooms and strict quiet hours. Great for studying. The manager responds fast.', photos: [SAMPLE_PHOTOS[0]], createdAt: d(20) },
  { id: 'rev-2', propertyId: 'prop-1', tenantId: 'res-prop-1-4', tenantName: 'Verified resident', rating: 4, cleanliness: 4, food: 4, safety: 5, text: 'Good value. Wi-Fi sometimes drops on the top floor but gets fixed within a day.', photos: [], createdAt: d(35) },
  { id: 'rev-3', propertyId: 'prop-2', tenantId: 'res-prop-2-1', tenantName: 'Verified resident', rating: 3, cleanliness: 3, food: 3, safety: 4, text: 'Decent location. Plumbing issues take long to fix.', photos: [], createdAt: d(12) },
];

// helpers: map a Resident into the shapes the matching engine already understands
export function residentToRoommate(r: Resident): RoommateProfile {
  return {
    id: r.id, name: r.name, age: 22, gender: 'other', occupation: r.occupation, collegeOrWorkplace: r.institution,
    location: '', budgetMonthly: r.rent, photoUrl: '', bio: '', foodPreference: r.foodPreference,
    sleepSchedule: r.sleepSchedule, cleanliness: r.cleanliness, noiseTolerance: r.noiseTolerance,
    smokingPreference: r.smokingPreference, socialHabit: r.socialHabit, sharingPreference: 'double',
  };
}
export function residentToTenant(r: Resident): TenantProfile {
  return {
    ...INITIAL_TENANT_PROFILE, id: r.id, name: r.name, budgetMin: r.rent - 1500, budgetMax: r.rent + 500,
    foodPreference: r.foodPreference, sleepSchedule: r.sleepSchedule, cleanliness: r.cleanliness,
    noiseTolerance: r.noiseTolerance, socialHabit: r.socialHabit, smokingPreference: r.smokingPreference,
  };
}
