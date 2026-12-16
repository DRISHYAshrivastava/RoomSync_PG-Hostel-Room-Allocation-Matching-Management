import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { Bed, Resident, Room, RoommateProfile, TenantProfile } from '@/types';
import { scoreCandidateForBed, suggestAssignments, rankAllBeds } from '@/lib/allocationEngine';
import { INITIAL_TENANT_PROFILE } from '@/data/mockData';

const cand = (o: Partial<RoommateProfile> = {}): RoommateProfile => ({
  id: 'c1', name: 'Cand', age: 22, gender: 'male', occupation: 'Student', collegeOrWorkplace: 'X', location: 'Pune', budgetMonthly: 9000, photoUrl: '', bio: '',
  foodPreference: 'vegetarian', sleepSchedule: 'early-sleeper', cleanliness: 'very-particular', noiseTolerance: 'quiet', smokingPreference: 'non-smoking',
  socialHabit: 'balanced', sharingPreference: 'double', ...o,
} as RoommateProfile);
const bed = (label: string): Bed => ({ label, status: 'vacant' } as Bed);
const room = (id: string, n = 2): Room => ({ id, propertyId: 'p', roomNo: id, beds: Array.from({ length: n }, (_, i) => bed(String.fromCharCode(65 + i))) } as Room);
const mate = (o: Partial<TenantProfile> = {}): TenantProfile => ({ ...INITIAL_TENANT_PROFILE, id: 'm', name: 'Mate', foodPreference: 'vegetarian', sleepSchedule: 'early-sleeper', cleanliness: 'very-particular', noiseTolerance: 'quiet', socialHabit: 'balanced', smokingPreference: 'non-smoking', ...o });
const prop = { genderType: 'boys' as const, monthlyRent: 8000 };

describe('allocation engine', () => {
  test('scores against every roommate, not only the first', () => {
    const good = mate({ id: 'g', name: 'Good' }), bad = mate({ id: 'b', name: 'Bad', sleepSchedule: 'night-owl', cleanliness: 'flexible', noiseTolerance: 'social', foodPreference: 'non-vegetarian' });
    const r = room('R1', 3);
    const withGoodOnly = scoreCandidateForBed(cand(), r, r.beds[2], [good], prop);
    const withBoth = scoreCandidateForBed(cand(), r, r.beds[2], [good, bad], prop);
    assert.equal(withBoth.perRoommate.length, 2);
    assert.ok(withBoth.total < withGoodOnly.total, 'a clashing second roommate must lower the score');
  });
  test('gender policy and very low budget are hard blockers', () => {
    const r = room('R1');
    assert.equal(scoreCandidateForBed(cand({ gender: 'female' }), r, r.beds[0], [], prop).eligible, false);
    assert.equal(scoreCandidateForBed(cand({ budgetMonthly: 4000 }), r, r.beds[0], [], prop).eligible, false);
    assert.equal(scoreCandidateForBed(cand(), r, r.beds[0], [], prop).eligible, true);
  });
  test('plan never uses a candidate or a bed twice and skips blocked candidates', () => {
    const rooms = [room('R1'), room('R2')];
    const slots = rooms.flatMap((r) => r.beds.map((b) => ({ room: r, bed: b })));
    const cands = [cand({ id: 'a' }), cand({ id: 'b' }), cand({ id: 'g', gender: 'female' })];
    const plan = suggestAssignments(slots, cands, [] as Resident[], prop, 40);
    assert.equal(new Set(plan.map((p) => p.candidate.id)).size, plan.length);
    assert.equal(new Set(plan.map((p) => p.roomId + p.bedLabel)).size, plan.length);
    assert.ok(!plan.some((p) => p.candidate.id === 'g'));
    assert.equal(plan.length, 2);
  });
  test('ranking puts eligible candidates first', () => {
    const r = room('R1');
    const out = rankAllBeds([{ room: r, bed: r.beds[0] }], [cand({ id: 'x', gender: 'female' }), cand({ id: 'y' })], [], prop);
    assert.equal(out[0].ranked[0].candidate.id, 'y');
  });
});
