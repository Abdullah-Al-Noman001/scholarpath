/**
 * admin.js - admin helpers: stats, chart data, listing management, user activation.
 * Page rendering lives in app.js; the logic here is pure where possible so it can be tested.
 */
import { storage } from '../storage.js';
import { parseDateOnly } from '../ui.js';

export const TRUST_LEVELS = ['High', 'Medium', 'Low', 'Unverified'];

export function getAllUsers() {
  return storage.getAll('users').map(u => {
    const { passHash, salt, ...safe } = u;
    return safe;
  });
}

export function getAdminStats() {
  const users = storage.getAll('users');
  const listings = storage.getAll('listings');
  const reports = storage.getAll('reports');
  const applications = storage.getAll('applications');
  const byTrust = {};
  for (const l of listings) byTrust[l.trustLevel || 'Unverified'] = (byTrust[l.trustLevel || 'Unverified'] || 0) + 1;
  const byStatus = {};
  for (const a of applications) byStatus[a.status || 'Planning'] = (byStatus[a.status || 'Planning'] || 0) + 1;
  const reportsByState = { open: 0, resolved: 0, dismissed: 0 };
  for (const r of reports) {
    const k = r.status === 'open' ? 'open' : r.status === 'dismissed' ? 'dismissed' : 'resolved';
    reportsByState[k] += 1;
  }
  return {
    totalUsers: users.length,
    totalApplicants: users.filter(u => u.role === 'applicant').length,
    totalAdmins: users.filter(u => u.role === 'admin').length,
    inactiveUsers: users.filter(u => u.disabled).length,
    totalListings: listings.length,
    archivedListings: listings.filter(l => l.archived).length,
    byTrust,
    reportsOpen: reportsByState.open,
    reportsTotal: reports.length,
    reportsByState,
    byStatus
  };
}

/** Series for the four admin charts: [{ label, value }]. Each chart also gets a text/table alternative in the UI. */
export function getChartSeries(stats, allStatuses = []) {
  const statusKeys = [...new Set([...allStatuses, ...Object.keys(stats.byStatus)])];
  return {
    users: [
      { label: 'Applicants', value: stats.totalApplicants - Math.min(stats.inactiveUsers, stats.totalApplicants) },
      { label: 'Admins', value: stats.totalAdmins },
      { label: 'Deactivated', value: stats.inactiveUsers }
    ],
    trust: TRUST_LEVELS.map(l => ({ label: l, value: stats.byTrust[l] || 0 })),
    applications: statusKeys.map(s => ({ label: s, value: stats.byStatus[s] || 0 })),
    reports: [
      { label: 'Open', value: stats.reportsByState.open },
      { label: 'Resolved', value: stats.reportsByState.resolved },
      { label: 'Dismissed', value: stats.reportsByState.dismissed }
    ]
  };
}

/** Plain SVG bar chart. Values are numbers; labels are escaped by the caller-safe helper below. */
export function barChartSVG(series, { title, width = 360, barH = 22, gap = 10, labelW = 130 } = {}) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const max = Math.max(1, ...series.map(s => s.value));
  const plotW = width - labelW - 36;
  const h = series.length * (barH + gap) + gap;
  const rows = series.map((s, i) => {
    const y = gap + i * (barH + gap);
    const w = Math.round((s.value / max) * plotW);
    return `<text x="0" y="${y + barH * 0.7}" class="chart-label">${esc(s.label)}</text>
      <rect x="${labelW}" y="${y}" width="${Math.max(w, s.value > 0 ? 3 : 0)}" height="${barH}" rx="4" class="chart-bar"></rect>
      <text x="${labelW + Math.max(w, 3) + 6}" y="${y + barH * 0.7}" class="chart-value">${s.value}</text>`;
  }).join('');
  return `<svg class="chart-svg" viewBox="0 0 ${width} ${h}" role="img" aria-label="${esc(title || 'Chart')}" xmlns="http://www.w3.org/2000/svg">${rows}</svg>`;
}

/* ---------- listings ---------- */
export function validateListing(v) {
  const errors = {};
  const title = String(v.title || '').trim();
  if (!title) errors.title = 'Title is required.';
  else if (title.length > 160) errors.title = 'Keep the title under 160 characters.';
  if (!String(v.country || '').trim()) errors.country = 'Country is required.';
  if (!String(v.level || '').trim()) errors.level = 'Degree level is required.';
  if (!TRUST_LEVELS.includes(v.trustLevel)) errors.trustLevel = 'Choose a trust level.';
  const url = String(v.sourceUrl || '').trim();
  if (url && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(url)) errors.sourceUrl = 'Enter a full web address starting with http:// or https://.';
  const verified = String(v.lastVerified || '').trim();
  if (verified && !parseDateOnly(verified)) errors.lastVerified = 'Enter a valid date.';
  const deadline = String(v.deadline || '').trim();
  if (deadline && !parseDateOnly(deadline)) errors.deadline = 'Enter a valid date.';
  // Real (non-sample) listings must be checkable: source link and a verification date.
  if (!v.isSample) {
    if (!url) errors.sourceUrl = errors.sourceUrl || 'A source link is required for real listings.';
    if (!verified) errors.lastVerified = errors.lastVerified || 'Add the date you verified this listing.';
  }
  return errors;
}

export function saveListing(v) {
  const rec = {
    type: v.type === 'scholarship' ? 'scholarship' : 'university',
    title: String(v.title).trim(),
    country: String(v.country).trim(),
    level: String(v.level).trim(),
    field: String(v.field || 'Any').trim() || 'Any',
    fundingType: String(v.fundingType || '').trim(),
    deadline: String(v.deadline || '').trim(),
    description: String(v.description || '').trim(),
    trustLevel: v.trustLevel,
    sourceUrl: String(v.sourceUrl || '').trim(),
    lastVerified: String(v.lastVerified || '').trim(),
    asksForFees: v.asksForFees === true || v.asksForFees === 'true',
    isSample: v.isSample === true || v.isSample === 'true'
  };
  if (v.id) {
    const existing = storage.getById('listings', v.id);
    if (!existing) return null;
    return storage.update('listings', v.id, { ...rec, requirements: existing.requirements || {}, tags: existing.tags || [] });
  }
  return storage.insert('listings', { ...rec, id: storage.uid('lst'), requirements: { level: rec.level, field: rec.field }, tags: [], archived: false });
}

export function setListingArchived(listingId, archived) {
  const l = storage.getById('listings', listingId);
  if (!l) return null;
  return storage.update('listings', listingId, { archived: !!archived });
}

export function setListingTrust(listingId, trustLevel, lastVerified) {
  const listings = storage.getAll('listings');
  const idx = listings.findIndex(l => l.id === listingId);
  if (idx < 0) return false;
  listings[idx] = { ...listings[idx], trustLevel, lastVerified: lastVerified || new Date().toISOString().slice(0, 10) };
  storage.replaceCollection('listings', listings);
  return true;
}

/* ---------- users ---------- */
/** Deactivate/reactivate a user. Admins cannot lock themselves out or remove the last active admin. */
export function setUserActive(userId, active, actingUserId) {
  const users = storage.getAll('users');
  const target = users.find(u => u.id === userId);
  if (!target) return { ok: false, error: 'User not found.' };
  if (!active) {
    if (userId === actingUserId) return { ok: false, error: 'You cannot deactivate your own account.' };
    const otherActiveAdmins = users.filter(u => u.role === 'admin' && !u.disabled && u.id !== userId);
    if (target.role === 'admin' && !otherActiveAdmins.length) return { ok: false, error: 'At least one active admin is required.' };
  }
  storage.update('users', userId, { disabled: !active });
  // End the session if it belongs to the deactivated user.
  const s = storage.getSession();
  if (!active && s && s.userId === userId) storage.clearSession();
  return { ok: true };
}

export function updateReportStatus(reportId, status) {
  const r = storage.getById('reports', reportId);
  if (!r) return null;
  return storage.update('reports', reportId, { status });
}
