import test from 'node:test';
import assert from 'node:assert/strict';
import { installLocalStorage } from './helpers.mjs';
const env = installLocalStorage();
const { storage } = await import('../js/storage.js');
const { SAMPLE_V1_DEADLINES, buildSeedData, relativeSampleDeadline } = await import('../js/data/demo.js');

const NOW = new Date(2026, 11, 7);

function v1db() {
  const listings = Object.entries(SAMPLE_V1_DEADLINES).map(([id, deadline]) => ({ id, isSample: true, lastVerified: '', deadline, title: id }));
  return {
    schemaVersion: 1,
    users: [{ id: 'usr_demo', name: 'Amina', email: 'demo@scholarpath.local', role: 'applicant' }, { id: 'u2', name: 'Real', email: 'r@x.com', role: 'applicant' }],
    session: { userId: 'usr_demo' },
    profiles: [{ id: 'p1', userId: 'u2', personal: { givenName: 'Real' } }],
    listings: [...listings, { id: 'lst_mine', isSample: false, deadline: '2026-07-15', title: 'Mine' }, { id: 'lst_germany_edit', isSample: true, lastVerified: '2026-01-01', deadline: '2026-07-15' }],
    applications: [
      { id: 'app_demo1', userId: 'usr_demo', title: 'MSc Computer Science (Germany sample)', status: 'Preparing', deadline: '2026-07-15', notes: 'Need passport and SOP.', templateId: 'tpl_germany_uniassist', conditions: [] },
      { id: 'app_user', userId: 'u2', title: 'Mine', status: 'Planning', deadline: '2026-07-15', notes: '' }
    ],
    drafts: [{ id: 'd1', userId: 'u2', content: 'hello' }], professors: [{ id: 'pr1', userId: 'u2' }], reports: [], settings: [{ userId: 'u2', darkMode: 'dark', lang: 'en' }],
    chatSessions: [{ id: 'c1', userId: 'u2', messages: [{ role: 'user', text: 'hi' }] }], savedListings: [{ id: 's1', userId: 'u2', listingIds: ['a'] }], templates: []
  };
}

test('schema version is 2', () => { assert.equal(storage.SCHEMA_VERSION, 2); });

test('v1 -> v2 migration keeps every record and refreshes only untouched sample deadlines', () => {
  const old = v1db();
  const m = storage.migrateDB(JSON.parse(JSON.stringify(old)), NOW);
  assert.equal(m.schemaVersion, 2);
  for (const k of ['users', 'profiles', 'listings', 'applications', 'drafts', 'professors', 'chatSessions', 'savedListings', 'settings']) assert.equal(m[k].length, old[k].length, k);
  const today = '2026-12-07';
  const germany = m.listings.find(l => l.id === 'lst_germany_sample');
  assert.ok(germany.deadline > today, 'sample deadline is now in the future');
  assert.equal(m.listings.find(l => l.id === 'lst_mine').deadline, '2026-07-15', 'user-created listing untouched');
  assert.equal(m.listings.find(l => l.id === 'lst_germany_edit').deadline, '2026-07-15', 'edited sample untouched');
  const demo = m.applications.find(a => a.id === 'app_demo1');
  assert.ok(demo.deadline > today);
  assert.equal(demo.templateId, 'tpl_uniassist_de');
  assert.equal(m.applications.find(a => a.id === 'app_user').deadline, '2026-07-15', 'user application untouched');
  assert.equal(m.settings[0].darkMode, 'dark');
  assert.equal(m.settings[0].onboardingDone, true);
  assert.equal(m.settings[0].chatConsentProfile, false);
});

test('an edited demo application is not touched by migration', () => {
  const old = v1db();
  old.applications[0].notes = 'My own notes';
  const m = storage.migrateDB(old, NOW);
  assert.equal(m.applications.find(a => a.id === 'app_demo1').deadline, '2026-07-15');
});

test('migration is idempotent and survives junk input', () => {
  const m1 = storage.migrateDB(v1db(), NOW);
  const m2 = storage.migrateDB(JSON.parse(JSON.stringify(m1)), NOW);
  assert.deepEqual(m2.applications, m1.applications);
  assert.equal(storage.migrateDB(null).schemaVersion, 2);
  assert.equal(storage.migrateDB({ users: 'nope' }).users.length, 0);
});

test('seed deadlines are generated relative to the date', () => {
  const seed = buildSeedData(new Date(2030, 0, 1));
  assert.ok(seed.listings.every(l => l.deadline > '2030-01-01'));
  assert.ok(seed.applications[0].deadline > '2030-01-01');
  assert.equal(relativeSampleDeadline('2026-07-15', new Date(2030, 0, 1), 45), '2030-02-15');
});

test('corrupt JSON is backed up and replaced with a fresh database', () => {
  env.map.set('scholarpath_db', '{broken');
  storage.invalidate();
  const db = storage.getDB();
  assert.equal(db.schemaVersion, 2);
  assert.equal(env.map.get('scholarpath_db_corrupt_backup'), '{broken');
  assert.equal(storage.getStatus().recovered, true);
});

test('export includes every user collection and no password data; delete removes them all', () => {
  env.map.clear(); storage.invalidate();
  const db = storage.getDB();
  db.users.push({ id: 'u1', name: 'T', email: 't@x.com', role: 'applicant', passHash: 'h', salt: 's' });
  db.profiles.push({ id: 'p', userId: 'u1' }); db.applications.push({ id: 'a', userId: 'u1' }); db.drafts.push({ id: 'd', userId: 'u1' });
  db.professors.push({ id: 'pr', userId: 'u1' }); db.reports.push({ id: 'r', userId: 'u1' }); db.settings.push({ userId: 'u1' });
  db.savedListings.push({ id: 's', userId: 'u1', listingIds: [] }); db.chatSessions.push({ id: 'c', userId: 'u1', messages: [] });
  db.session = { userId: 'u1' };
  const exp = storage.exportUserData('u1');
  assert.ok(!JSON.stringify(exp).includes('passHash'));
  for (const k of ['profile', 'applications', 'drafts', 'professors', 'reports', 'settings', 'savedListings', 'chatSessions']) assert.ok(exp[k] && (!Array.isArray(exp[k]) || exp[k].length === 1), k);
  JSON.parse(JSON.stringify(exp));
  storage.deleteUserData('u1');
  const after = storage.getDB();
  for (const c of storage.USER_COLLECTIONS) assert.equal(after[c].filter(x => x.userId === 'u1').length, 0, c);
  assert.equal(after.users.length, 0);
  assert.equal(after.session, null);
});

test('quota errors are reported, not thrown', async () => {
  env.map.clear(); storage.invalidate();
  storage.getDB();
  installLocalStorage({ failWrites: 'QuotaExceededError' });
  let seen = null;
  const off = storage.onStatus((s) => { seen = s; });
  const ok = storage.persist();
  off();
  assert.equal(ok, false);
  assert.equal(seen.error, 'quota');
});
