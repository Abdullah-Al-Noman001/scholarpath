import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHTML, formatDate, parseDateOnly, daysUntil, isoDay, clip } from '../js/ui.js';

test('escapeHTML neutralises markup and quotes', () => {
  const out = escapeHTML('<img src=x onerror="alert(1)"> \'"><script>');
  assert.ok(!out.includes('<'));
  assert.ok(!out.includes('"'));
  assert.ok(out.includes('&lt;img'));
  assert.equal(escapeHTML(null), '');
  assert.equal(escapeHTML(undefined), '');
  assert.equal(escapeHTML(0), '0');
});

test('formatDate uses "12 Jan 2027" and survives bad input', () => {
  assert.equal(formatDate('2027-01-12'), '12 Jan 2027');
  assert.equal(formatDate(''), '\u2014');
  assert.equal(formatDate('not a date'), 'not a date');
  assert.equal(formatDate('2027-13-45'), '2027-13-45');
});

test('parseDateOnly rejects impossible dates', () => {
  assert.equal(parseDateOnly('2027-02-30'), null);
  assert.equal(parseDateOnly('2027-02-28').getDate(), 28);
  assert.equal(parseDateOnly('abc'), null);
});

test('daysUntil / isoDay agree', () => {
  assert.equal(daysUntil(isoDay(0)), 0);
  assert.equal(daysUntil(isoDay(5)), 5);
  assert.equal(daysUntil(isoDay(-2)), -2);
  assert.equal(daysUntil(null), null);
});

test('clip shortens long text without breaking short text', () => {
  assert.equal(clip('abc', 10), 'abc');
  assert.ok(clip('x'.repeat(500), 20).length <= 20);
});
