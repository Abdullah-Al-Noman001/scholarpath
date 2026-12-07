import { FORM_TEMPLATES } from '../data/templates.js';
import { storage } from '../storage.js';

/** Template document types that are stored under a different id in the profile document checklist. */
export const DOC_ALIASES = { personal_essay: 'sop', personal_statement: 'sop' };

/** Item keys that exist on repeatable profile sections (used to validate profileKey values). */
const ITEM_KEYS = {
  education: ['institution', 'degree', 'major', 'startDate', 'endDate', 'grade', 'scale', 'status'],
  tests: ['type', 'score', 'date', 'idNumber'],
  experience: ['type', 'title', 'organization', 'startDate', 'endDate', 'description'],
  referees: ['name', 'title', 'institution', 'email', 'relationship']
};
const OBJECT_KEYS = {
  personal: ['givenName', 'middleName', 'familyName', 'fullName', 'dob', 'gender', 'maritalStatus', 'nationality', 'countryOfBirth'],
  contact: ['email', 'phone', 'address', 'city', 'state', 'postalCode', 'country'],
  passport: ['number', 'issueDate', 'expiryDate', 'issueCountry'],
  family: ['fatherName', 'motherName', 'guardianName', 'sponsorName', 'sponsorRelation', 'sponsorPhone'],
  statements: ['about', 'goals', 'whyField'],
  funding: ['source', 'budget', 'needsScholarship', 'currency']
};

/** True if `key` (for example "education.0.grade" or "personal.dob") points at a real profile field. */
export function isKnownProfileKey(key) {
  const parts = String(key || '').split('.');
  if (parts.length === 2 && OBJECT_KEYS[parts[0]]) return OBJECT_KEYS[parts[0]].includes(parts[1]);
  if (parts.length === 3 && ITEM_KEYS[parts[0]] && /^\d+$/.test(parts[1])) return ITEM_KEYS[parts[0]].includes(parts[2]);
  return false;
}

function applyOverrides(template, override) {
  if (!override || !override.fields) return template;
  return {
    ...template,
    sections: template.sections.map(sec => ({
      ...sec,
      fields: sec.fields.map(f => {
        const o = override.fields[f.id];
        if (!o) return f;
        const next = { ...f };
        if (typeof o.label === 'string' && o.label.trim()) next.label = o.label.trim();
        if (typeof o.help === 'string') next.help = o.help;
        if (typeof o.required === 'boolean') next.required = o.required;
        if (f.kind === 'field' && typeof o.profileKey === 'string' && isKnownProfileKey(o.profileKey)) next.profileKey = o.profileKey;
        next.edited = true;
        return next;
      })
    }))
  };
}

function getOverride(templateId) {
  try { return storage.getAll('templates').find(o => o.templateId === templateId) || null; } catch { return null; }
}

/** Templates with any admin edits (label, help, profile key, required) applied. */
export function getTemplates() {
  return FORM_TEMPLATES.map(t => applyOverrides(t, getOverride(t.id)));
}
export function getBaseTemplates() { return FORM_TEMPLATES; }
export function getTemplateById(id) {
  const t = FORM_TEMPLATES.find(x => x.id === id);
  return t ? applyOverrides(t, getOverride(t.id)) : null;
}

/** Save an admin edit for one template field. Returns { ok, errors }. */
export function saveTemplateFieldEdit(templateId, fieldId, values) {
  const base = FORM_TEMPLATES.find(t => t.id === templateId);
  const field = base && base.sections.flatMap(s => s.fields).find(f => f.id === fieldId);
  if (!field) return { ok: false, errors: { form: 'Field not found.' } };
  const errors = {};
  const label = String(values.label || '').trim();
  if (!label) errors.label = 'Label is required.';
  else if (label.length > 80) errors.label = 'Keep the label under 80 characters.';
  const help = String(values.help || '').trim();
  if (help.length > 300) errors.help = 'Keep the help text under 300 characters.';
  const profileKey = String(values.profileKey || '').trim();
  if (field.kind === 'field') {
    if (!profileKey) errors.profileKey = 'Choose which profile field fills this row.';
    else if (!isKnownProfileKey(profileKey)) errors.profileKey = 'This is not a profile field (example: personal.dob or education.0.grade).';
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  const existing = getOverride(templateId);
  const fields = { ...(existing ? existing.fields : {}), [fieldId]: { label, help, required: values.required === true || values.required === 'true', ...(field.kind === 'field' ? { profileKey } : {}) } };
  storage.upsert('templates', existing ? existing.id : 'ovr_' + templateId, { templateId, fields });
  return { ok: true, errors: {} };
}

export function resetTemplateOverride(templateId) {
  const existing = getOverride(templateId);
  return existing ? storage.remove('templates', existing.id) : false;
}

function getByPath(obj, path) {
  if (!path) return undefined;
  // support education.0.field and personal.fullName etc.
  if (path === 'personal.fullName') {
    const p = obj.personal || {};
    return [p.givenName, p.middleName, p.familyName].map(x => String(x||'').trim()).filter(Boolean).join(' ');
  }
  const parts = path.split('.');
  let cur = obj;
  for (const part of parts) {
    if (cur == null) return undefined;
    if (/^\d+$/.test(part)) cur = cur[Number(part)];
    else cur = cur[part];
  }
  return cur;
}

function parseDate(value) {
  if (!value) return null;
  const s = String(value).trim();
  // YYYY-MM-DD
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return { y:m[1], m:m[2], d:m[3] };
  // YYYY-MM
  m = s.match(/^(\d{4})-(\d{2})$/);
  if (m) return { y:m[1], m:m[2], d:'' };
  return null;
}

function fmtDate(value, fmt) {
  const p = parseDate(value);
  if (!p) return { out: String(value||''), converted: false, note: 'Unrecognized date format' };
  if (!p.d) {
    // month-year only
    if (fmt === 'month_year') return { out: `${p.m}/${p.y}`, converted: true, note: 'Formatted as MM/YYYY' };
    return { out: `${p.y}-${p.m}`, converted: false, note: '' };
  }
  const map = {
    date_dmy: `${p.d}/${p.m}/${p.y}`,
    date_mdy: `${p.m}/${p.d}/${p.y}`,
    date_ymd: `${p.y}-${p.m}-${p.d}`
  };
  const out = map[fmt];
  if (!out) return { out: `${p.y}-${p.m}-${p.d}`, converted: false, note: '' };
  return { out, converted: out !== String(value).trim(), note: convertedNote(fmt) };
}
function convertedNote(fmt){
  return ({date_dmy:'Converted to DD/MM/YYYY (check).', date_mdy:'Converted to MM/DD/YYYY (check).', date_ymd:'Formatted as YYYY-MM-DD.', month_year:'Formatted as MM/YYYY.'})[fmt] || 'Converted format (check).';
}

function convertGpaGerman(grade, scale) {
  const g = parseFloat(grade); const s = parseFloat(scale);
  if (!Number.isFinite(g) || !Number.isFinite(s) || s <= 0 || g <= 0 || g > s) return { out: String(grade||''), converted: false, note: 'Could not convert GPA (check grade/scale).' };
  // Bavarian formula: X = 1 + 3 * (Nmax - Nd) / (Nmax - Nmin)
  // Assume Nmin = 50% of max as a common passing minimum; label as estimate.
  const nMin = s * 0.5;
  let x = 1 + 3 * ((s - g) / (s - nMin));
  x = Math.max(1, Math.min(4, x));
  return { out: x.toFixed(2), converted: true, note: 'Estimated using Bavarian formula (Nmin assumed 50% of scale). Verify with the university.' };
}

export function applyTransform(value, transform, profile, profileKey) {
  const raw = value == null ? '' : String(value);
  if (!transform) return { value: raw, converted: false, note: '' };
  if (transform.startsWith('date_') || transform === 'month_year') return { ...fmtDate(raw, transform), value: undefined };
  if (transform === 'gpa_german') {
    const grade = raw;
    const scale = getByPath(profile, 'education.0.scale');
    const r = convertGpaGerman(grade, scale);
    return { value: r.out, converted: r.converted, note: r.note };
  }
  if (transform === 'full_name') {
    const v = raw.trim();
    return { value: v, converted: false, note: '' };
  }
  if (transform === 'phone_intl') {
    const v = raw.trim();
    if (!v) return { value: '', converted: false, note: '' };
    const hasPlus = v.startsWith('+');
    return { value: v, converted: !hasPlus, note: hasPlus ? '' : 'Add country code (e.g. +880...) and check format.' };
  }
  if (transform === 'country_name') {
    return { value: raw.trim(), converted: false, note: '' };
  }
  return { value: raw, converted: false, note: '' };
}

export function resolveField(field, profile) {
  if (field.kind === 'document') {
    const docs = Array.isArray(profile.documents) ? profile.documents : [];
    const docId = DOC_ALIASES[field.docType] || field.docType;
    const doc = docs.find(d => d.id === docId) || docs.find(d => (d.label||'').toLowerCase().includes(String(field.docType||'').replace('_',' ')));
    const status = doc ? doc.status : 'missing';
    const ready = status === 'have' || status === 'uploaded';
    return {
      ...field,
      value: ready ? `Document marked: ${status}` : '',
      status: ready ? 'filled' : 'needs-document',
      note: ready ? 'Marked as ready in your document checklist.' : 'Prepare this document and mark it in your checklist.',
      rawValue: status
    };
  }
  const raw = getByPath(profile, field.profileKey);
  const hasValue = raw !== undefined && raw !== null && String(raw).trim() !== '';
  if (!hasValue) {
    return { ...field, value: '', status: 'missing', note: '', rawValue: '' };
  }
  const t = applyTransform(raw, field.transform, profile, field.profileKey);
  const value = t.value !== undefined ? t.value : t.out;
  const converted = !!t.converted;
  return {
    ...field,
    value: String(value ?? ''),
    status: converted ? 'converted' : 'filled',
    note: t.note || '',
    rawValue: String(raw)
  };
}

export function evaluateTemplate(template, profile) {
  const sections = (template.sections || []).map(sec => {
    const fields = (sec.fields || []).map(f => resolveField(f, profile));
    return { ...sec, fields };
  });
  const all = sections.flatMap(s => s.fields);
  const counts = {
    total: all.length,
    filled: all.filter(f => f.status === 'filled').length,
    converted: all.filter(f => f.status === 'converted').length,
    missing: all.filter(f => f.status === 'missing').length,
    document: all.filter(f => f.status === 'needs-document').length
  };
  const ready = counts.filled + counts.converted;
  const percent = counts.total ? Math.round((ready / counts.total) * 100) : 0;
  return { ...template, sections, counts, percent };
}

export function missingFieldsReport(evaluated) {
  return evaluated.sections.flatMap(s => s.fields.filter(f => f.status === 'missing' || f.status === 'needs-document')
    .map(f => ({ section: s.title, label: f.label, status: f.status, how: f.how, help: f.help })));
}

export function saveInlineFix(profile, field, newValue) {
  const p = JSON.parse(JSON.stringify(profile));
  const key = field.profileKey;
  if (!key) return p;
  if (key === 'personal.fullName') {
    const parts = String(newValue||'').trim().split(/\s+/).filter(Boolean);
    p.personal = p.personal || {};
    p.personal.givenName = parts[0] || '';
    p.personal.familyName = parts.slice(1).join(' ');
    storage.saveProfile(p);
    return p;
  }
  const parts = key.split('.');
  let cur = p;
  for (let i=0;i<parts.length-1;i++) {
    const part = parts[i];
    const next = parts[i+1];
    if (/^\d+$/.test(part)) {
      const idx = Number(part);
      if (!Array.isArray(cur)) return p;
      while (cur.length <= idx) cur.push({});
      cur = cur[idx];
    } else {
      if (cur[part] == null) cur[part] = /^\d+$/.test(next) ? [] : {};
      // if we expected array but got object, fix
      if (/^\d+$/.test(next) && !Array.isArray(cur[part])) cur[part] = [];
      cur = cur[part];
    }
  }
  const last = parts[parts.length-1];
  if (/^\d+$/.test(last)) {
    if (!Array.isArray(cur)) return p;
    const idx = Number(last);
    while (cur.length <= idx) cur.push('');
    cur[idx] = newValue;
  } else if (cur && typeof cur === 'object') {
    cur[last] = newValue;
  }
  storage.saveProfile(p);
  return p;
}
