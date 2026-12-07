/**
 * auth.js - registration, login, logout, session, hashing (PBKDF2).
 * Prototype-level security (localStorage). See README.
 */
import { storage } from './storage.js';

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password, saltHex) {
  const enc = new TextEncoder();
  const salt = saltHex ? hexToBytes(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const saltStr = saltHex || toHex(salt);
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return { hash: toHex(bits), salt: saltStr };
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  return bytes;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validateRegistration({ name, email, password, confirmPassword }) {
  const errors = {};
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  if (!cleanName) errors.name = 'Please enter your full name.';
  else if (cleanName.length < 2) errors.name = 'Name is a bit too short.';
  if (!cleanEmail) errors.email = 'Email is required.';
  else if (!isValidEmail(cleanEmail)) errors.email = 'Enter a valid email address (like you@example.com).';
  if (!password) errors.password = 'Password is required.';
  else if (password.length < 8) errors.password = 'Use at least 8 characters.';
  else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) errors.password = 'Use letters and at least one number.';
  if (!confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  return { valid: Object.keys(errors).length === 0, errors, cleanName, cleanEmail };
}

export async function register({ name, email, password, confirmPassword }) {
  const v = validateRegistration({ name, email, password, confirmPassword });
  if (!v.valid) return { ok: false, errors: v.errors };
  const users = storage.getUsers();
  if (users.some(u => normalizeEmail(u.email) === v.cleanEmail)) {
    return { ok: false, errors: { email: 'An account with this email already exists. Try logging in.' } };
  }
  const { hash, salt } = await hashPassword(password);
  const user = storage.insert('users', {
    name: v.cleanName,
    email: v.cleanEmail,
    role: 'applicant',
    passHash: hash,
    salt
  });
  storage.saveProfile({
    userId: user.id,
    personal: { givenName: v.cleanName.split(/\s+/)[0] || '', familyName: v.cleanName.split(/\s+/).slice(1).join(' '), dob: '', gender: '', nationality: '', countryOfBirth: '' },
    contact: { email: v.cleanEmail, phone: '', address: '', city: '', country: '' },
    passport: { number: '', issueDate: '', expiryDate: '', issueCountry: '' },
    family: { fatherName: '', motherName: '', guardianName: '', sponsorName: '', sponsorRelation: '' },
    education: [],
    tests: [],
    experience: [],
    referees: [],
    statements: { about: '', goals: '' },
    funding: { source: '', budget: '', needsScholarship: true },
    preferences: { countries: [], levels: [], fields: [], interests: [] },
    documents: defaultDocuments()
  });
  storage.setSession({ userId: user.id, role: user.role, createdAt: storage.nowISO() });
  return { ok: true, user: sanitizeUser(user) };
}

export async function login({ email, password }) {
  const cleanEmail = normalizeEmail(email);
  const errors = {};
  if (!cleanEmail) errors.email = 'Email is required.';
  if (!password) errors.password = 'Password is required.';
  if (Object.keys(errors).length) return { ok: false, errors };
  const user = storage.getUsers().find(u => normalizeEmail(u.email) === cleanEmail);
  // Generic message to avoid leaking which field failed.
  const invalid = { ok: false, errors: { form: 'Incorrect email or password.' } };
  if (!user) return invalid;
  const { hash } = await hashPassword(password, user.salt);
  if (hash !== user.passHash) return invalid;
  if (user.disabled) return { ok: false, errors: { form: 'This account has been deactivated. Please contact an administrator.' } };
  storage.setSession({ userId: user.id, role: user.role, createdAt: storage.nowISO() });
  return { ok: true, user: sanitizeUser(user) };
}

export function logout() {
  storage.clearSession();
}

export function getCurrentUser() {
  const session = storage.getSession();
  if (!session) return null;
  const user = storage.getById('users', session.userId);
  if (!user || user.disabled) { storage.clearSession(); return null; }
  return sanitizeUser(user);
}

export function requireAuth() {
  return getCurrentUser();
}

export function requireRole(role) {
  const user = getCurrentUser();
  if (!user) return null;
  return user.role === role ? user : null;
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passHash, salt, ...safe } = user;
  return safe;
}

export function defaultDocuments() {
  return [
    { id: 'passport', label: 'Passport', status: 'missing' },
    { id: 'transcript', label: 'Academic transcripts', status: 'missing' },
    { id: 'certificate', label: 'Degree certificate / provisional', status: 'missing' },
    { id: 'cv', label: 'CV / Resume', status: 'missing' },
    { id: 'sop', label: 'Statement of Purpose', status: 'missing' },
    { id: 'lor', label: 'Recommendation letters', status: 'missing' },
    { id: 'english', label: 'English test score (IELTS/TOEFL/Duolingo)', status: 'missing' },
    { id: 'photo', label: 'Photo (passport size)', status: 'missing' },
    { id: 'portfolio', label: 'Portfolio / writing sample (if required)', status: 'not_needed' },
    { id: 'study_plan', label: 'Study plan (if required)', status: 'not_needed' },
    { id: 'research_plan', label: 'Research plan or proposal (if required)', status: 'not_needed' },
    { id: 'health', label: 'Health certificate (if required)', status: 'not_needed' }
  ];
}

export function isAdmin() {
  const u = getCurrentUser();
  return !!u && u.role === 'admin';
}

export function isLoggedIn() {
  return !!getCurrentUser();
}
