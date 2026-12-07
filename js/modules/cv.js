/**
 * cv.js - generate CV sections from profile (ATS-friendly: real text, headings and lists, no layout tables).
 * Three templates share the same data. Section order/visibility are user preferences.
 */
import { getCurrentUser } from '../auth.js';
import { storage } from '../storage.js';
import { escapeHTML } from '../ui.js';

export const CV_SECTIONS = [
  { id: 'summary', label: 'Summary', tip: 'Two or three lines on who you are and what you are aiming for. Use facts from your own profile.' },
  { id: 'education', label: 'Education', tip: 'Newest first. Include the grade with its scale, for example 3.65/4.00.' },
  { id: 'experience', label: 'Experience', tip: 'Start each item with what you did and add a result you can honestly support.' },
  { id: 'tests', label: 'Test scores', tip: 'Add the date. Many scores expire, so show the most recent one.' },
  { id: 'skills', label: 'Skills and interests', tip: 'Keep to real skills you can talk about in an interview.' },
  { id: 'goals', label: 'Goals', tip: 'Optional. One or two sentences is enough, or hide this section.' }
];

export const CV_TEMPLATES = [
  { id: 'simple', label: 'Simple (one page)', note: 'Compact and plain. Best for most applications.', order: ['summary', 'education', 'experience', 'tests', 'skills', 'goals'] },
  { id: 'professional', label: 'Professional', note: 'Experience first, for work-focused or scholarship applications.', order: ['summary', 'experience', 'education', 'skills', 'tests', 'goals'] },
  { id: 'academic', label: 'Academic', note: 'Education and research interests first, for MSc/PhD applications.', order: ['education', 'summary', 'experience', 'tests', 'skills', 'goals'] }
];

export function defaultCvPrefs(template = 'simple') {
  const t = CV_TEMPLATES.find(x => x.id === template) || CV_TEMPLATES[0];
  return { template: t.id, order: [...t.order], hidden: [] };
}

/** Make sure saved preferences are valid: known sections only, each exactly once. */
export function normalizeCvPrefs(prefs) {
  const base = defaultCvPrefs(prefs && CV_TEMPLATES.some(t => t.id === prefs.template) ? prefs.template : 'simple');
  if (!prefs || typeof prefs !== 'object') return base;
  const known = CV_SECTIONS.map(s => s.id);
  const order = [];
  for (const id of Array.isArray(prefs.order) ? prefs.order : []) if (known.includes(id) && !order.includes(id)) order.push(id);
  for (const id of base.order) if (!order.includes(id)) order.push(id);
  const hidden = (Array.isArray(prefs.hidden) ? prefs.hidden : []).filter((id, i, a) => known.includes(id) && a.indexOf(id) === i);
  return { template: base.template, order, hidden };
}

/** Move a section up (-1) or down (+1). Returns a new array; out-of-range moves are no-ops. */
export function moveSection(order, id, dir) {
  const arr = [...order];
  const i = arr.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= arr.length) return arr;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  return arr;
}

export function toggleHidden(hidden, id) {
  return hidden.includes(id) ? hidden.filter(x => x !== id) : [...hidden, id];
}

export function getCvPrefs() {
  const user = getCurrentUser();
  if (!user) return defaultCvPrefs();
  return normalizeCvPrefs(storage.getSettings(user.id).cvPrefs);
}

export function saveCvPrefs(prefs) {
  const user = getCurrentUser();
  if (!user) return;
  storage.saveSettings(user.id, { cvPrefs: normalizeCvPrefs(prefs) });
}

export function buildCvDataFromProfile(p, user) {
  p = p || {};
  return {
    name: [p.personal?.givenName, p.personal?.middleName, p.personal?.familyName].filter(Boolean).join(' ') || user?.name || '',
    email: p.contact?.email || user?.email || '',
    phone: p.contact?.phone || '',
    address: [p.contact?.address, p.contact?.city, p.contact?.country].filter(Boolean).join(', '),
    summary: p.statements?.about || '',
    education: Array.isArray(p.education) ? p.education : [],
    experience: Array.isArray(p.experience) ? p.experience : [],
    tests: Array.isArray(p.tests) ? p.tests : [],
    skills: (p.preferences?.interests || []).join(', '),
    goals: p.statements?.goals || ''
  };
}

export function buildCvData() {
  const user = getCurrentUser();
  if (!user) return null;
  return buildCvDataFromProfile(storage.getProfileByUser(user.id), user);
}

/** True when there is nothing meaningful to put on a CV yet. */
export function cvIsEmpty(cv) {
  if (!cv) return true;
  return !cv.summary && !cv.education.length && !cv.experience.length && !cv.tests.length && !cv.skills && !cv.goals;
}

function sectionHasContent(cv, id) {
  if (id === 'education' || id === 'experience' || id === 'tests') return cv[id].length > 0;
  return !!cv[id];
}

function eduLine(e) {
  const head = [e.degree, e.major ? `in ${e.major}` : ''].filter(Boolean).join(' ');
  return [head, e.institution].filter(Boolean).join(' \u2014 ');
}
function eduMeta(e) {
  const dates = [e.startDate, e.endDate].filter(Boolean).join(' to ');
  const grade = e.grade ? `Grade: ${e.grade}${e.scale ? '/' + e.scale : ''}` : '';
  return [dates, grade].filter(Boolean).join(' | ');
}
function expLine(x) { return [x.title, x.organization].filter(Boolean).join(' \u2014 '); }
function expMeta(x) { return [x.type, x.startDate, x.endDate].filter(Boolean).join(' | '); }
function testLine(t) { return `${t.type || 'Test'}: ${t.score || ''}${t.date ? ' (' + t.date + ')' : ''}`; }

export function renderCvText(cv, prefs) {
  if (!cv) return '';
  const pr = normalizeCvPrefs(prefs);
  const lines = [];
  lines.push(cv.name || '[Your Name]');
  const contact = [cv.email, cv.phone, cv.address].filter(Boolean).join(' | ');
  if (contact) lines.push(contact);
  lines.push('');
  const labelFor = (id) => (pr.template === 'academic' && id === 'summary') ? 'RESEARCH INTERESTS AND SUMMARY' : CV_SECTIONS.find(s => s.id === id).label.toUpperCase();
  for (const id of pr.order) {
    if (pr.hidden.includes(id) || !sectionHasContent(cv, id)) continue;
    lines.push(labelFor(id));
    if (id === 'education') for (const e of cv.education) { lines.push(eduLine(e)); const m = eduMeta(e); if (m) lines.push(m); lines.push(''); }
    else if (id === 'experience') for (const x of cv.experience) { lines.push(expLine(x)); const m = expMeta(x); if (m) lines.push(m); if (x.description) lines.push(x.description); lines.push(''); }
    else if (id === 'tests') { for (const t of cv.tests) lines.push(testLine(t)); lines.push(''); }
    else { lines.push(cv[id]); lines.push(''); }
  }
  return lines.join('\n').trim();
}

/** Template-specific HTML. All user text is escaped. Uses headings, paragraphs and lists only. */
export function renderCvHTML(cv, prefs) {
  if (!cv) return '';
  const pr = normalizeCvPrefs(prefs);
  const contact = [cv.email, cv.phone, cv.address].filter(Boolean).map(escapeHTML).join(' &middot; ');
  const labelFor = (id) => (pr.template === 'academic' && id === 'summary') ? 'Research interests and summary' : CV_SECTIONS.find(s => s.id === id).label;
  const parts = [];
  for (const id of pr.order) {
    if (pr.hidden.includes(id) || !sectionHasContent(cv, id)) continue;
    let body = '';
    if (id === 'education') body = cv.education.map(e => `<div class="cv-item"><p class="cv-item-title">${escapeHTML(eduLine(e))}</p>${eduMeta(e) ? `<p class="cv-item-meta">${escapeHTML(eduMeta(e))}</p>` : ''}</div>`).join('');
    else if (id === 'experience') body = cv.experience.map(x => `<div class="cv-item"><p class="cv-item-title">${escapeHTML(expLine(x))}</p>${expMeta(x) ? `<p class="cv-item-meta">${escapeHTML(expMeta(x))}</p>` : ''}${x.description ? `<p>${escapeHTML(x.description)}</p>` : ''}</div>`).join('');
    else if (id === 'tests') body = `<ul class="cv-list">${cv.tests.map(t => `<li>${escapeHTML(testLine(t))}</li>`).join('')}</ul>`;
    else body = `<p>${escapeHTML(cv[id])}</p>`;
    parts.push(`<section class="cv-section"><h2>${escapeHTML(labelFor(id))}</h2>${body}</section>`);
  }
  return `<article class="cv-doc cv-${escapeHTML(pr.template)}" aria-label="CV preview">
    <header class="cv-head"><h1>${escapeHTML(cv.name || '[Your Name]')}</h1>${contact ? `<p class="cv-contact">${contact}</p>` : ''}</header>
    ${parts.join('') || '<p class="muted">Nothing to show yet.</p>'}
  </article>`;
}
