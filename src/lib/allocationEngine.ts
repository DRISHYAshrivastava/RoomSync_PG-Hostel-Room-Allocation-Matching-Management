import type { Bed, Property, Resident, RoommateProfile, Room, SharingType, TenantProfile } from '@/types';
import { calculateRoommateMatch } from '@/lib/matchingEngine';
import { residentToTenant } from '@/data/demoData';
import { INITIAL_TENANT_PROFILE } from '@/data/mockData';

/**
 * Smart roommate allocation (rule-based weighted scoring; no external AI).
 * A candidate is scored against EVERY current roommate of a bed's room (not only the first one),
 * then combined with budget fit and sharing-type fit. Hard blockers make a pairing ineligible.
 */

export interface FactorBreakdown { sleep: number; cleanliness: number; food: number; noise: number; social: number; smoking: number }
export interface RoommateScore { name: string; total: number }
export interface AllocationScore {
  candidateId: string;
  total: number;            // 0-100 final score
  lifestyle: number;        // 0-100 compatibility with the roommates (60% average + 40% worst pair)
  budgetFit: number;        // 0-100
  sharingFit: number;       // 0-100
  factors: FactorBreakdown; // each 0-100 (average over roommates)
  perRoommate: RoommateScore[];
  pros: string[];
  concerns: string[];
  blockers: string[];
  eligible: boolean;
}

const MAX = { sleep: 20, cleanliness: 20, food: 15, noise: 15, social: 15, smoking: 5 } as const;
const CAPACITY_LABEL: Record<SharingType, number | null> = { single: 1, double: 2, triple: 3, four: 4, any: null };
const clamp = (n: number) => Math.max(0, Math.min(100, n));
const uniq = (xs: string[]) => [...new Set(xs)];

export function candidateToTenant(c: RoommateProfile): TenantProfile {
  return {
    ...INITIAL_TENANT_PROFILE, id: c.id, name: c.name, budgetMin: Math.max(0, c.budgetMonthly - 1500), budgetMax: c.budgetMonthly + 500,
    foodPreference: c.foodPreference, sleepSchedule: c.sleepSchedule, cleanliness: c.cleanliness,
    noiseTolerance: c.noiseTolerance, socialHabit: c.socialHabit, smokingPreference: c.smokingPreference,
  };
}

/** Residents who currently occupy beds of a room (notice-period residents still sleep there). */
export function currentRoommates(residents: Resident[], roomId: string): Resident[] {
  return residents.filter((r) => r.roomId === roomId && r.status !== 'checked-out' && !r.archivedAt);
}

export function budgetFit(budget: number, rent: number): { score: number; note?: string; blocker?: string } {
  if (!(budget > 0) || !(rent > 0)) return { score: 70 };
  const ratio = budget / rent;
  if (ratio >= 1) return { score: 100 };
  if (ratio >= 0.9) return { score: 80, note: `Budget is ${Math.round((1 - ratio) * 100)}% under the ₹${rent.toLocaleString('en-IN')} rent` };
  if (ratio >= 0.8) return { score: 55, note: `Budget is ${Math.round((1 - ratio) * 100)}% under the ₹${rent.toLocaleString('en-IN')} rent` };
  return { score: 0, blocker: `Budget ₹${budget.toLocaleString('en-IN')} is far below the ₹${rent.toLocaleString('en-IN')} rent` };
}

export function sharingFit(pref: SharingType, capacity: number): { score: number; note?: string } {
  const want = CAPACITY_LABEL[pref];
  if (want === null || want === undefined) return { score: 100 };
  if (want === capacity) return { score: 100 };
  const gap = Math.abs(want - capacity);
  return { score: gap === 1 ? 60 : 30, note: `Prefers ${pref} sharing, this room has ${capacity} bed${capacity === 1 ? '' : 's'}` };
}

export function scoreCandidateForBed(
  candidate: RoommateProfile, room: Room, _bed: Bed, roommates: TenantProfile[], property?: Pick<Property, 'genderType' | 'monthlyRent'>,
  rentOverride?: number,
): AllocationScore {
  const pros: string[] = [], concerns: string[] = [], blockers: string[] = [];

  // Hard eligibility: gender policy of the property.
  if (property?.genderType === 'boys' && candidate.gender !== 'male') blockers.push('Property is boys-only');
  if (property?.genderType === 'girls' && candidate.gender !== 'female') blockers.push('Property is girls-only');

  const sums = { sleep: 0, cleanliness: 0, food: 0, noise: 0, social: 0, smoking: 0 };
  const perRoommate: RoommateScore[] = [];
  const lifestyleParts: number[] = [];
  const pairs = roommates.map((rm) => calculateRoommateMatch(candidate, rm));
  pairs.forEach((s, i) => {
    // Pair score ignores the budget factor (handled separately against the room rent) and is rescaled to 100.
    const raw = s.totalScore - s.budgetScore;
    const pair = clamp((raw / 90) * 100);
    lifestyleParts.push(pair);
    perRoommate.push({ name: roommates[i].name, total: Math.round(pair) });
    sums.sleep += s.sleepScore / MAX.sleep; sums.cleanliness += s.cleanlinessScore / MAX.cleanliness;
    sums.food += s.foodScore / MAX.food; sums.noise += s.noiseScore / MAX.noise;
    sums.social += s.socialScore / MAX.social; sums.smoking += s.smokingScore / MAX.smoking;
    pros.push(...s.pros.slice(0, 2)); concerns.push(...s.concerns);
  });
  const n = pairs.length;
  const factors: FactorBreakdown = n
    ? { sleep: clamp(sums.sleep / n * 100), cleanliness: clamp(sums.cleanliness / n * 100), food: clamp(sums.food / n * 100), noise: clamp(sums.noise / n * 100), social: clamp(sums.social / n * 100), smoking: clamp(sums.smoking / n * 100) }
    : { sleep: 100, cleanliness: 100, food: 100, noise: 100, social: 100, smoking: 100 };

  let lifestyle = n ? 0.6 * (lifestyleParts.reduce((a, b) => a + b, 0) / n) + 0.4 * Math.min(...lifestyleParts) : 75;
  if (!n) pros.push('Empty room: no roommate conflicts');
  // Smoking: a candidate with no preference joining a room with a non-smoker is a soft risk.
  if (candidate.smokingPreference !== 'non-smoking' && roommates.some((r) => r.smokingPreference === 'non-smoking')) {
    concerns.push('Candidate has no non-smoking commitment; a roommate wants a smoke-free room'); lifestyle = clamp(lifestyle - 8);
  }
  const worst = n ? Math.min(...lifestyleParts) : 100;
  if (n > 1 && worst < 55) concerns.push(`Weak fit with ${perRoommate.slice().sort((a, b) => a.total - b.total)[0].name}`);

  const rent = rentOverride ?? property?.monthlyRent ?? 0;
  const b = budgetFit(candidate.budgetMonthly, rent);
  if (b.blocker) blockers.push(b.blocker); else if (b.note) concerns.push(b.note); else if (rent > 0 && b.score === 100) pros.push('Budget covers the room rent');
  const sf = sharingFit(candidate.sharingPreference, room.beds.filter((x) => !x.archived).length);
  if (sf.note) concerns.push(sf.note); else if (CAPACITY_LABEL[candidate.sharingPreference] !== null) pros.push('Room size matches sharing preference');

  const total = Math.round(clamp(lifestyle * 0.75 + b.score * 0.15 + sf.score * 0.10));
  return {
    candidateId: candidate.id, total, lifestyle: Math.round(lifestyle), budgetFit: b.score, sharingFit: sf.score,
    factors: Object.fromEntries(Object.entries(factors).map(([k, v]) => [k, Math.round(v)])) as unknown as FactorBreakdown,
    perRoommate, pros: uniq(pros).slice(0, 4), concerns: uniq(concerns).slice(0, 4), blockers, eligible: blockers.length === 0,
  };
}

export interface BedSlot { room: Room; bed: Bed }
export interface BedRanking { slot: BedSlot; roommates: Resident[]; ranked: { candidate: RoommateProfile; score: AllocationScore }[] }

/** Rank every candidate for every vacant bed (blocked candidates kept, flagged ineligible, sorted last). */
export function rankAllBeds(slots: BedSlot[], candidates: RoommateProfile[], residents: Resident[], property?: Pick<Property, 'genderType' | 'monthlyRent'>): BedRanking[] {
  return slots.map((slot) => {
    const roomies = currentRoommates(residents, slot.room.id);
    const tenants = roomies.map(residentToTenant);
    const ranked = candidates
      .map((candidate) => ({ candidate, score: scoreCandidateForBed(candidate, slot.room, slot.bed, tenants, property) }))
      .sort((a, b) => Number(b.score.eligible) - Number(a.score.eligible) || b.score.total - a.score.total);
    return { slot, roommates: roomies, ranked };
  });
}

export interface PlanRow { roomId: string; bedLabel: string; roomNo: string; candidate: RoommateProfile; score: AllocationScore }

/**
 * Greedy global best-fit plan: repeatedly take the best eligible (candidate, bed) pair at or above minScore,
 * then re-score the other beds of that room with the tentative roommate in place. Each candidate and bed is used once.
 */
export function suggestAssignments(slots: BedSlot[], candidates: RoommateProfile[], residents: Resident[], property?: Pick<Property, 'genderType' | 'monthlyRent'>, minScore = 60): PlanRow[] {
  const plan: PlanRow[] = [];
  const pool = new Map(candidates.map((c) => [c.id, c]));
  const free = slots.slice();
  const tentative = new Map<string, TenantProfile[]>(); // roomId -> tentative roommates
  const tenantsFor = (roomId: string) => [...currentRoommates(residents, roomId).map(residentToTenant), ...(tentative.get(roomId) ?? [])];
  while (pool.size && free.length) {
    let best: { si: number; c: RoommateProfile; s: AllocationScore } | null = null;
    free.forEach((slot, si) => {
      const tenants = tenantsFor(slot.room.id);
      for (const c of pool.values()) {
        const s = scoreCandidateForBed(c, slot.room, slot.bed, tenants, property);
        if (s.eligible && s.total >= minScore && (!best || s.total > best.s.total)) best = { si, c, s };
      }
    });
    if (!best) break;
    const pick = best as { si: number; c: RoommateProfile; s: AllocationScore };
    const slot = free.splice(pick.si, 1)[0];
    pool.delete(pick.c.id);
    tentative.set(slot.room.id, [...(tentative.get(slot.room.id) ?? []), candidateToTenant(pick.c)]);
    plan.push({ roomId: slot.room.id, bedLabel: slot.bed.label, roomNo: slot.room.roomNo, candidate: pick.c, score: pick.s });
  }
  return plan;
}

export function scoreLabel(total: number): { label: string; tone: 'great' | 'good' | 'fair' | 'poor' } {
  if (total >= 85) return { label: 'Excellent fit', tone: 'great' };
  if (total >= 70) return { label: 'Good fit', tone: 'good' };
  if (total >= 55) return { label: 'Fair fit', tone: 'fair' };
  return { label: 'Weak fit', tone: 'poor' };
}
