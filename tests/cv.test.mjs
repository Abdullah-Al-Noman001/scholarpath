import test from 'node:test';
import assert from 'node:assert/strict';
import { installLocalStorage, fullProfile } from './helpers.mjs';
installLocalStorage();
const cv = await import('../js/modules/cv.js');

const data = cv.buildCvDataFromProfile(fullProfile(), { name: 'Amina' });

test('three templates share the same data', () => {
  assert.equal(cv.CV_TEMPLATES.length, 3);
  for (const t of cv.CV_TEMPLATES) {
    const html = cv.renderCvHTML(data, cv.defaultCvPrefs(t.id));
    assert.match(html, new RegExp('cv-' + t.id));
    assert.ok(html.includes('Amina Binte Rahman'));
    assert.ok(!/<table/i.test(html), 'ATS-friendly: no layout tables');
  }
});

test('section order, move and hide', () => {
  assert.deepEqual(cv.moveSection(['a', 'b', 'c'], 'b', -1), ['b', 'a', 'c']);
  assert.deepEqual(cv.moveSection(['a', 'b', 'c'], 'a', -1), ['a', 'b', 'c']);
  assert.deepEqual(cv.moveSection(['a', 'b', 'c'], 'c', 1), ['a', 'b', 'c']);
  assert.deepEqual(cv.toggleHidden([], 'goals'), ['goals']);
  assert.deepEqual(cv.toggleHidden(['goals'], 'goals'), []);
  const prefs = { template: 'simple', order: ['experience', 'education', 'summary', 'tests', 'skills', 'goals'], hidden: ['skills', 'goals'] };
  const text = cv.renderCvText(data, prefs);
  assert.ok(text.indexOf('EXPERIENCE') < text.indexOf('EDUCATION'));
  assert.ok(!text.includes('SKILLS'));
});

test('normalizeCvPrefs repairs bad saved preferences', () => {
  const n = cv.normalizeCvPrefs({ template: 'nope', order: ['goals', 'goals', 'bogus'], hidden: ['x', 'tests', 'tests'] });
  assert.equal(n.template, 'simple');
  assert.equal(new Set(n.order).size, cv.CV_SECTIONS.length);
  assert.equal(n.order[0], 'goals');
  assert.deepEqual(n.hidden, ['tests']);
  assert.deepEqual(cv.normalizeCvPrefs(null), cv.defaultCvPrefs());
});

test('empty profile gives an empty CV without errors; text escapes in HTML', () => {
  const empty = cv.buildCvDataFromProfile({}, { name: '', email: '' });
  assert.equal(cv.cvIsEmpty(empty), true);
  assert.ok(typeof cv.renderCvText(empty) === 'string');
  assert.ok(!/undefined|NaN/.test(cv.renderCvHTML(empty)));
  const evil = cv.buildCvDataFromProfile({ personal: { givenName: '<img src=x onerror=1>' } }, {});
  assert.ok(!cv.renderCvHTML(evil).includes('<img'));
});
