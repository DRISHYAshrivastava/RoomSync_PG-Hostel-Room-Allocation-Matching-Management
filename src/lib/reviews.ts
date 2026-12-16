import type { Review } from '@/types';

export interface ReviewStats { count: number; rating: number; cleanliness: number; food: number; safety: number; anonymous: number }
const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0);

/** Averages come only from the real (non-archived) review records passed in. Nothing is hard-coded. */
export function reviewStats(reviews: Review[]): ReviewStats {
  const live = reviews.filter((r) => !r.archived);
  return {
    count: live.length, rating: avg(live.map((r) => r.rating)), cleanliness: avg(live.map((r) => r.cleanliness)),
    food: avg(live.map((r) => r.food)), safety: avg(live.map((r) => r.safety)), anonymous: live.filter((r) => r.anonymous).length,
  };
}
