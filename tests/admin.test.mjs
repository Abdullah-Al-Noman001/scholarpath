import test from 'node:test';
import assert from 'node:assert/strict';
import { installLocalStorage } from './helpers.mjs';
installLocalStorage();
const { storage } = await import('../js/storage.js');
const admin = await import('../js/modules/admin.js');
const { saveTemplateFieldEdit, getTemplateById, getBaseTemplates, resetTemplateOverride } = await import('../js/modules/autofill.js');

test('validateListing: real listings need a source link and a verification date', () => {
  const good = { title: 'T', country: 'C', level: 'Masters', trustLevel: 'High', sourceUrl: 'https://x.org/a', lastVerified: '2026-12-01', isSample: false };
  assert.deepEqual(admin.validateListing(good), {});
  const e = admin.validateListing({ ...good, sourceUrl: '', lastVerified: '' });
  assert.ok(e.sourceUrl && e.lastVerified);
  assert.deepEqual(admin.validateListing({ ...good, sourceUrl: '', lastVerified: '', isSample: true }), {});
  assert.ok(admin.validateListing({ ...good, sourceUrl: 'javascript:alert(1)' }).sourceUrl);
  assert.ok(admin.validateListing({ ...good, trustLevel: 'Great' }).trustLevel);
  assert.ok(admin.validateListing({ ...good, deadline: '2026-02-31' }).deadline);
});

test('saveListing / archive', () => {
  const l = admin.saveListing({ title: 'New', country: 'DE', level: 'PhD', trustLevel: 'Medium', sourceUrl: 'https://x.org', lastVerified: '2026-12-01' });
  assert.equal(l.isSample, false);
  assert.equal(admin.setListingArchived(l.id, true).archived, true);
  assert.equal(admin.saveListing({ id: l.id, title: 'Renamed', country: 'DE', level: 'PhD', trustLevel: 'Medium' }).title, 'Renamed');
  assert.equal(admin.saveListing({ id: 'nope', title: 'x' }), null);
});

test('setUserActive protects the acting admin and the last active admin', () => {
  storage.insert('users', { id: 'adm', name: 'A', email: 'a@x', role: 'admin' });
  storage.insert('users', { id: 'usr', name: 'U', email: 'u@x', role: 'applicant' });
  assert.equal(admin.setUserActive('adm', false, 'adm').ok, false);
  assert.equal(admin.setUserActive('adm', false, 'other').ok, false, 'last active admin');
  assert.equal(admin.setUserActive('usr', false, 'adm').ok, true);
  assert.equal(storage.getById('users', 'usr').disabled, true);
  assert.equal(admin.setUserActive('usr', true, 'adm').ok, true);
  assert.equal(admin.setUserActive('ghost', false, 'adm').ok, false);
});

test('chart series and SVG escaping', () => {
  const stats = admin.getAdminStats();
  const s = admin.getChartSeries(stats, ['Planning', 'Offer']);
  assert.equal(s.trust.length, 4);
  assert.ok(s.applications.some(x => x.label === 'Offer'));
  const svg = admin.barChartSVG([{ label: '<script>', value: 2 }, { label: 'b', value: 0 }], { title: 'T "x"' });
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes('role="img"'));
  assert.ok(admin.barChartSVG([], { title: 'empty' }).includes('<svg'));
});

test('template field edits are validated and reversible', () => {
  const t = getBaseTemplates()[0];
  const f = t.sections[0].fields[0];
  assert.equal(saveTemplateFieldEdit(t.id, f.id, { label: '', profileKey: f.profileKey }).ok, false);
  assert.equal(saveTemplateFieldEdit(t.id, f.id, { label: 'X', profileKey: 'bogus.key' }).ok, false);
  assert.equal(saveTemplateFieldEdit(t.id, f.id, { label: 'Custom label', help: 'h', profileKey: 'personal.givenName', required: false }).ok, true);
  const edited = getTemplateById(t.id).sections[0].fields[0];
  assert.equal(edited.label, 'Custom label');
  assert.equal(edited.required, false);
  assert.equal(getBaseTemplates()[0].sections[0].fields[0].label, f.label, 'base template is not mutated');
  resetTemplateOverride(t.id);
  assert.equal(getTemplateById(t.id).sections[0].fields[0].label, f.label);
});
