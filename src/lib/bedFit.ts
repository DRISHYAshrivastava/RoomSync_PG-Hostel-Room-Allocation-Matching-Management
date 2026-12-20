import type { Account, Bed, MatchProfile, Property, Resident, RoommateProfile, Room, TenantProfile } from '@/types';
import { scoreCandidateForBed, currentRoommates, type AllocationScore } from '@/lib/allocationEngine';
import { residentToTenant } from '@/data/demoData';

/** Lifestyle saved from a tenant's match quiz, in the shape the quiz page already stores it. */
export function matchProfileFrom(t: Pick<TenantProfile, 'gender' | 'age' | 'collegeOrWorkplace' | 'budgetMax' | 'foodPreference' | 'sleepSchedule' | 'cleanliness' | 'noiseTolerance' | 'smokingPreference' | 'socialHabit' | 'sharingPreference'> & { occupation?: string }): MatchProfile {
  return {
    gender: t.gender, age: t.age, occupation: t.occupation, collegeOrWorkplace: t.collegeOrWorkplace, budgetMonthly: t.budgetMax,
    foodPreference: t.foodPreference, sleepSchedule: t.sleepSchedule, cleanliness: t.cleanliness, noiseTolerance: t.noiseTolerance,
    smokingPreference: t.smokingPreference, socialHabit: t.socialHabit, sharingPreference: t.sharingPreference,
  };
}

/** A tenant account as a candidate for the existing allocation engine. Null when the tenant never filled the match quiz. */
export function candidateFromAccount(a: Pick<Account, 'id' | 'name' | 'matchProfile'>): RoommateProfile | null {
  const m = a.matchProfile;
  if (!m) return null;
  return {
    id: a.id, name: a.name, age: m.age ?? 22, gender: m.gender, occupation: m.occupation ?? 'Student', collegeOrWorkplace: m.collegeOrWorkplace ?? '',
    location: '', budgetMonthly: m.budgetMonthly, photoUrl: '', bio: '', foodPreference: m.foodPreference, sleepSchedule: m.sleepSchedule,
    cleanliness: m.cleanliness, noiseTolerance: m.noiseTolerance, smokingPreference: m.smokingPreference, socialHabit: m.socialHabit, sharingPreference: m.sharingPreference,
  };
}

export function fitForBed(candidate: RoommateProfile | null, room: Room, bed: Bed, residents: Resident[], property: Pick<Property, 'genderType' | 'monthlyRent'>, rent?: number): AllocationScore | null {
  if (!candidate) return null;
  const tenants = currentRoommates(residents, room.id).map(residentToTenant);
  return scoreCandidateForBed(candidate, room, bed, tenants, property, rent);
}

export interface BedChoice {
  room: Room; bed: Bed; roommates: Resident[];
  /** Null when the tenant has no match profile, so no honest score can be given. */
  score: AllocationScore | null;
  state: 'free' | 'held';
}

/** Every vacant (or held) bed of a property with the tenant's fit for each, best fit first. */
export function bedChoices(property: Property, rooms: Room[], residents: Resident[], candidate: RoommateProfile | null): BedChoice[] {
  const out: BedChoice[] = [];
  for (const room of rooms) {
    if (room.propertyId !== property.id || room.archived) continue;
    const roommates = currentRoommates(residents, room.id);
    for (const bed of room.beds) {
      if (bed.archived || (bed.status !== 'vacant' && bed.status !== 'held')) continue;
      out.push({ room, bed, roommates, score: fitForBed(candidate, room, bed, residents, property), state: bed.status === 'held' ? 'held' : 'free' });
    }
  }
  const rank = (c: BedChoice) => (c.state === 'held' ? -2 : c.score ? (c.score.eligible ? c.score.total : -1) : 50 - c.roommates.length);
  return out.sort((a, b) => rank(b) - rank(a) || a.room.roomNo.localeCompare(b.room.roomNo, undefined, { numeric: true }) || a.bed.label.localeCompare(b.bed.label));
}

export const fitLabel = (score: number) => (score >= 80 ? 'Excellent fit' : score >= 65 ? 'Good fit' : score >= 50 ? 'Fair fit' : 'Weak fit');
