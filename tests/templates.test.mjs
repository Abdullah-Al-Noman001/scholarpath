import test from 'node:test';
import assert from 'node:assert/strict';
import { installLocalStorage, fullProfile } from './helpers.mjs';
installLocalStorage();
const { getBaseTemplates, evaluateTemplate, isKnownProfileKey, DOC_ALIASES, applyTransform } = await import('../js/modules/autofill.js');
const { defaultDocuments } = await import('../js/auth.js');

const VALID = ['filled', 'converted', 'missing', 'needs-document'];
const emptyProfile = { personal: {}, contact: {}, passport: {}, family: {}, education: [], tests: [], experience: [], referees: [], statements: {}, funding: {}, preferences: {}, documents: [] };

test('there are 10 templates and each has sections and a source', () => {
  const t = getBaseTemplates();
  assert.equal(t.length, 10);
  for (const x of t) { assert.ok(x.sections.length > 0, x.id); assert.match(x.sourceUrl, /^https:\/\//); assert.ok(x.sourceDate, x.id); }
});

test('every template profileKey exists in the profile schema', () => {
  for (const t of getBaseTemplates()) for (const s of t.sections) for (const f of s.fields) {
    if (f.kind === 'field') assert.ok(isKnownProfileKey(f.profileKey), `${t.id}.${f.id} -> ${f.profileKey}`);
  }
});

test('every document field maps to a profile document id', () => {
  const ids = defaultDocuments().map(d => d.id);
  for (const t of getBaseTemplates()) for (const s of t.sections) for (const f of s.fields) {
    if (f.kind === 'document') assert.ok(ids.includes(DOC_ALIASES[f.docType] || f.docType), `${t.id}.${f.id} docType ${f.docType}`);
  }
});

test('every template evaluates on an empty and a full profile with valid statuses and no NaN/undefined', () => {
  for (const t of getBaseTemplates()) {
    for (const p of [emptyProfile, fullProfile()]) {
      const ev = evaluateTemplate(t, p);
      assert.ok(ev.percent >= 0 && ev.percent <= 100, t.id);
      for (const f of ev.sections.flatMap(s => s.fields)) {
        assert.ok(VALID.includes(f.status), `${t.id}.${f.id} ${f.status}`);
        assert.ok(!/NaN|undefined|\[object/.test(String(f.value) + String(f.note)), `${t.id}.${f.id}`);
      }
    }
    assert.equal(evaluateTemplate(t, emptyProfile).counts.filled, 0, t.id);
  }
});

test('a full profile fills every template completely', () => {
  for (const t of getBaseTemplates()) {
    const ev = evaluateTemplate(t, fullProfile());
    assert.equal(ev.counts.missing, 0, `${t.id} missing`);
    assert.equal(ev.counts.document, 0, `${t.id} documents`);
  }
});

test('transforms: dates, month/year, phone, GPA', () => {
  assert.equal(applyTransform('2003-05-14', 'date_mdy', {}, 'x').out, '05/14/2003');
  assert.equal(applyTransform('2003-05', 'month_year', {}, 'x').out, '05/2003');
  assert.equal(applyTransform('2003-05', 'date_dmy', {}, 'x').converted, false);
  assert.equal(applyTransform('01712', 'phone_intl', {}, 'x').converted, true);
  const g = applyTransform('5', 'gpa_german', { education: [{ scale: '4.00' }] }, 'x');
  assert.equal(g.converted, false);
  const ok = applyTransform('3.65', 'gpa_german', { education: [{ scale: '4.00' }] }, 'x');
  assert.match(ok.value, /^[1-4]\.\d{2}$/);
});

test('isKnownProfileKey rejects bogus keys', () => {
  assert.equal(isKnownProfileKey('personal.dob'), true);
  assert.equal(isKnownProfileKey('education.0.grade'), true);
  assert.equal(isKnownProfileKey('education.grade'), false);
  assert.equal(isKnownProfileKey('bogus.key'), false);
  assert.equal(isKnownProfileKey(''), false);
});
