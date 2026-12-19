/* One worked example, scored with the REAL weights in src/lib/matchingEngine.ts (calculateRoommateMatch).
   20 + 15 + 15 + 12 + 12 + 10 + 5 = 89. Illustrative only: not a live user's data. */
export const SAMPLE_PAIR = { a: 'Aarav', b: 'Kabir', total: 89 };

export const SAMPLE_ROWS: { label: string; score: number; max: number; note: string }[] = [
  { label: 'Sleep schedule', score: 20, max: 20, note: 'Same routine (both night owls)' },
  { label: 'Cleanliness', score: 15, max: 20, note: 'Close standards: moderately vs very particular' },
  { label: 'Food habits', score: 15, max: 15, note: 'Both vegetarian' },
  { label: 'Noise comfort', score: 12, max: 15, note: 'Quiet vs moderate: still compatible' },
  { label: 'Social style', score: 12, max: 15, note: 'One is balanced, so it flexes' },
  { label: 'Budget', score: 10, max: 10, note: 'Rent expectations are within ₹1,500' },
  { label: 'Smoking', score: 5, max: 5, note: 'Both non-smoking' },
];
