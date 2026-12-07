/**
 * tracker.js - applications CRUD, reminders, conditional offer helper.
 * Date logic is pure (takes `today`) so it can be unit tested.
 */
import { getCurrentUser } from '../auth.js';
import { storage } from '../storage.js';
import { daysUntil, parseDateOnly } from '../ui.js';
import { evaluateTemplate, getTemplateById } from './autofill.js';

export const APP_STATUSES = [
  'Planning',
  'Preparing',
  'Submitted',
  'Interview',
  'Offer',
  'Conditional offer',
  'Unconditional offer',
  'Accepted',
  'Rejected'
];

export function isValidStatus(s) { return APP_STATUSES.includes(s); }

/** Validate tracker form values. Returns { field: message } (empty object when valid). */
export function validateApplication(values) {
  const errors = {};
  const title = String(values.title || '').trim();
  if (!title) errors.title = 'Give the application a short title.';
  else if (title.length > 120) errors.title = 'Keep the title under 120 characters.';
  if (!isValidStatus(values.status)) errors.status = 'Choose a status from the list.';
  const dl = String(values.deadline || '').trim();
  if (dl && !parseDateOnly(dl)) errors.deadline = 'Enter a valid date.';
  if (String(values.notes || '').length > 2000) errors.notes = 'Notes are limited to 2000 characters.';
  return errors;
}

export function getApplications() {
  const user = getCurrentUser();
  if (!user) return [];
  return storage.getAll('applications').filter(a => a.userId === user.id);
}

export function getApplication(id) {
  const user = getCurrentUser();
  if (!user) return null;
  const a = storage.getById('applications', id);
  return a && a.userId === user.id ? a : null;
}

export function saveApplication(data) {
  const user = getCurrentUser();
  if (!user) return null;
  const now = storage.nowISO();
  const status = isValidStatus(data.status) ? data.status : null;
  if (data.id) {
    const existing = getApplication(data.id);
    if (!existing) return null;
    return storage.update('applications', data.id, {
      title: String(data.title || existing.title).trim(),
      listingId: data.listingId !== undefined ? data.listingId : (existing.listingId || ''),
      templateId: data.templateId !== undefined ? data.templateId : (existing.templateId || ''),
      status: status || existing.status,
      deadline: data.deadline !== undefined ? data.deadline : (existing.deadline || ''),
      notes: data.notes !== undefined ? String(data.notes) : (existing.notes || ''),
      conditions: Array.isArray(data.conditions) ? data.conditions : (existing.conditions || []),
      linkedDraftIds: Array.isArray(data.linkedDraftIds) ? data.linkedDraftIds : (existing.linkedDraftIds || []),
      professorIds: Array.isArray(data.professorIds) ? data.professorIds : (existing.professorIds || []),
      isSample: false
    });
  }
  return storage.insert('applications', {
    userId: user.id,
    title: String(data.title || 'Untitled application').trim(),
    listingId: data.listingId || '',
    templateId: data.templateId || '',
    status: status || 'Planning',
    deadline: data.deadline || '',
    notes: data.notes || '',
    documents: [],
    conditions: Array.isArray(data.conditions) ? data.conditions : [],
    linkedDraftIds: [],
    professorIds: [],
    createdAt: now,
    updatedAt: now
  });
}

export function setApplicationStatus(id, status) {
  if (!isValidStatus(status)) return null;
  const app = getApplication(id);
  if (!app) return null;
  return storage.update('applications', id, { status, isSample: false });
}

export function deleteApplication(id) {
  const user = getCurrentUser();
  if (!user) return false;
  const a = getApplication(id);
  if (!a) return false;
  return storage.remove('applications', id);
}

/* ---------- conditions (conditional offer helper) ---------- */
export function validateCondition(values) {
  const errors = {};
  if (!String(values.text || '').trim()) errors.text = 'Describe the condition.';
  else if (String(values.text).length > 300) errors.text = 'Keep it under 300 characters.';
  const due = String(values.due || '').trim();
  if (due && !parseDateOnly(due)) errors.due = 'Enter a valid date.';
  return errors;
}

export function addCondition(appId, text, due) {
  const app = getApplication(appId);
  if (!app) return null;
  const conds = Array.isArray(app.conditions) ? app.conditions.slice() : [];
  conds.push({ id: storage.uid('con'), text: String(text || '').trim(), due: due || '', done: false });
  return storage.update('applications', appId, { conditions: conds });
}

export function updateCondition(appId, condId, patch) {
  const app = getApplication(appId);
  if (!app) return null;
  const conds = (app.conditions || []).map(c => c.id === condId ? { ...c, text: String(patch.text ?? c.text).trim(), due: patch.due ?? c.due } : c);
  return storage.update('applications', appId, { conditions: conds });
}

export function toggleCondition(appId, condId) {
  const app = getApplication(appId);
  if (!app) return null;
  const conds = (app.conditions || []).map(c => c.id === condId ? { ...c, done: !c.done } : c);
  return storage.update('applications', appId, { conditions: conds });
}

export function removeCondition(appId, condId) {
  const app = getApplication(appId);
  if (!app) return null;
  const conds = (app.conditions || []).filter(c => c.id !== condId);
  return storage.update('applications', appId, { conditions: conds });
}

/* ---------- links to drafts and professors ---------- */
export function linkItem(appId, kind, itemId) {
  const app = getApplication(appId);
  if (!app) return null;
  const key = kind === 'draft' ? 'linkedDraftIds' : 'professorIds';
  const list = Array.isArray(app[key]) ? app[key].slice() : [];
  if (!list.includes(itemId)) list.push(itemId);
  return storage.update('applications', appId, { [key]: list });
}

export function unlinkItem(appId, kind, itemId) {
  const app = getApplication(appId);
  if (!app) return null;
  const key = kind === 'draft' ? 'linkedDraftIds' : 'professorIds';
  const list = (Array.isArray(app[key]) ? app[key] : []).filter(x => x !== itemId);
  return storage.update('applications', appId, { [key]: list });
}

/* ---------- deadlines and reminders (pure) ---------- */
function plural(n) { return n === 1 ? '' : 's'; }

/** `today` is injectable for tests; defaults to now. */
export function deadlineInfo(deadline, today = new Date()) {
  if (!deadline) return { text: 'No deadline', cls: 'muted', days: null };
  const d = parseDateOnly(deadline);
  if (!d) return { text: 'Invalid date', cls: 'muted', days: null };
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((d - base) / 86400000);
  if (days < 0) return { text: `Overdue by ${Math.abs(days)} day${plural(Math.abs(days))}`, cls: 'danger', days };
  if (days === 0) return { text: 'Due today', cls: 'danger', days };
  if (days <= 7) return { text: `Due in ${days} day${plural(days)}`, cls: 'warn', days };
  return { text: `Due in ${days} day${plural(days)}`, cls: 'ok', days };
}

const CLOSED_STATUSES = ['Accepted', 'Rejected', 'Unconditional offer'];

/**
 * Group reminders as Overdue / This week / Later. Applications without a deadline are
 * returned separately and never counted as overdue. Finished applications are skipped.
 */
export function groupReminders(apps, today = new Date()) {
  const groups = { overdue: [], week: [], later: [], none: [] };
  for (const a of apps || []) {
    if (CLOSED_STATUSES.includes(a.status)) continue;
    const info = deadlineInfo(a.deadline, today);
    if (info.days === null) { groups.none.push({ app: a, info }); continue; }
    if (info.days < 0) groups.overdue.push({ app: a, info });
    else if (info.days <= 7) groups.week.push({ app: a, info });
    else groups.later.push({ app: a, info });
  }
  const byDays = (x, y) => x.info.days - y.info.days;
  groups.overdue.sort(byDays); groups.week.sort(byDays); groups.later.sort(byDays);
  return groups;
}

/** Condition reminders (incomplete conditions with a due date). */
export function conditionReminders(apps, today = new Date()) {
  const out = [];
  for (const a of apps || []) {
    for (const c of a.conditions || []) {
      if (c.done) continue;
      const info = deadlineInfo(c.due, today);
      if (info.days === null) continue;
      out.push({ app: a, condition: c, info });
    }
  }
  return out.sort((x, y) => x.info.days - y.info.days);
}

/** Group applications by status for the board view. Unknown statuses fall into "Planning". */
export function groupByStatus(apps) {
  const cols = Object.fromEntries(APP_STATUSES.map(s => [s, []]));
  for (const a of apps || []) (cols[isValidStatus(a.status) ? a.status : 'Planning']).push(a);
  return cols;
}

export function nextDeadline(apps, today = new Date()) {
  const open = (apps || []).filter(a => !CLOSED_STATUSES.includes(a.status) && a.deadline && daysUntil(a.deadline) !== null);
  const infos = open.map(a => ({ app: a, info: deadlineInfo(a.deadline, today) })).filter(x => x.info.days !== null);
  const upcoming = infos.filter(x => x.info.days >= 0).sort((a, b) => a.info.days - b.info.days);
  if (upcoming.length) return upcoming[0];
  const overdue = infos.filter(x => x.info.days < 0).sort((a, b) => b.info.days - a.info.days);
  return overdue[0] || null;
}

/**
 * The single most useful next step, from real profile and application data.
 * Pure: pass profile, applications and `today`. Returns { title, text, href, cta, tone }.
 */
export function computeNextAction(profile, apps, today = new Date()) {
  const list = apps || [];
  const overdue = groupReminders(list, today).overdue;
  if (overdue.length) {
    const o = overdue[0];
    return { tone: 'danger', title: `${o.app.title} is overdue`, text: `${o.info.text}. Check the official site: you may be able to apply to a later intake.`, href: `/applications/${o.app.id}`, cta: 'Open application' };
  }
  const soon = groupReminders(list, today).week;
  if (soon.length) {
    const s = soon[0];
    return { tone: 'warn', title: `${s.app.title}: ${s.info.text.toLowerCase()}`, text: 'Finish your documents and check the official requirements.', href: `/applications/${s.app.id}`, cta: 'Open application' };
  }
  const p = profile || {};
  const has = (v) => String(v ?? '').trim().length > 0;
  // A required field missing for the form of an open application.
  for (const a of list) {
    if (!a.templateId || CLOSED_STATUSES.includes(a.status)) continue;
    const tpl = getTemplateById(a.templateId);
    if (!tpl) continue;
    const ev = evaluateTemplate(tpl, p);
    const miss = ev.sections.flatMap(s => s.fields).find(f => f.required && f.status === 'missing');
    if (miss) return { tone: 'warn', title: `${miss.label} is missing for the ${tpl.country} form`, text: 'Add it once in your profile and every form can use it.', href: `/forms/${tpl.id}`, cta: 'Open the form' };
  }
  if (!Array.isArray(p.education) || !p.education.some(e => has(e.institution) && has(e.grade))) return { tone: 'info', title: 'Add your education and grade', text: 'Matches and forms rely on your degree, grade and scale.', href: '/profile?step=education', cta: 'Add education' };
  if (!Array.isArray(p.tests) || !p.tests.some(t => has(t.type) && has(t.score))) return { tone: 'info', title: 'Add your English test score', text: 'Many listings ask for IELTS, TOEFL or similar. Add yours to improve match accuracy.', href: '/profile?step=tests', cta: 'Add test score' };
  if (!has(p.passport?.number)) return { tone: 'info', title: 'Add your passport details', text: 'International forms ask for them. You can leave this until you have a passport.', href: '/profile?step=passport', cta: 'Add passport details' };
  if (!list.length) return { tone: 'info', title: 'Find an opportunity to track', text: 'Save listings you like, then add them to your tracker.', href: '/discover', cta: 'Discover opportunities' };
  return { tone: 'ok', title: 'You are on track', text: 'Review your forms and drafts, and keep your statuses up to date.', href: '/forms', cta: 'Open forms' };
}
