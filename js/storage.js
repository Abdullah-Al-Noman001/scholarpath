/**
 * storage.js - single data access layer for ScholarPath.
 * All localStorage reads/writes go through here (try/catch).
 * Supports schemaVersion + migrations, export/delete, and seed data.
 */
import { SAMPLE_V1_DEADLINES, relativeSampleDeadline, DEMO_APP_V1 } from './data/demo.js';

const DB_KEY = 'scholarpath_db';
const BACKUP_KEY = 'scholarpath_db_corrupt_backup';
const SCHEMA_VERSION = 2;
/* Warn when the saved JSON gets close to the usual ~5M character browser quota. */
const NEARLY_FULL_CHARS = 4000000;


/** Health of persistent storage, readable by the UI. */
const status = { ok: true, mode: 'local', error: null, recovered: false, nearlyFull: false, usedChars: 0 };
const listeners = new Set();
function notify() { listeners.forEach((fn) => { try { fn({ ...status }); } catch { /* ignore listener errors */ } }); }
function onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function getStatus() { return { ...status }; }

function defaultDB() {
  return {
    schemaVersion: SCHEMA_VERSION,
    users: [],
    session: null,
    profiles: [],
    listings: [],
    templates: [],
    applications: [],
    drafts: [],
    professors: [],
    reports: [],
    settings: [],
    chatSessions: [],
    savedListings: []
  };
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function safeParse(raw) {
  try { return JSON.parse(raw); } catch { return null; }
}

function isQuotaError(e) {
  return !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);
}

function loadRaw() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return { db: null, corrupt: false };
    const parsed = safeParse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return { db: parsed, corrupt: false };
    // Unreadable data: keep a copy so nothing is silently destroyed.
    try { localStorage.setItem(BACKUP_KEY, raw); } catch { /* backup is best effort */ }
    return { db: null, corrupt: true };
  } catch (e) {
    status.ok = false; status.mode = 'memory'; status.error = 'unavailable';
    return { db: null, corrupt: false };
  }
}

function saveRaw(db) {
  if (status.mode === 'memory') return false;
  try {
    const json = JSON.stringify(db);
    localStorage.setItem(DB_KEY, json);
    status.usedChars = json.length;
    const nearly = json.length > NEARLY_FULL_CHARS;
    const changed = !status.ok || nearly !== status.nearlyFull;
    status.ok = true; status.error = null; status.nearlyFull = nearly;
    if (changed) notify();
    return true;
  } catch (e) {
    status.ok = false;
    status.error = isQuotaError(e) ? 'quota' : 'unavailable';
    if (status.error === 'unavailable') status.mode = 'memory';
    notify();
    return false;
  }
}

/** Pure, testable migration. `now` is injectable so date logic can be tested. */
function migrateDB(db, now = new Date()) {
  const base = defaultDB();
  if (!db || typeof db !== 'object') return base;
  const fromVersion = Number(db.schemaVersion) || 0;
  // Merge known collections to survive partial/corrupt data.
  const merged = { ...base, ...db };
  for (const key of Object.keys(base)) {
    if (Array.isArray(base[key])) {
      merged[key] = Array.isArray(db[key]) ? db[key] : [];
    } else if (base[key] === null) {
      merged[key] = db[key] !== undefined ? db[key] : null;
    }
  }
  if (fromVersion < 2) {
    // v2: sample deadlines were fixed dates that are now in the past. Refresh them relative to today,
    // but ONLY for untouched sample records. User-created or edited records are never changed.
    merged.listings = merged.listings.map((l) => {
      if (!l || !l.isSample || l.lastVerified) return l;
      const orig = SAMPLE_V1_DEADLINES[l.id];
      if (!orig || l.deadline !== orig) return l;
      return { ...l, deadline: relativeSampleDeadline(orig, now), deadlineRefreshed: true };
    });
    // The v1 demo application pointed at a template id that never existed.
    merged.applications = merged.applications.map((a) => (a && a.templateId === 'tpl_germany_uniassist' ? { ...a, templateId: 'tpl_uniassist_de' } : a));
    merged.applications = merged.applications.map((a) => {
      if (!a || a.id !== DEMO_APP_V1.id || a.userId !== DEMO_APP_V1.userId) return a;
      const untouched = a.deadline === DEMO_APP_V1.deadline && a.status === DEMO_APP_V1.status
        && a.notes === DEMO_APP_V1.notes && a.title === DEMO_APP_V1.title && (!a.conditions || !a.conditions.length);
      if (!untouched) return a;
      return { ...a, isSample: true, deadline: relativeSampleDeadline(DEMO_APP_V1.deadline, now, 45) };
    });
    // v2: per-user flags added to settings. Existing users already know the app, so no onboarding.
    merged.settings = merged.settings.map((s) => ({ chatConsentProfile: false, onboardingDone: true, trackerView: 'list', ...s }));
  }
  merged.schemaVersion = SCHEMA_VERSION;
  return merged;
}

let _db = null;

function getDB() {
  if (_db) return _db;
  const { db: loaded, corrupt } = loadRaw();
  _db = migrateDB(loaded);
  if (corrupt) { status.recovered = true; notify(); }
  if (status.mode !== 'memory' && (!loaded || loaded.schemaVersion !== SCHEMA_VERSION)) saveRaw(_db);
  return _db;
}

/** Drop the in-memory cache so the next read comes from localStorage (used when another tab writes). */
function invalidate() { _db = null; }

function persist() {
  return saveRaw(getDB());
}

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function nowISO() {
  return new Date().toISOString();
}

/* Generic collection helpers */
function getCollection(name) {
  const db = getDB();
  if (!Array.isArray(db[name])) db[name] = [];
  return db[name];
}

function getAll(name) {
  return clone(getCollection(name));
}

function getById(name, id) {
  const item = getCollection(name).find(x => x.id === id);
  return item ? clone(item) : null;
}

function insert(name, item) {
  const db = getDB();
  const col = getCollection(name);
  const record = { ...clone(item) };
  if (!record.id) record.id = uid(name.slice(0, 3));
  if (!record.createdAt) record.createdAt = nowISO();
  record.updatedAt = nowISO();
  col.push(record);
  db[name] = col;
  persist();
  return clone(record);
}

function update(name, id, patch) {
  const db = getDB();
  const col = getCollection(name);
  const idx = col.findIndex(x => x.id === id);
  if (idx === -1) return null;
  col[idx] = { ...col[idx], ...clone(patch), id, updatedAt: nowISO() };
  db[name] = col;
  persist();
  return clone(col[idx]);
}

function upsert(name, id, record) {
  const existing = getById(name, id);
  if (existing) return update(name, id, record);
  return insert(name, { ...record, id });
}

function remove(name, id) {
  const db = getDB();
  const col = getCollection(name);
  const next = col.filter(x => x.id !== id);
  if (next.length === col.length) return false;
  db[name] = next;
  persist();
  return true;
}

function replaceCollection(name, items) {
  const db = getDB();
  db[name] = clone(items);
  persist();
  return getAll(name);
}

/* Session */
function getSession() {
  return clone(getDB().session);
}
function setSession(session) {
  const db = getDB();
  db.session = session ? clone(session) : null;
  persist();
  return getSession();
}
function clearSession() {
  return setSession(null);
}

/* Settings per user */
function defaultSettings(userId) {
  return { userId, darkMode: 'system', lang: 'en', chatConsentProfile: false, onboardingDone: false, trackerView: 'list' };
}
function getSettings(userId) {
  const all = getCollection('settings');
  return clone(all.find(s => s.userId === userId) || defaultSettings(userId));
}
function saveSettings(userId, patch) {
  const db = getDB();
  const col = getCollection('settings');
  const idx = col.findIndex(s => s.userId === userId);
  const base = idx >= 0 ? col[idx] : defaultSettings(userId);
  const next = { ...base, ...clone(patch), userId };
  if (idx >= 0) col[idx] = next; else col.push(next);
  db.settings = col;
  persist();
  return clone(next);
}

/* Export / delete */
function exportUserData(userId) {
  const db = getDB();
  const mine = (name) => clone((db[name] || []).filter(x => x.userId === userId));
  const data = {
    exportedAt: nowISO(),
    schemaVersion: SCHEMA_VERSION,
    user: clone(db.users.find(u => u.id === userId) || null),
    profile: clone(db.profiles.find(p => p.userId === userId) || null),
    applications: mine('applications'),
    drafts: mine('drafts'),
    professors: mine('professors'),
    reports: mine('reports'),
    settings: clone(db.settings.find(s => s.userId === userId) || null),
    savedListings: clone(db.savedListings.find(s => s.userId === userId) || null),
    chatSessions: mine('chatSessions')
  };
  if (data.user) { delete data.user.passHash; delete data.user.salt; }
  return data;
}

/** Every collection that stores per-user rows. Keep in sync with exportUserData. */
const USER_COLLECTIONS = ['profiles', 'applications', 'drafts', 'professors', 'reports', 'settings', 'savedListings', 'chatSessions'];

function deleteUserData(userId) {
  const db = getDB();
  for (const name of USER_COLLECTIONS) db[name] = (db[name] || []).filter(x => x.userId !== userId);
  db.users = db.users.filter(u => u.id !== userId);
  if (db.session && db.session.userId === userId) db.session = null;
  persist();
}

function resetAll() {
  try { localStorage.removeItem(DB_KEY); } catch { /* storage unavailable: memory only */ }
  _db = null;
}

function seedIfEmpty(seedFn) {
  const db = getDB();
  const hasUsers = db.users.length > 0;
  const hasListings = db.listings.length > 0;
  if (hasUsers && hasListings) return false;
  const seed = seedFn();
  const fresh = migrateDB({ ...defaultDB(), ...seed, schemaVersion: SCHEMA_VERSION });
  _db = fresh;
  persist();
  return true;
}

function forceReseed(seedFn) {
  resetAll();
  seedIfEmpty(seedFn);
}

export const storage = {
  DB_KEY,
  SCHEMA_VERSION,
  getDB,
  migrateDB,
  invalidate,
  getStatus,
  onStatus,
  USER_COLLECTIONS,
  persist,
  uid,
  nowISO,
  getAll,
  getById,
  insert,
  update,
  upsert,
  remove,
  replaceCollection,
  getSession,
  setSession,
  clearSession,
  getSettings,
  saveSettings,
  exportUserData,
  deleteUserData,
  resetAll,
  seedIfEmpty,
  forceReseed,
  // convenience
  getUsers: () => getAll('users'),
  getProfileByUser: (userId) => clone(getCollection('profiles').find(p => p.userId === userId) || null),
  saveProfile: (profile) => {
    const existing = getCollection('profiles').find(p => p.userId === profile.userId);
    if (existing) return update('profiles', existing.id, profile);
    return insert('profiles', profile);
  }
};
