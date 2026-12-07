import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreListing } from '../js/modules/match.js';

test('scoreListing returns percent and reasons', () => {
  const listing = {
    id: 'l1', title: 'Test', country: 'X', level: 'Masters', field: 'Computer Science',
    fundingType: 'Partial', deadline: new Date(Date.now() + 86400000*60).toISOString().slice(0,10),
    requirements: { cgpa: 3.0, level: 'Masters', field: 'Computer Science', language: 'IELTS 6.5', budget: 10000 },
    trustLevel: 'Medium', sourceUrl: '', lastVerified: '', asksForFees: false, isSample: true, tags: []
  };
  const profile = {
    personal: {}, contact: {}, passport: {}, family: {},
    education: [{ grade: '3.5', scale: '4.0' }],
    tests: [{ type: 'IELTS', score: '7.0', date: '' }],
    experience: [], referees: [], statements: {}, funding: { budget: '12000' },
    preferences: { countries: ['X'], levels: ['Masters'], fields: ['Computer Science'], interests: [] },
    documents: []
  };
  const res = scoreListing(listing, profile);
  assert.equal(typeof res.percent, 'number');
  assert.ok(res.percent >= 0 && res.percent <= 100);
  assert.ok(Array.isArray(res.reasons.met));
});

test('scoreListing never produces NaN/undefined on an empty profile or sparse listing', () => {
  const res = scoreListing({ id: 'x', title: 'Sparse', requirements: {}, deadline: '' }, {});
  assert.ok(Number.isFinite(res.percent));
  assert.ok(res.percent >= 0 && res.percent <= 100);
  const text = JSON.stringify(res.reasons);
  assert.ok(!/NaN|undefined/.test(text));
  const past = scoreListing({ id: 'p', title: 'Past', requirements: { cgpa: 3 }, deadline: '2000-01-01' }, { education: [{ grade: 'abc' }] });
  assert.ok(Number.isFinite(past.percent));
});
