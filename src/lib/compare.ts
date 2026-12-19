import type { Property, TenantProfile } from '@/types';
import { calculateRoomMatch } from '@/lib/matchingEngine';

export const MAX_COMPARE = 5;

export interface Metric { key: string; label: string; better: 'higher' | 'lower' | 'yes' }
/** The criteria that decide "most suitable". A property wins one only when it is strictly best and the values actually differ. */
export const METRICS: Metric[] = [
  { key: 'match', label: 'Match score', better: 'higher' },
  { key: 'rent', label: 'Monthly rent', better: 'lower' },
  { key: 'deposit', label: 'Security deposit', better: 'lower' },
  { key: 'distance', label: 'Distance', better: 'lower' },
  { key: 'beds', label: 'Beds available', better: 'higher' },
  { key: 'amenities', label: 'Amenities', better: 'higher' },
  { key: 'rating', label: 'Owner rating', better: 'higher' },
  { key: 'meals', label: 'Meals included', better: 'yes' },
  { key: 'verified', label: 'Verified listing', better: 'yes' },
];

export interface Scored {
  property: Property;
  match: ReturnType<typeof calculateRoomMatch>;
  values: Record<string, number>;
  wins: string[];           // metric keys where this property is strictly best
  differing: number;        // how many metrics actually differ across the compared set
  suitability: number;      // 0-100: 70% match score + 30% share of won criteria
}

function distanceFor(p: Property, t: TenantProfile): number {
  const l = p.distanceLandmarks.find((x) => t.collegeOrWorkplace && x.landmark.toLowerCase().includes(t.collegeOrWorkplace.toLowerCase())) || p.distanceLandmarks[0];
  return l?.distanceKm ?? 2;
}

export function scoreProperties(list: Property[], tenant: TenantProfile): Scored[] {
  const rows = list.map((p) => {
    const match = calculateRoomMatch(p, tenant);
    const values: Record<string, number> = {
      match: match.totalScore, rent: p.monthlyRent, deposit: p.securityDeposit, distance: distanceFor(p, tenant), beds: p.availableBeds,
      amenities: p.amenities.length, rating: p.ownerRating ?? 0, meals: p.mealsIncluded ? 1 : 0, verified: p.verified ? 1 : 0,
    };
    return { property: p, match, values, wins: [] as string[], differing: 0, suitability: 0 };
  });
  let differing = 0;
  for (const m of METRICS) {
    const vs = rows.map((r) => r.values[m.key]);
    const best = m.better === 'lower' ? Math.min(...vs) : Math.max(...vs);
    if (new Set(vs).size < 2) continue;
    differing++;
    for (const r of rows) if (r.values[m.key] === best) r.wins.push(m.key);
  }
  for (const r of rows) { r.differing = differing; r.suitability = Math.round(0.7 * r.match.totalScore + 0.3 * (differing ? (r.wins.length / differing) * 100 : 0)); }
  return rows;
}

export type SortKey = 'suitable' | 'wins' | 'rent' | 'distance' | 'rating' | 'beds';
export const SORTS: { key: SortKey; label: string }[] = [
  { key: 'suitable', label: 'Most suitable' }, { key: 'wins', label: 'Most criteria won' }, { key: 'rent', label: 'Lowest rent' },
  { key: 'distance', label: 'Closest' }, { key: 'rating', label: 'Best rated' }, { key: 'beds', label: 'Most beds free' },
];

export function sortScored(rows: Scored[], by: SortKey): Scored[] {
  const tie = (a: Scored, b: Scored) => b.suitability - a.suitability || a.property.name.localeCompare(b.property.name);
  const cmp: Record<SortKey, (a: Scored, b: Scored) => number> = {
    suitable: tie, wins: (a, b) => b.wins.length - a.wins.length || tie(a, b),
    rent: (a, b) => a.values.rent - b.values.rent || tie(a, b), distance: (a, b) => a.values.distance - b.values.distance || tie(a, b),
    rating: (a, b) => b.values.rating - a.values.rating || tie(a, b), beds: (a, b) => b.values.beds - a.values.beds || tie(a, b),
  };
  return rows.slice().sort(cmp[by]);
}

/** Add to a compare list with the shared limit. Returns the new list and whether it changed. */
export function addToCompare(ids: string[], id: string): { ids: string[]; added: boolean; full: boolean } {
  if (ids.includes(id)) return { ids, added: false, full: false };
  if (ids.length >= MAX_COMPARE) return { ids, added: false, full: true };
  return { ids: [...ids, id], added: true, full: false };
}
