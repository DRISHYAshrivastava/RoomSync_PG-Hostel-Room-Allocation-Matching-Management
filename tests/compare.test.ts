import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PROPERTIES, INITIAL_TENANT_PROFILE } from '@/data/mockData';
import { MAX_COMPARE, addToCompare, scoreProperties, sortScored } from '@/lib/compare';

describe('property comparison', () => {
  test('allows five properties, refuses a sixth, and does not duplicate', () => {
    let ids: string[] = [];
    for (let i = 0; i < 5; i++) { const r = addToCompare(ids, `p${i}`); assert.equal(r.added, true); ids = r.ids; }
    assert.equal(MAX_COMPARE, 5);
    const sixth = addToCompare(ids, 'p9'); assert.equal(sixth.added, false); assert.equal(sixth.full, true); assert.equal(sixth.ids.length, 5);
    assert.equal(addToCompare(ids, 'p1').added, false);
  });
  test('scores, wins and sorting come from the real property values', () => {
    const list = INITIAL_PROPERTIES.slice(0, 5);
    const rows = scoreProperties(list, INITIAL_TENANT_PROFILE);
    assert.equal(rows.length, list.length);
    const cheapest = list.reduce((a, b) => (b.monthlyRent < a.monthlyRent ? b : a));
    if (new Set(list.map((p) => p.monthlyRent)).size > 1) assert.ok(rows.find((r) => r.property.id === cheapest.id)!.wins.includes('rent'));
    const bySuit = sortScored(rows, 'suitable');
    for (let i = 1; i < bySuit.length; i++) assert.ok(bySuit[i - 1].suitability >= bySuit[i].suitability);
    const byRent = sortScored(rows, 'rent');
    for (let i = 1; i < byRent.length; i++) assert.ok(byRent[i - 1].property.monthlyRent <= byRent[i].property.monthlyRent);
    for (const r of rows) assert.ok(r.suitability >= 0 && r.suitability <= 100 && r.wins.length <= r.differing);
  });
  test('identical properties produce no winners', () => {
    const p = INITIAL_PROPERTIES[0];
    const rows = scoreProperties([p, { ...p, id: 'copy' }], INITIAL_TENANT_PROFILE);
    assert.ok(rows.every((r) => r.wins.length === 0 && r.differing === 0));
  });
});
