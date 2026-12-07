/**
 * ui.js - shared UI helpers (escaping, toasts, modals, formatting).
 */
export function escapeHTML(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function debounce(fn, delay = 250) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Parse 'YYYY-MM-DD' (or ISO) into a local-time Date at midnight. Returns null if invalid. */
export function parseDateOnly(value) {
  if (!value) return null;
  const s = String(value).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return null;
  return d;
}

/** Consistent date format: "12 Jan 2027". Invalid or empty input returns an em dash / the raw text. */
export function formatDate(iso) {
  if (!iso) return '\u2014';
  const d = parseDateOnly(iso) || new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Local YYYY-MM-DD for a Date (default: today, optionally shifted by `addDays`). */
export function isoDay(addDays = 0, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + addDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function daysUntil(iso) {
  if (!iso) return null;
  const d = parseDateOnly(iso) || new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const b = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((b - a) / 86400000);
}

export function deadlineLabel(iso) {
  const days = daysUntil(iso);
  if (days === null) return { text: 'No deadline', tone: 'muted' };
  if (days < 0) return { text: `Closed ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`, tone: 'danger' };
  if (days === 0) return { text: 'Due today', tone: 'danger' };
  if (days <= 7) return { text: `Due in ${days} day${days === 1 ? '' : 's'}`, tone: 'warn' };
  return { text: `Due in ${days} days`, tone: 'ok' };
}

export function toast(message, type = 'info', timeout = 3200) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.setAttribute('role', type === 'danger' ? 'alert' : 'status');
  el.innerHTML = `<span class="toast-msg">${escapeHTML(message)}</span>
    <button class="toast-close" type="button" aria-label="Dismiss notification">&times;</button>`;
  region.appendChild(el);
  const remove = () => { el.classList.add('toast-out'); setTimeout(() => el.remove(), 180); };
  el.querySelector('.toast-close').addEventListener('click', remove);
  if (timeout > 0) setTimeout(remove, timeout);
}

/* ---------- accessible modal (focus trap, Esc, focus return) ---------- */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
let activeModal = null;

function closeActive(result) {
  if (!activeModal) return;
  const m = activeModal;
  activeModal = null;
  m.root.removeEventListener('keydown', m.onKey);
  m.root.innerHTML = '';
  m.root.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  if (m.opener && typeof m.opener.focus === 'function' && document.contains(m.opener)) m.opener.focus();
  if (m.onClose) m.onClose(result);
}

function showModal({ title, bodyHTML, footerHTML = '', wide = false, onClose, initialFocus }) {
  const root = document.getElementById('modal-root');
  if (activeModal) closeActive(undefined);
  const opener = document.activeElement;
  const titleId = 'modal-title';
  root.innerHTML = `
    <div class="modal-backdrop" data-modal-backdrop="1">
      <div class="modal ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="${titleId}">
        <div class="modal-header">
          <h3 id="${titleId}">${escapeHTML(title)}</h3>
          <button class="icon-btn" type="button" data-modal-close="1" aria-label="Close dialog">&times;</button>
        </div>
        <div class="modal-body">${bodyHTML}</div>
        ${footerHTML ? `<div class="modal-footer">${footerHTML}</div>` : ''}
      </div>
    </div>`;
  root.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeActive(undefined); return; }
    if (e.key !== 'Tab') return;
    const items = [...root.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  root.addEventListener('keydown', onKey);
  activeModal = { root, opener, onKey, onClose };
  root.querySelectorAll('[data-modal-close]').forEach(el => el.addEventListener('click', () => closeActive(undefined)));
  root.querySelector('[data-modal-backdrop]').addEventListener('mousedown', (e) => { if (e.target === e.currentTarget) closeActive(undefined); });
  const focusEl = (initialFocus && root.querySelector(initialFocus)) || root.querySelector('.modal-body ' + FOCUSABLE.split(', ').join(', .modal-body ')) || root.querySelector('[data-modal-close]');
  if (focusEl) focusEl.focus();
  return { root, close: closeActive };
}

export function closeModal() { closeActive(undefined); }

export function confirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const m = showModal({
      title,
      bodyHTML: `<p>${escapeHTML(message)}</p>`,
      footerHTML: `<button class="btn btn-secondary" type="button" data-modal-cancel="1">${escapeHTML(cancelLabel)}</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-modal-confirm="1">${escapeHTML(confirmLabel)}</button>`,
      onClose: (res) => resolve(res === true),
      initialFocus: '[data-modal-cancel]'
    });
    m.root.querySelector('[data-modal-confirm]').addEventListener('click', () => closeActive(true));
    m.root.querySelector('[data-modal-cancel]').addEventListener('click', () => closeActive(false));
  });
}

export function openModal({ title, contentHTML, wide = false, onClose }) {
  const m = showModal({ title, bodyHTML: contentHTML, wide, onClose });
  return { close: () => closeActive(undefined), root: m.root };
}

/**
 * formModal - renders a validated form in a modal.
 * fields: [{ name, label, type, value, required, options, hint, rows, max }]
 * validate(values) -> { fieldName: 'message' } (optional)
 * Resolves with the values object on save, or null if cancelled.
 * Input is kept after a validation error.
 */
export function formModal({ title, fields, submitLabel = 'Save', validate, wide = false, intro = '' }) {
  return new Promise((resolve) => {
    const fieldHTML = fields.map((f) => {
      const id = `fm-${f.name}`;
      const common = `id="${id}" name="${escapeHTML(f.name)}" ${f.required ? 'required aria-required="true"' : ''} aria-describedby="${id}-err${f.hint ? ' ' + id + '-hint' : ''}"`;
      let control;
      if (f.type === 'select') {
        control = `<select ${common}>${(f.options || []).map(o => {
          const val = typeof o === 'object' ? o.value : o; const lab = typeof o === 'object' ? o.label : o;
          return `<option value="${escapeHTML(val)}" ${String(f.value ?? '') === String(val) ? 'selected' : ''}>${escapeHTML(lab)}</option>`;
        }).join('')}</select>`;
      } else if (f.type === 'textarea') {
        control = `<textarea ${common} rows="${f.rows || 4}" ${f.max ? `maxlength="${f.max}"` : ''}>${escapeHTML(f.value ?? '')}</textarea>`;
      } else {
        control = `<input ${common} type="${f.type || 'text'}" value="${escapeHTML(f.value ?? '')}" ${f.max ? `maxlength="${f.max}"` : ''} ${f.placeholder ? `placeholder="${escapeHTML(f.placeholder)}"` : ''}>`;
      }
      return `<div class="field">
        <label for="${id}">${escapeHTML(f.label)}${f.required ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>
        ${control}
        ${f.hint ? `<p class="field-hint" id="${id}-hint">${escapeHTML(f.hint)}</p>` : ''}
        <p class="field-error" id="${id}-err" aria-live="polite"></p>
      </div>`;
    }).join('');
    const m = showModal({
      title,
      wide,
      bodyHTML: `${intro ? `<p class="muted small mb-4">${escapeHTML(intro)}</p>` : ''}<form id="form-modal" novalidate>${fieldHTML}</form>`,
      footerHTML: `<button class="btn btn-secondary" type="button" data-modal-cancel="1">Cancel</button>
        <button class="btn btn-primary" type="submit" form="form-modal">${escapeHTML(submitLabel)}</button>`,
      onClose: (res) => resolve(res || null)
    });
    const form = m.root.querySelector('#form-modal');
    m.root.querySelector('[data-modal-cancel]').addEventListener('click', () => closeActive(null));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const values = {};
      for (const f of fields) values[f.name] = (form.elements[f.name]?.value ?? '').toString();
      const errors = {};
      for (const f of fields) {
        if (f.required && !values[f.name].trim()) errors[f.name] = `${f.label} is required.`;
      }
      if (validate) Object.assign(errors, validate(values) || {});
      form.querySelectorAll('.field-error').forEach(el => { el.textContent = ''; });
      form.querySelectorAll('[aria-invalid]').forEach(el => { el.removeAttribute('aria-invalid'); el.classList.remove('input-error'); });
      const keys = Object.keys(errors);
      if (keys.length) {
        for (const k of keys) {
          const err = form.querySelector(`#fm-${CSS.escape(k)}-err`);
          const input = form.elements[k];
          if (err) err.textContent = errors[k];
          if (input) { input.setAttribute('aria-invalid', 'true'); input.classList.add('input-error'); }
        }
        form.elements[keys[0]]?.focus();
        return;
      }
      closeActive(values);
    });
  });
}

export function setPageTitle(title) {
  document.title = title ? `${title} \u2014 ScholarPath` : 'ScholarPath \u2014 Your study-abroad journey, organized';
}

export function getParam(name) {
  const hash = location.hash.slice(1);
  const qIndex = hash.indexOf('?');
  if (qIndex === -1) return null;
  return new URLSearchParams(hash.slice(qIndex + 1)).get(name);
}

export function getHashPath() {
  const hash = location.hash.slice(1) || '/';
  const qIndex = hash.indexOf('?');
  return qIndex === -1 ? hash : hash.slice(0, qIndex);
}

export function navigate(path) {
  location.hash = path.startsWith('#') ? path : `#${path}`;
}

export function pct(n, total) {
  if (!total) return 0;
  return Math.round((n / total) * 100);
}

export function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

export function createEl(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const child of children) el.append(child);
  return el;
}



/** Inline SVG status icons (never rely on colour alone: icon + text label). */
const ICON_PATHS = {
  filled: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  converted: '<path d="M12 7v6"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/>',
  missing: '<path d="M7 7l10 10M17 7L7 17"/>',
  document: '<path d="M8 4h6l4 4v12H8z"/><path d="M14 4v4h4"/>'
};
export function statusIcon(status) {
  const key = status === 'needs-document' ? 'document' : status;
  const path = ICON_PATHS[key] || ICON_PATHS.document;
  return `<svg class="status-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

/** Show an inline error next to a field, linked via aria-describedby. */
export function setFieldError(input, message) {
  if (!input) return;
  let err = input.parentElement && input.parentElement.querySelector('.field-error');
  if (!err) {
    err = document.createElement('p');
    err.className = 'field-error';
    err.id = `${input.id || uid('f')}-err`;
    err.setAttribute('aria-live', 'polite');
    input.insertAdjacentElement('afterend', err);
  }
  if (!err.id) err.id = `${input.id || uid('f')}-err`;
  err.textContent = message || '';
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    input.classList.add('input-error');
    const cur = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (!cur.includes(err.id)) input.setAttribute('aria-describedby', [...cur, err.id].join(' '));
  } else {
    input.removeAttribute('aria-invalid');
    input.classList.remove('input-error');
  }
}

/** Safe text for display: collapse whitespace and cap length (display only, never for storage). */
export function clip(text, max = 140) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1) + '\u2026' : s;
}
