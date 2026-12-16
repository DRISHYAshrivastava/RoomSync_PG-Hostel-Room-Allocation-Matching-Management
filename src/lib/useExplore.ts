import { useMemo } from 'react';
import type { Property, TenantProfile } from '@/types';

/** Only PGs within budget, open to the tenant's gender and offering their sharing type. */
export function useExplore(list: Property[], me: TenantProfile, keep: string[] = []) {
  return useMemo(() => list.filter((p) => keep.includes(p.id) || (
    p.monthlyRent <= me.budgetMax
    && (p.genderType === 'co-ed' || p.genderType === (me.gender === 'male' ? 'boys' : me.gender === 'female' ? 'girls' : 'co-ed'))
    && (me.sharingPreference === 'any' || p.roomTypes.includes(me.sharingPreference))
  )), [list, me, keep]);
}
