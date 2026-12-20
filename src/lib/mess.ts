import type { DayKey, MealSlot, MessMenu, MessReview, Property } from '@/types';

export const DAY_KEYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const DAY_LABEL: Record<DayKey, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
export const MEAL_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'snacks', 'dinner'];
export const MEAL_LABEL: Record<MealSlot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', snacks: 'Snacks', dinner: 'Dinner' };
export const DEFAULT_MEALS: MealSlot[] = ['breakfast', 'lunch', 'dinner'];

export const todayKey = (d = new Date()): DayKey => DAY_KEYS[(d.getDay() + 6) % 7];

export type FoodTone = 'veg' | 'nonveg' | 'both' | 'none';
export interface FoodBadge { label: string; tone: FoodTone; mess: boolean; detail: string }

/**
 * What a tenant should see about food at a property: whether a mess exists and what kind of food it serves.
 * "No food provided" is always shown explicitly so nobody assumes meals are included.
 */
export function foodBadge(p: Pick<Property, 'mealsIncluded' | 'foodOptions'>): FoodBadge {
  if (p.mealsIncluded) {
    if (p.foodOptions === 'vegetarian') return { label: 'Pure Veg Mess', tone: 'veg', mess: true, detail: 'Mess provided. Only vegetarian food is served.' };
    if (p.foodOptions === 'non-vegetarian') return { label: 'Non-Veg Mess', tone: 'nonveg', mess: true, detail: 'Mess provided. Non-vegetarian food is served.' };
    return { label: 'Veg & Non-Veg Mess', tone: 'both', mess: true, detail: 'Mess provided with both vegetarian and non-vegetarian food.' };
  }
  if (p.foodOptions === 'self-cooking') return { label: 'No mess · Self-cooking', tone: 'none', mess: false, detail: 'No food is provided. Residents can cook for themselves.' };
  return { label: 'No food provided', tone: 'none', mess: false, detail: 'This property has no mess. Residents arrange their own food.' };
}

export const FOOD_TONE_CLASS: Record<FoodTone, string> = {
  veg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  nonveg: 'bg-rose-100 text-rose-800 border-rose-200',
  both: 'bg-amber-100 text-amber-900 border-amber-200',
  none: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const emptyMenu = (propertyId: string, by = 'system', byName = 'System'): MessMenu => ({
  // Placeholder only: saving always stamps the real time.
  propertyId, updatedAt: '1970-01-01T00:00:00.000Z', updatedBy: by, updatedByName: byName,
  days: Object.fromEntries(DAY_KEYS.map((d) => [d, {}])) as MessMenu['days'],
});

const VEG = {
  breakfast: ['Poha and tea', 'Aloo paratha with curd', 'Idli sambar', 'Upma and chutney', 'Chole bhature', 'Bread omelette-free sandwich', 'Puri bhaji'],
  lunch: ['Dal, rice, roti, mixed veg', 'Rajma chawal, salad', 'Kadhi, rice, roti', 'Paneer sabzi, roti, rice', 'Chole, rice, roti', 'Veg pulao, raita', 'Dal makhani, naan, rice'],
  snacks: ['Tea and biscuits', 'Samosa and chai', 'Poha and tea', 'Bread pakoda', 'Maggi and tea', 'Sprouts chaat', 'Tea and cake'],
  dinner: ['Roti, aloo gobhi, dal', 'Paneer butter masala, roti', 'Veg khichdi, papad', 'Mix dal, roti, bhindi', 'Veg biryani, raita', 'Roti, kadhai veg, dal', 'Special thali with sweet'],
};
const NONVEG_DINNER: Record<number, string> = { 2: 'Egg curry, rice, roti', 5: 'Chicken curry, rice, roti', 6: 'Chicken biryani, raita, sweet' };

/** A realistic starter weekly menu so a freshly listed mess is never blank. Staff replace it with the real one. */
export function defaultMenuFor(propertyId: string, foodOptions: Property['foodOptions'], meals: MealSlot[] = DEFAULT_MEALS): MessMenu {
  const menu = emptyMenu(propertyId);
  DAY_KEYS.forEach((d, i) => {
    for (const m of meals) {
      let item = VEG[m][i];
      if (m === 'dinner' && foodOptions !== 'vegetarian' && NONVEG_DINNER[i]) item = NONVEG_DINNER[i];
      menu.days[d][m] = item;
    }
  });
  return menu;
}

export interface ReviewSummary { count: number; overall: number; taste: number; hygiene: number; quantity: number }
export const reviewScore = (r: Pick<MessReview, 'taste' | 'hygiene' | 'quantity'>) => (r.taste + r.hygiene + r.quantity) / 3;
export function summarizeReviews(rs: MessReview[]): ReviewSummary {
  const n = rs.length;
  const avg = (k: 'taste' | 'hygiene' | 'quantity') => (n ? Math.round((rs.reduce((a, r) => a + r[k], 0) / n) * 10) / 10 : 0);
  return { count: n, taste: avg('taste'), hygiene: avg('hygiene'), quantity: avg('quantity'), overall: n ? Math.round((rs.reduce((a, r) => a + reviewScore(r), 0) / n) * 10) / 10 : 0 };
}
