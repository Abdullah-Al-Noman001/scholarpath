import { storage } from './storage.js';
import { addRoute, setNotFound, startRouter, getRedirectAfterLogin } from './router.js';
import { getCurrentUser, login, register, logout } from './auth.js';
import { openModal, escapeHTML, toast, setPageTitle, navigate, getParam, formatDate, isoDay, formModal, confirmDialog, closeModal, statusIcon, setFieldError, clip, daysUntil } from './ui.js';
import { buildSeedData } from './data/demo.js';
import { renderProfilePage, attachProfileHandlers, calcCompleteness, profileStrengthTip } from './modules/profile.js';
import { getTemplates, getBaseTemplates, getTemplateById, evaluateTemplate, missingFieldsReport, saveInlineFix, saveTemplateFieldEdit, resetTemplateOverride, isKnownProfileKey } from './modules/autofill.js';
import { getAllListings, filterListings, sortListings, listingCardHTML, getSavedListingIds, toggleSavedListing } from './modules/discovery.js';
import { getListingMatch } from './modules/match.js';
import { trustBadgeMeta, checkScamSignals, submitReport } from './modules/trust.js';
import { getGuides, getGuideById } from './data/guides.js';
import { getWritingTypes, generateDraft, saveDraft, getDrafts, getDraftById } from './modules/writing.js';
import { CV_SECTIONS, CV_TEMPLATES, buildCvData, renderCvText, renderCvHTML, getCvPrefs, saveCvPrefs, normalizeCvPrefs, moveSection, toggleHidden, defaultCvPrefs, cvIsEmpty } from './modules/cv.js';
import { computeKeywordFit, getProfessors, saveProfessor, deleteProfessor, buildSearchLinks } from './modules/professors.js';
import { computeNextAction, getApplications, getApplication, saveApplication, deleteApplication, setApplicationStatus, addCondition, updateCondition, toggleCondition, removeCondition, linkItem, unlinkItem, deadlineInfo, groupReminders, conditionReminders, groupByStatus, nextDeadline, validateApplication, validateCondition, APP_STATUSES } from './modules/tracker.js';
import { getAdminStats, getAllUsers, getChartSeries, barChartSVG, validateListing, saveListing, setListingArchived, setListingTrust, setUserActive, updateReportStatus, TRUST_LEVELS } from './modules/admin.js';
import { getChatSession, addChatMessage, clearChatSession, answerUserMessage, suggestedQuestions, hasProfileConsent, setProfileConsent, SOURCE_LABELS, AI_SERVER_URL } from './modules/chatbot.js';

const main = () => document.getElementById('main');

/* ---------- seed (with real password hashes) ---------- */
async function ensureSeed() {
  const seeded = storage.seedIfEmpty(buildSeedData);
  if (!seeded) return;
  // Replace placeholder password hashes for demo accounts.
  const { hashPassword } = await import('./auth_password.js');
  const users = storage.getUsers();
  for (const u of users) {
    if (u.passHash === '__SEED__') {
      const pw = u.role === 'admin' ? 'Admin@12345' : 'Demo@12345';
      const { hash, salt } = await hashPassword(pw);
      storage.update('users', u.id, { passHash: hash, salt });
    }
  }
}

/* ---------- theme ---------- */
function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable: theme is kept for this visit only */ } }
function applyTheme() {
  const user = getCurrentUser();
  const settings = user ? storage.getSettings(user.id) : { darkMode: 'system' };
  const pref = (user ? settings.darkMode : (safeGet('sp_theme') || settings.darkMode)) || 'system';
  const dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  safeSet('sp_theme', next);
  const user = getCurrentUser();
  if (user) storage.saveSettings(user.id, { ...storage.getSettings(user.id), darkMode: next });
  applyTheme();
}

/* ---------- nav ---------- */
function renderNav() {
  const user = getCurrentUser();
  document.querySelectorAll('.auth-only[data-auth="in"]').forEach(el => { el.style.display = user ? '' : 'none'; });
  document.querySelectorAll('.admin-only').forEach(el => { el.style.display = user && user.role === 'admin' ? '' : 'none'; });
  const resetBtn = document.getElementById('footer-reset-demo');
  if (resetBtn) resetBtn.style.display = (user && user.role === 'admin') ? '' : 'none';
  const area = document.getElementById('nav-auth-area');
  if (!area) return;
  if (user) {
    area.innerHTML = `
      <span class="nav-user" title="${escapeHTML(user.email)}">Hi, ${escapeHTML(user.name.split(/\s+/)[0])}</span>
      <button class="btn btn-secondary btn-sm" id="btn-logout">Log out</button>`;
    document.getElementById('btn-logout').addEventListener('click', () => {
      logout(); applyTheme(); renderNav(); toast('You have been logged out.'); navigate('/');
    });
  } else {
    area.innerHTML = `
      <a class="btn btn-ghost btn-sm" href="#/login">Log in</a>
      <a class="btn btn-primary btn-sm" href="#/register">Get started</a>`;
  }
  // active link
  const path = (location.hash.slice(1).split('?')[0] || '/');
  document.querySelectorAll('.nav-link[data-route]').forEach(a => {
    const r = a.getAttribute('data-route');
    const active = (r === 'home' && path === '/') || (r !== 'home' && path.startsWith('/' + r));
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

function setupNav() {
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('main-nav');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
  });
  const resetBtn = document.getElementById('footer-reset-demo');
  if (resetBtn) {
    const user = getCurrentUser();
    resetBtn.style.display = (user && user.role === 'admin') ? '' : 'none';
    resetBtn.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: 'Reset demo data', message: 'This will erase local ScholarPath data in this browser and restore demo accounts/listings. Continue?', confirmLabel: 'Reset data', danger: true });
      if (!ok) return;
      storage.forceReseed(buildSeedData);
      await ensureSeed();
      logout();
      applyTheme(); renderNav();
      toast('Demo data was reset.', 'success');
      navigate('/');
    });
  }
}

/* ---------- render ---------- */
let keepScrollOnce = null;
function mount(html) {
  main().innerHTML = html;
  if (keepScrollOnce !== null) { window.scrollTo({ top: keepScrollOnce, behavior: 'instant' }); keepScrollOnce = null; }
  else { window.scrollTo({ top: 0, behavior: 'instant' }); main().focus({ preventScroll: true }); }
  renderNav();
}

function pageShell(inner, cls = '') {
  return `<div class="page ${cls}">${inner}</div>`;
}

/* ---------- pages ---------- */
function homePage() {
  setPageTitle('Home');
  const user = getCurrentUser();
  return pageShell(`
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">Trust-first study abroad help</p>
          <h1>Your study-abroad journey, <span class="text-primary">organized.</span></h1>
          <p class="lead hero-lead">Build one master profile, see university forms pre-filled, find real opportunities, and spot scams before they cost you. Built for students, not agents.</p>
          <div class="hero-actions">
            ${user
              ? `<a class="btn btn-primary" href="#/dashboard">Go to dashboard</a><a class="btn btn-secondary" href="#/profile">Continue profile</a>`
              : `<a class="btn btn-primary" href="#/register">Build my profile</a><a class="btn btn-secondary" href="#/discover">Explore opportunities</a>`}
          </div>
          <div class="hero-trust">
            <span class="trust-pill"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3 7.5-7 9-4-1.5-7-4-7-9V6l7-3z"/><path d="M9 12l2 2 4-5"/></svg> No fake guarantees</span>
            <span class="trust-pill"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg> Deadline reminders</span>
            <span class="trust-pill"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"/></svg> Plain-language guidance</span>
          </div>
        </div>
        <div class="hero-panel" aria-label="Example of form readiness">
          <div class="panel-card">
            <div class="panel-card-header">
              <div>
                <p class="panel-kicker">Form readiness</p>
                <h3>Rhine Technical University</h3>
                <p class="muted small">MSc Computer Science &middot; Germany</p>
              </div>
              <div class="readiness-ring" aria-hidden="true"><span>72%</span></div>
            </div>
            <div class="panel-rows">
              ${previewRow('Full name (passport)', 'Amina Rahman', 'filled')}
              ${previewRow('Date of birth', '14/05/2003', 'converted')}
              ${previewRow('IELTS score', '6.5 (Overall)', 'filled')}
              ${previewRow('Passport number', 'Missing — add in profile', 'missing')}
              ${previewRow('Motivation letter', 'Document needed', 'document')}
            </div>
            <div class="panel-footer">
              <span class="muted small">We show what's ready, what to check, and what's missing.</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">How it works</p>
            <h2>One profile. Many applications. Less confusion.</h2>
          </div>
        </div>
        <div class="grid-4">
          ${featureCard('1', 'Build your profile', 'Enter your details once in a guided wizard. We save as you go.')}
          ${featureCard('2', 'See what fits', 'Get explainable match scores and honest trust signals for every listing.')}
          ${featureCard('3', 'Fill forms confidently', 'Open a university form and see it pre-filled, with plain guidance for missing fields.')}
          ${featureCard('4', 'Apply with support', 'Write drafts, build a CV, track deadlines, and ask the chatbot when you are stuck.')}
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="container">
        <div class="section-head row-between">
          <div>
            <p class="eyebrow">Explore</p>
            <h2>Start with a direction</h2>
            <p class="muted">Sample opportunities for demo. Always confirm on the official website.</p>
          </div>
          <a class="btn btn-secondary" href="#/discover">See all</a>
        </div>
        <div class="grid-3">
          ${homeListingCard('Germany', 'Low/No tuition options', 'Many public programs have low tuition. Check blocked-account and language rules.', '#/discover?country=Germany')}
          ${homeListingCard('United Kingdom', 'Masters scholarships', 'Find funded masters programs and learn what "conditional offer" means.', '#/discover?country=UK')}
          ${homeListingCard('Canada', 'Research &amp; funding', 'Explore programs where professors and funding matter early.', '#/discover?country=Canada')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container trust-banner">
        <div>
          <p class="eyebrow">Trust Center</p>
          <h2>Scam protection is built in.</h2>
          <p class="muted">We flag risky signals, show source links, and never promise guaranteed admission or visas.</p>
        </div>
        <div class="trust-banner-actions">
          <a class="btn btn-primary" href="#/trust">Check a message</a>
          <a class="btn btn-ghost" href="#/guides/scam">Learn the red flags</a>
        </div>
      </div>
    </section>
  `);
}

function previewRow(label, value, status) {
  const labels = { filled: 'Filled', converted: 'Check', missing: 'Missing', document: 'Document' };
  return `<div class="preview-row status-${status}">
    <span class="preview-icon" aria-hidden="true">${statusIcon(status)}</span>
    <span class="preview-label">${escapeHTML(label)}</span>
    <span class="preview-value">${escapeHTML(value)}</span>
    <span class="badge badge-status badge-${status}">${statusIcon(status)}${labels[status]}</span>
  </div>`;
}
function featureCard(num, title, body) {
  return `<div class="card feature-card">
    <div class="feature-num" aria-hidden="true">${num}</div>
    <h3>${escapeHTML(title)}</h3>
    <p class="muted">${escapeHTML(body)}</p>
  </div>`;
}
function homeListingCard(country, title, body, href) {
  return `<a class="card card-link country-card" href="${href}">
    <p class="eyebrow">${escapeHTML(country)}</p>
    <h3>${escapeHTML(title)}</h3>
    <p class="muted">${body}</p>
    <span class="card-link-cta">Explore <span aria-hidden="true">&rarr;</span></span>
  </a>`;
}

function placeholderPage(title, message, cta) {
  setPageTitle(title);
  return pageShell(`
    <section class="section">
      <div class="container narrow">
        <p class="eyebrow">ScholarPath</p>
        <h1>${escapeHTML(title)}</h1>
        <p class="lead">${escapeHTML(message)}</p>
        ${cta ? `<div class="mt-4">${cta}</div>` : ''}
      </div>
    </section>`);
}

function loginPage() {
  setPageTitle('Log in');
  return pageShell(`
    <section class="section">
      <div class="container auth-layout">
        <div class="auth-copy">
          <p class="eyebrow">Welcome back</p>
          <h1>Log in to your journey.</h1>
          <p class="muted">Pick up where you left off — your profile, saved opportunities, and applications are here.</p>
          <div class="auth-aside card">
            <h4>Demo accounts</h4>
            <p class="small muted">Applicant: <code>demo@scholarpath.local</code> / <code>Demo@12345</code></p>
            <p class="small muted">Admin: <code>admin@scholarpath.local</code> / <code>Admin@12345</code></p>
            <p class="small muted mt-3">These accounts are for demonstration only. Your data stays in this browser. Do not enter sensitive details such as a real passport number on a public demo.</p>
          </div>
        </div>
        <div class="card auth-card">
          <form id="login-form" novalidate>
            <div class="field">
              <label for="login-email">Email</label>
              <input id="login-email" name="email" type="email" autocomplete="email" required placeholder="you@example.com">
              <p class="field-error" id="err-login-email" aria-live="polite"></p>
            </div>
            <div class="field">
              <label for="login-password">Password</label>
              <input id="login-password" name="password" type="password" autocomplete="current-password" required placeholder="Your password">
              <p class="field-error" id="err-login-password" aria-live="polite"></p>
            </div>
            <p class="field-error" id="err-login-form" aria-live="polite"></p>
            <button type="submit" class="btn btn-primary btn-block">Log in</button>
          </form>
          <p class="auth-switch">New here? <a href="#/register">Create an account</a></p>
        </div>
      </div>
    </section>`);
}

function registerPage() {
  setPageTitle('Create account');
  return pageShell(`
    <section class="section">
      <div class="container auth-layout">
        <div class="auth-copy">
          <p class="eyebrow">Start your journey</p>
          <h1>Build one profile. Use it everywhere.</h1>
          <p class="muted">Create a free account to save your profile, pre-fill forms, track applications, and get honest guidance.</p>
          <ul class="check-list">
            <li><span class="check" aria-hidden="true">${statusIcon('filled')}</span> No payment needed</li>
            <li><span class="check" aria-hidden="true">${statusIcon('filled')}</span> Your data stays in this browser (demo)</li>
            <li><span class="check" aria-hidden="true">${statusIcon('filled')}</span> Export or delete your data anytime</li>
          </ul>
          <p class="notice mt-4 small"><strong>Public demo:</strong> keep sensitive details (passport number, ID numbers) out of the demo. Use sample values.</p>
        </div>
        <div class="card auth-card">
          <form id="register-form" novalidate>
            <div class="field">
              <label for="reg-name">Full name</label>
              <input id="reg-name" name="name" type="text" autocomplete="name" required placeholder="As on your passport">
              <p class="field-error" id="err-name" aria-live="polite"></p>
            </div>
            <div class="field">
              <label for="reg-email">Email</label>
              <input id="reg-email" name="email" type="email" autocomplete="email" required placeholder="you@example.com">
              <p class="field-error" id="err-email" aria-live="polite"></p>
            </div>
            <div class="field">
              <label for="reg-password">Password</label>
              <input id="reg-password" name="password" type="password" autocomplete="new-password" required placeholder="At least 8 characters">
              <p class="field-hint">Use at least 8 characters with letters and a number.</p>
              <p class="field-error" id="err-password" aria-live="polite"></p>
            </div>
            <div class="field">
              <label for="reg-confirm">Confirm password</label>
              <input id="reg-confirm" name="confirmPassword" type="password" autocomplete="new-password" required placeholder="Type password again">
              <p class="field-error" id="err-confirmPassword" aria-live="polite"></p>
            </div>
            <p class="field-error" id="err-form" aria-live="polite"></p>
            <button type="submit" class="btn btn-primary btn-block">Create account</button>
          </form>
          <p class="auth-switch">Already have an account? <a href="#/login">Log in</a></p>
        </div>
      </div>
    </section>`);
}

function attachAuthHandlers() {
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors(loginForm);
      const email = loginForm.email.value;
      const password = loginForm.password.value;
      const res = await login({ email, password });
      if (!res.ok) { showErrors(res.errors, 'login-'); return; }
      toast('Welcome back!', 'success');
      applyTheme(); renderNav();
      const redirect = getRedirectAfterLogin();
      navigate(redirect ? redirect.replace(/^#/, '') : (res.user.role === 'admin' ? '/admin' : '/dashboard'));
    });
  }
  const regForm = document.getElementById('register-form');
  if (regForm) {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors(regForm);
      const payload = {
        name: regForm.name.value,
        email: regForm.email.value,
        password: regForm.password.value,
        confirmPassword: regForm.confirmPassword.value
      };
      const res = await register(payload);
      if (!res.ok) { showErrors(res.errors); return; }
      toast('Account created. Let’s build your profile.', 'success');
      applyTheme(); renderNav();
      navigate('/profile');
    });
  }
}

function clearErrors(form) {
  form.querySelectorAll('.field-error').forEach(el => { el.textContent = ''; });
  form.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
}
function showErrors(errors, prefix = '') {
  for (const [key, msg] of Object.entries(errors || {})) {
    const el = document.getElementById(`err-${prefix}${key}`) || document.getElementById(`err-${key}`);
    if (el) el.textContent = msg;
    const input = document.getElementById(prefix ? `${prefix}${key}` : (key === 'confirmPassword' ? 'reg-confirm' : `reg-${key}`)) || document.getElementById(`login-${key}`);
    if (input) input.classList.add('input-error');
  }
}

/* ---------- Autofill / Forms (M3) ---------- */
function discoverPage() {
  setPageTitle('Discover opportunities');
  const user = getCurrentUser();
  const listings = getAllListings();
  const savedSet = getSavedListingIds(user ? user.id : null);
  const params = new URLSearchParams((location.hash.split('?')[1] || ''));
  const f = {
    q: params.get('q') || '',
    country: params.get('country') || '',
    level: params.get('level') || '',
    field: params.get('field') || '',
    funding: params.get('funding') || '',
    trust: params.get('trust') || '',
    sort: params.get('sort') || 'deadline'
  };
  const countries = [...new Set(listings.map(l => l.country).filter(Boolean))].sort();
  const levels = [...new Set(listings.map(l => l.level).filter(Boolean))].sort();
  const fields = [...new Set(listings.map(l => l.field).filter(Boolean))].sort();
  const fundings = [...new Set(listings.map(l => l.fundingType).filter(Boolean))].sort();
  const trusts = ['High','Medium','Low','Unverified'];
  let filtered = filterListings(listings, f);
  filtered = sortListings(filtered, f.sort);
  return pageShell(`
    <section class="section">
      <div class="container">
        <div class="page-header">
          <div>
            <p class="eyebrow">Discover</p>
            <h1>Find scholarships and universities.</h1>
            <p class="muted">Sample data for demo. Always verify requirements and deadlines on official websites.</p>
          </div>
        </div>
        <form id="discover-filters" class="discover-filters card mt-4" novalidate>
          <div class="discover-filters-grid">
            <div class="field field-flush">
              <label for="df_q">Search</label>
              <input id="df_q" name="q" type="text" value="${escapeHTML(f.q)}" placeholder="Title, country, field...">
            </div>
            <div class="field field-flush">
              <label for="df_country">Country</label>
              <select id="df_country" name="country">
                <option value="">All</option>
                ${countries.map(c => `<option value="${escapeHTML(c)}" ${f.country===c?'selected':''}>${escapeHTML(c)}</option>`).join('')}
              </select>
            </div>
            <div class="field field-flush">
              <label for="df_level">Degree level</label>
              <select id="df_level" name="level">
                <option value="">All</option>
                ${levels.map(c => `<option value="${escapeHTML(c)}" ${f.level===c?'selected':''}>${escapeHTML(c)}</option>`).join('')}
              </select>
            </div>
            <div class="field field-flush">
              <label for="df_field">Field</label>
              <select id="df_field" name="field">
                <option value="">All</option>
                ${fields.map(c => `<option value="${escapeHTML(c)}" ${f.field===c?'selected':''}>${escapeHTML(c)}</option>`).join('')}
              </select>
            </div>
            <div class="field field-flush">
              <label for="df_funding">Funding</label>
              <select id="df_funding" name="funding">
                <option value="">All</option>
                ${fundings.map(c => `<option value="${escapeHTML(c)}" ${f.funding===c?'selected':''}>${escapeHTML(c)}</option>`).join('')}
              </select>
            </div>
            <div class="field field-flush">
              <label for="df_trust">Trust level</label>
              <select id="df_trust" name="trust">
                <option value="">All</option>
                ${trusts.map(c => `<option value="${c}" ${f.trust===c?'selected':''}>${c}</option>`).join('')}
              </select>
            </div>
            <div class="field field-flush">
              <label for="df_sort">Sort by</label>
              <select id="df_sort" name="sort">
                <option value="deadline" ${f.sort==='deadline'?'selected':''}>Closest deadline</option>
                <option value="match" ${f.sort==='match'?'selected':''}>Best match</option>
                <option value="title" ${f.sort==='title'?'selected':''}>Title (A-Z)</option>
              </select>
            </div>
          </div>
          <div class="row gap-3 mt-4 wrap">
            <button class="btn btn-primary btn-sm" type="submit">Apply filters</button>
            <a class="btn btn-ghost btn-sm" href="#/discover">Clear</a>
            <span class="muted small">${filtered.length} result${filtered.length===1?'':'s'}</span>
          </div>
        </form>
        <div class="grid-3 mt-5" id="discover-grid">
          ${filtered.length ? filtered.map(l => listingCardHTML(l, savedSet)).join('') : `<div class="card empty-state grid-full"><h3>No matches found</h3><p class="muted mt-3">Try removing a filter or using different keywords.</p><div class="mt-4"><a class="btn btn-primary" href="#/discover">Clear all filters</a></div></div>`}
        </div>
      </div>
    </section>
  `);
}

function listingDetailPage({ params }) {
  const l = getAllListings(true).find(x => x.id === params.id);
  setPageTitle(l ? l.title : 'Listing not found');
  if (!l) return pageShell(`<section class="section"><div class="container narrow"><h1>Listing not found</h1><p class="muted">This listing does not exist.</p><a class="btn btn-primary" href="#/discover">Back to Discover</a></div></section>`);
  const m = getListingMatch(l);
  const trust = trustBadgeMeta(l.trustLevel);
  const user = getCurrentUser();
  const savedSet = getSavedListingIds(user ? user.id : null);
  const isSaved = savedSet.has(l.id);
  return pageShell(`
    <section class="section">
      <div class="container">
        <p class="eyebrow"><a href="#/discover" class="muted">Discover</a> / ${escapeHTML(l.country)}</p>
        <div class="page-header mt-3">
          <div>
            <div class="row gap-3 wrap">
              <span class="badge ${trust.cls}">Trust: ${escapeHTML(trust.text)}</span>
              ${l.isSample ? '<span class="badge badge-muted">Sample data</span>' : ''}
              ${m ? `<span class="badge ${m.percent>=70?'badge-success':m.percent>=40?'badge-warn':'badge-soft'}">Match: ${m.percent}%</span>` : '<span class="badge badge-muted">Sign in to see match</span>'}
            </div>
            <h1 class="mt-3">${escapeHTML(l.title)}</h1>
            <p class="muted">${escapeHTML(l.description || '')}</p>
          </div>
          <div class="row gap-3 wrap">
            <button class="btn btn-secondary" id="btn-save-detail" data-listing-id="${escapeHTML(l.id)}" aria-pressed="${isSaved}">${isSaved ? '★ Saved' : '☆ Save'}</button>
            ${user ? `<button class="btn btn-secondary" id="btn-track-listing" data-listing-id="${escapeHTML(l.id)}" type="button">Add to tracker</button>` : ''}
            ${l.sourceUrl ? `<a class="btn btn-primary" href="${escapeHTML(l.sourceUrl)}" target="_blank" rel="noopener noreferrer">Open official site</a>` : ''}
          </div>
        </div>
        <div class="grid-2 mt-5">
          <div class="card">
            <h3>Overview</h3>
            <div class="kv-list mt-4">
              <div class="kv"><span class="muted">Country</span><strong>${escapeHTML(l.country || '—')}</strong></div>
              <div class="kv"><span class="muted">Degree level</span><strong>${escapeHTML(l.level || '—')}</strong></div>
              <div class="kv"><span class="muted">Field</span><strong>${escapeHTML(l.field || 'Any')}</strong></div>
              <div class="kv"><span class="muted">Funding</span><strong>${escapeHTML(l.fundingType || '—')}</strong></div>
              <div class="kv"><span class="muted">Deadline</span><strong>${escapeHTML(l.deadline ? formatDate(l.deadline) : 'Not stated')}</strong></div>
              <div class="kv"><span class="muted">Source</span><strong>${l.sourceUrl ? `<a href="${escapeHTML(l.sourceUrl)}" target="_blank" rel="noopener noreferrer">Official link</a>` : 'Not provided'}</strong></div>
            </div>
          </div>
          <div class="card">
            <h3>Match details</h3>
            ${m ? `
              <p class="muted small">Score is rule-based and explainable. It is not a guarantee.</p>
              <div class="mt-4">
                <strong>Met</strong>
                <ul class="check-list mt-3">${m.reasons.met.length ? m.reasons.met.map(x=>`<li><span class="check">✓</span><span>${escapeHTML(x)}</span></li>`).join('') : '<li class="muted">None listed.</li>'}</ul>
              </div>
              <div class="mt-4">
                <strong>Missing / needs attention</strong>
                <ul class="check-list mt-3">${m.reasons.missing.length ? m.reasons.missing.map(x=>`<li><span class="check">!</span><span>${escapeHTML(x)}</span></li>`).join('') : '<li class="muted">None detected.</li>'}</ul>
              </div>
              <div class="mt-4">
                <strong>Unknown / check yourself</strong>
                <ul class="check-list mt-3">${m.reasons.unknown.length ? m.reasons.unknown.map(x=>`<li><span class="check">?</span><span>${escapeHTML(x)}</span></li>`).join('') : '<li class="muted">None.</li>'}</ul>
              </div>
              ${m.reasons.tips.length ? `<div class="notice mt-4"><strong>Next steps</strong><ul class="check-list mt-3">${m.reasons.tips.map(x=>`<li><span class="check">→</span><span>${escapeHTML(x)}</span></li>`).join('')}</ul></div>` : ''}
            ` : `<p class="muted">Log in and complete your profile to see an explainable match score.</p><a class="btn btn-primary mt-4" href="#/login">Log in</a>`}
          </div>
        </div>
        ${l.isSample ? '<div class="notice mt-5"><strong>Sample listing:</strong> This is demo data. Always verify deadlines, fees, and requirements on the official website before applying.</div>' : ''}
      </div>
    </section>
  `);
}

function trustPage() {
  setPageTitle('Trust Center');
  return pageShell(`
    <section class="section">
      <div class="container">
        <div class="page-header">
          <div>
            <p class="eyebrow">Trust Center</p>
            <h1>Spot scams before they cost you.</h1>
            <p class="muted">Paste a message, offer letter text, or email content. We check for common red flags (rule-based). Always verify on official websites.</p>
          </div>
        </div>
        <div class="grid-2 mt-5">
          <div class="card">
            <h3>Scam checker</h3>
            <div class="field mt-4">
              <label for="scam-text">Paste the message</label>
              <textarea id="scam-text" rows="8" placeholder="Example: Congratulations! You won a full scholarship. Pay 500 USD to our agent via bKash to confirm..."></textarea>
            </div>
            <button class="btn btn-primary" id="btn-scam-check" type="button">Check for red flags</button>
          </div>
          <div class="card" id="scam-result">
            <h3>Result</h3>
            <p class="muted">Paste text and click “Check for red flags”.</p>
          </div>
        </div>
        <div class="card mt-5">
          <h3>Report a suspicious listing</h3>
          <p class="muted mt-3">Found something that looks wrong? Report it (saved locally in this demo).</p>
          <form id="report-form" class="mt-4" novalidate>
            <div class="form-grid">
              <div class="field">
                <label for="report-listing">Listing (optional)</label>
                <select id="report-listing">
                  <option value="">General report</option>
                  ${getAllListings().slice(0,30).map(l=>`<option value="${escapeHTML(l.id)}">${escapeHTML(l.title)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="report-reason">Reason</label>
                <select id="report-reason" required>
                  <option value="Scam or fraud">Scam or fraud</option>
                  <option value="Asks for payment">Asks for payment</option>
                  <option value="Wrong/misleading info">Wrong or misleading info</option>
                  <option value="Duplicate">Duplicate</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div class="field span-2">
                <label for="report-details">Details</label>
                <textarea id="report-details" rows="4" placeholder="What looks wrong? Include links or messages if safe."></textarea>
              </div>
            </div>
            <button class="btn btn-secondary" type="submit">Submit report</button>
          </form>
        </div>
      </div>
    </section>
  `);
}

function guidesPage() {
  setPageTitle('Guides');
  const guides = getGuides();
  return pageShell(`
    <section class="section">
      <div class="container">
        <div class="page-header">
          <div>
            <p class="eyebrow">Guides</p>
            <h1>Practical guides for your journey.</h1>
            <p class="muted">Plain-language help for forms, interviews, offers, and communication.</p>
          </div>
        </div>
        <div class="grid-3 mt-5">
          ${guides.map(g => `
            <a class="card card-link" href="#/guides/${encodeURIComponent(g.id)}">
              <p class="eyebrow">${escapeHTML((g.tags||[]).join(' · '))}</p>
              <h3 class="mt-3">${escapeHTML(g.title)}</h3>
              <p class="muted mt-3">${escapeHTML(g.summary)}</p>
              <span class="card-link-cta">Read guide <span aria-hidden="true">&rarr;</span></span>
            </a>`).join('')}
        </div>
      </div>
    </section>
  `);
}

function guideDetailPage({ params }) {
  const g = getGuideById(params.slug);
  if (!g) {
    setPageTitle('Guide not found');
    return pageShell(`<section class="section"><div class="container narrow"><h1>Guide not found</h1><p class="muted">This guide does not exist.</p><a class="btn btn-primary" href="#/guides">All guides</a></div></section>`);
  }
  setPageTitle(g.title);
  return pageShell(`
    <section class="section">
      <div class="container narrow">
        <p class="eyebrow"><a href="#/guides" class="muted">Guides</a></p>
        <h1>${escapeHTML(g.title)}</h1>
        <p class="lead">${escapeHTML(g.summary)}</p>
        <div class="mt-5">
          ${g.content.map(block => `
            <div class="card mt-4">
              <h3>${escapeHTML(block.h)}</h3>
              ${block.p ? `<p class="muted mt-3">${escapeHTML(block.p)}</p>` : ''}
              ${block.list ? `<ul class="check-list mt-3">${block.list.map(li => `<li><span class="check">•</span><span>${escapeHTML(li)}</span></li>`).join('')}</ul>` : ''}
            </div>`).join('')}
        </div>
        <div class="mt-5"><a class="btn btn-secondary" href="#/guides">Back to guides</a></div>
      </div>
    </section>
  `);
}

function formsListPage() {
  setPageTitle('University forms');
  const user = getCurrentUser();
  const templates = getTemplates();
  const profile = user ? storage.getProfileByUser(user.id) : null;
  return pageShell(`
    <section class="section">
      <div class="container">
        <div class="page-header">
          <div>
            <p class="eyebrow">Autofill engine</p>
            <h1>University form templates</h1>
            <p class="muted">Pick a system to see a pre-filled preview from your master profile. Always confirm on the official website.</p>
          </div>
          ${user ? '<a class="btn btn-secondary" href="#/profile">Update profile</a>' : '<a class="btn btn-primary" href="#/register">Build profile first</a>'}
        </div>
        <div class="notice mt-4">
          <strong>Honest limit:</strong> ScholarPath shows a pre-filled preview and checklist. It cannot submit to real university portals. Use this to prepare your answers, then copy them into the official form.
        </div>
        <div class="grid-3 mt-5">
          ${templates.map(t => {
            const ev = profile ? evaluateTemplate(t, profile) : null;
            return `
            <a class="card card-link" href="#/forms/${encodeURIComponent(t.id)}">
              <div class="row-between gap-3">
                <p class="eyebrow">${escapeHTML(t.country)}</p>
                ${ev ? `<span class="badge ${ev.percent>=80?'badge-success':ev.percent>=50?'badge-warn':'badge-soft'}">${ev.percent}% ready</span>` : `<span class="badge badge-soft">Template</span>`}
              </div>
              <h3 class="mt-3">${escapeHTML(t.name)}</h3>
              <p class="muted small mt-3">${escapeHTML(t.note)}</p>
              <div class="meta-row mt-4">
                <span class="muted small">Source: ${escapeHTML(new URL(t.sourceUrl).hostname)}</span>
                <span class="muted small">Checked: ${escapeHTML(t.sourceDate)}</span>
              </div>
              <span class="card-link-cta">Open form <span aria-hidden="true">&rarr;</span></span>
            </a>`;
          }).join('')}
        </div>
      </div>
    </section>`);
}

function formDetailPage({ params }) {
  const user = getCurrentUser();
  const template = getTemplateById(params.id);
  if (!template) {
    setPageTitle('Form not found');
    return pageShell(`<section class="section"><div class="container narrow"><h1>Template not found</h1><p class="muted">This form template does not exist.</p><a class="btn btn-primary" href="#/forms">Back to forms</a></div></section>`);
  }
  setPageTitle(template.name);
  const profile = user ? (storage.getProfileByUser(user.id) || { userId: user.id, personal:{},contact:{},passport:{},family:{},education:[],tests:[],experience:[],referees:[],statements:{},funding:{},preferences:{},documents:[] }) : null;
  if (!user) {
    return pageShell(`<section class="section"><div class="container narrow"><p class="eyebrow">${escapeHTML(template.country)}</p><h1>${escapeHTML(template.name)}</h1><p class="lead">Log in and complete your profile to see this form pre-filled.</p><div class="mt-4 row gap-3"><a class="btn btn-primary" href="#/login">Log in</a><a class="btn btn-secondary" href="#/register">Create account</a></div></div></section>`);
  }
  const ev = evaluateTemplate(template, profile);
  const missing = missingFieldsReport(ev);
  return pageShell(`
    <section class="section">
      <div class="container">
        <div class="page-header">
          <div>
            <p class="eyebrow"><a href="#/forms" class="muted">Forms</a> / ${escapeHTML(template.country)}</p>
            <h1>${escapeHTML(template.name)}</h1>
            <p class="muted">${escapeHTML(template.note)}</p>
            <p class="small mt-3"><span class="muted">Source:</span> <a href="${escapeHTML(template.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(template.sourceUrl)}</a> <span class="muted">(checked ${escapeHTML(template.sourceDate)})</span></p>
          </div>
          <div class="row gap-3 wrap">
            <button class="btn btn-secondary" id="btn-copy-form">Copy summary</button>
            <button class="btn btn-secondary" id="btn-print-form">Print / Save PDF</button>
          </div>
        </div>

        <div class="grid-3 mt-5">
          ${statCard('Readiness', ev.percent + '%', 'Based on fields that are filled or need review.')}
          ${statCard('Needs review', String(ev.counts.converted), 'Auto-converted values (date/GPA/name). Check before using.')}
          ${statCard('Missing', String(ev.counts.missing + ev.counts.document), 'Missing fields or documents to prepare.')}
        </div>

        <div class="notice mt-5">
          <strong>Status guide:</strong>
          <span class="badge badge-filled">${statusIcon('filled')}Filled</span> ready from profile
          <span class="badge badge-converted">${statusIcon('converted')}Check</span> converted, review it
          <span class="badge badge-missing">${statusIcon('missing')}Missing</span> add in profile
          <span class="badge badge-document">${statusIcon('document')}Document</span> prepare/upload separately
        </div>

        <div class="form-layout mt-5">
          <div class="form-main">
            ${ev.sections.map(sec => `
              <div class="card mt-4">
                <div class="card-header-row">
                  <h3>${escapeHTML(sec.title)}</h3>
                  <span class="muted small">${sec.fields.filter(f=>f.status==='filled'||f.status==='converted').length}/${sec.fields.length} ready</span>
                </div>
                <div class="field-rows">
                  ${sec.fields.map(f => renderFieldRow(f, template.id)).join('')}
                </div>
              </div>`).join('')}
          </div>
          <aside class="form-side">
            <div class="card sticky-side">
              <h3>Missing / to prepare</h3>
              ${missing.length ? `<ul class="missing-list mt-3">${missing.map(m => `
                <li class="missing-item">
                  <span class="badge ${m.status==='missing'?'badge-missing':'badge-document'}">${statusIcon(m.status)}${m.status==='missing'?'Missing':'Document'}</span>
                  <div><strong class="small">${escapeHTML(m.label)}</strong><p class="muted small">${escapeHTML(m.how || m.help || '')}</p></div>
                </li>`).join('')}</ul>` : `<p class="muted mt-3">Nothing missing. Review converted fields and confirm on the official form.</p>`}
              <div class="mt-5">
                <a class="btn btn-primary btn-block" href="#/profile">Fix in profile</a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>`);
}

function renderFieldRow(f, templateId) {
  const statusLabels = { filled:'Filled', converted:'Check', missing:'Missing', 'needs-document':'Document' };
  const status = f.status;
  const label = statusLabels[status] || status;
  const canInlineFix = !!f.profileKey && (status === 'missing' || status === 'converted');
  return `
    <div class="field-row status-${status}" data-field-id="${escapeHTML(f.id)}">
      <div class="field-row-top">
        <div class="field-row-label">
          <span class="field-name">${escapeHTML(f.label)}${f.required ? ' <span class="req" aria-label="required">*</span>' : ''}</span>
          <p class="muted small">${escapeHTML(f.help || '')}</p>
        </div>
        <span class="badge badge-status badge-${status === 'needs-document' ? 'document' : status}">${statusIcon(status)}${label}</span>
      </div>
      <div class="field-row-value">
        <div class="value-box ${status==='missing' || status==='needs-document' ? 'value-empty' : ''}" id="val-${escapeHTML(f.id)}">${f.value ? escapeHTML(f.value) : '<span class="muted">No value yet</span>'}</div>
        <div class="field-row-actions">
          ${f.value ? `<button class="btn btn-ghost btn-sm" data-copy-value="${escapeHTML(f.id)}">Copy</button>` : ''}
          ${canInlineFix ? `<button class="btn btn-ghost btn-sm" data-fix-field="${escapeHTML(f.id)}" data-template="${escapeHTML(templateId)}">Fix & save</button>` : ''}
        </div>
      </div>
      <div class="field-row-meta">
        ${f.why ? `<span class="small muted"><strong>Why:</strong> ${escapeHTML(f.why)}</span>` : ''}
        ${f.how ? `<span class="small muted"><strong>How:</strong> ${escapeHTML(f.how)}</span>` : ''}
        ${f.note ? `<span class="small note-warn"><strong>Note:</strong> ${escapeHTML(f.note)}</span>` : ''}
      </div>
      <div class="inline-fix" id="fix-${escapeHTML(f.id)}" hidden></div>
    </div>`;
}

function writingPage() {
  setPageTitle('Writing assistant');
  const types = getWritingTypes();
  const drafts = getDrafts().slice(0, 10);
  const qp = new URLSearchParams(location.hash.split('?')[1] || '');
  const user = getCurrentUser();
  const profile = user ? storage.getProfileByUser(user.id) : null;
  const prof = qp.get('prof') ? getProfessors().find(x => x.id === qp.get('prof')) : null;
  const appId = qp.get('app') && getApplication(qp.get('app')) ? qp.get('app') : '';
  const presetType = prof ? 'approach' : (types.some(x => x.id === qp.get('type')) ? qp.get('type') : 'sop');
  const profileThin = !profile || !(profile.statements?.about || profile.statements?.goals) || !(profile.personal?.givenName);
  return pageShell(`
    <section class="section">
      <div class="container">
        <div class="page-header">
          <div>
            <p class="eyebrow">Writing assistant</p>
            <h1>Draft letters and statements.</h1>
            <p class="muted">Use your profile facts. Replace [placeholders] with real details in your own words.</p>
          </div>
        </div>
        ${profileThin ? `<div class="notice mt-4"><strong>Your profile is still thin.</strong> Drafts use your name, background and goals. Until you add them, you will see [placeholders] and nothing is invented. <a href="#/profile?step=statements">Add your goals</a></div>` : ''}
        ${prof ? `<div class="notice mt-4" id="w-prof-note" data-prof-id="${escapeHTML(prof.id)}"><strong>Approach letter for ${escapeHTML(prof.name || 'this professor')}</strong>${prof.university ? ` at ${escapeHTML(prof.university)}` : ''}. Add the specific paper or topic you read before you send it.</div>` : ''}
        ${appId ? `<div class="notice mt-4" id="w-app-note" data-app-id="${escapeHTML(appId)}">This draft will be linked to your application when you save it.</div>` : ''}
        <div class="notice mt-4"><strong>Note:</strong> This generates a draft to help you start. Admissions teams want your own voice — edit carefully and never add achievements you do not have.</div>
        <div class="grid-2 mt-5">
          <div class="card">
            <h3>Create a draft</h3>
            <form id="writing-form" class="mt-4" novalidate>
              <div class="field">
                <label for="w_type">Document type</label>
                <select id="w_type" required>
                  ${types.map(t => `<option value="${escapeHTML(t.id)}" ${t.id === presetType ? 'selected' : ''}>${escapeHTML(t.label)}</option>`).join('')}
                </select>
              </div>
              <div class="form-grid">
                <div class="field"><label for="w_uni">University (optional)</label><input id="w_uni" type="text" value="${escapeHTML(prof?.university || '')}" placeholder="e.g., TU Munich"></div>
                <div class="field"><label for="w_program">Program (optional)</label><input id="w_program" type="text" placeholder="e.g., MSc Computer Science"></div>
              </div>
              <div class="field">
                <label for="w_prompt">Key points (optional)</label>
                <textarea id="w_prompt" rows="4" maxlength="3000" placeholder="e.g., motivation, skills, why this program, financial need..."></textarea>
              </div>
              <button class="btn btn-primary" type="submit">Generate draft</button>
            </form>
          </div>
          <div class="card">
            <h3>Draft output</h3>
            <label class="visually-hidden" for="w_output">Draft text</label>
            <textarea id="w_output" rows="18" placeholder="Your draft will appear here."></textarea>
            <div class="row gap-3 mt-4 wrap">
              <button class="btn btn-secondary btn-sm" id="btn-w-copy" type="button">Copy</button>
              <button class="btn btn-secondary btn-sm" id="btn-w-save" type="button">Save draft</button>
            </div>
            <p class="muted small mt-3" id="w_count" aria-live="polite">0 words</p>
          </div>
        </div>
        <div class="card mt-5">
          <h3>Saved drafts</h3>
          ${drafts.length ? `<ul class="simple-list mt-3">${drafts.map(d => `<li class="simple-list-item"><span><strong>${escapeHTML((getWritingTypes().find(t=>t.id===d.type)||{}).label || d.type)}</strong><span class="muted small block">${escapeHTML(d.target?.university || 'No target')} ${d.target?.program ? '· '+escapeHTML(d.target.program) : ''}</span></span><button class="btn btn-ghost btn-sm" data-load-draft="${escapeHTML(d.id)}">Load</button></li>`).join('')}</ul>` : '<p class="muted mt-3">No saved drafts yet.</p>'}
        </div>
      </div>
    </section>
  `);
}

function cvPage() {
  setPageTitle('CV builder');
  const cv = buildCvData();
  const prefs = getCvPrefs();
  const text = renderCvText(cv, prefs);
  const empty = cvIsEmpty(cv);
  return pageShell(`
    <section class="section cv-page">
      <div class="container">
        <div class="page-header no-print">
          <div>
            <p class="eyebrow">CV builder</p>
            <h1>Generate a CV from your profile.</h1>
            <p class="muted">Pick a template, choose which sections to show and their order. Then print or save as PDF.</p>
          </div>
          <div class="row gap-3 wrap">
            <button class="btn btn-secondary" id="btn-cv-copy" type="button">Copy text</button>
            <button class="btn btn-primary" id="btn-cv-print" type="button">Print / Save PDF</button>
          </div>
        </div>
        ${empty ? `<div class="notice mt-4 no-print"><strong>Your profile has no CV details yet.</strong> Add education, experience or a short summary and they appear here. <a href="#/profile?step=education">Add education</a> &middot; <a href="#/profile?step=experience">Add experience</a> &middot; <a href="#/profile?step=statements">Add a summary</a></div>` : ''}
        <div class="cv-layout mt-5">
          <div class="cv-controls no-print">
            <div class="card">
              <h3>Template</h3>
              <fieldset class="cv-templates mt-3"><legend class="visually-hidden">CV template</legend>
                ${CV_TEMPLATES.map(tp => `<label class="cv-template-opt"><input type="radio" name="cv-template" value="${escapeHTML(tp.id)}" ${prefs.template === tp.id ? 'checked' : ''}><span><strong>${escapeHTML(tp.label)}</strong><span class="muted small block">${escapeHTML(tp.note)}</span></span></label>`).join('')}
              </fieldset>
              <p class="muted small mt-3">Changing the template resets the section order.</p>
            </div>
            <div class="card mt-4">
              <h3>Sections</h3>
              <ul class="cv-sections mt-3">
                ${prefs.order.map((id, i) => { const s = CV_SECTIONS.find(x => x.id === id); const shown = !prefs.hidden.includes(id); return `<li class="cv-section-row">
                  <label class="row gap-3 cv-section-label"><input type="checkbox" data-cv-toggle="${id}" ${shown ? 'checked' : ''}><span><strong>${escapeHTML(s.label)}</strong><span class="muted small block">${escapeHTML(s.tip)}</span></span></label>
                  <span class="row gap-3"><button class="icon-btn" type="button" data-cv-move="up" data-cv-id="${id}" aria-label="Move ${escapeHTML(s.label)} up" ${i === 0 ? 'disabled' : ''}>&uarr;</button><button class="icon-btn" type="button" data-cv-move="down" data-cv-id="${id}" aria-label="Move ${escapeHTML(s.label)} down" ${i === prefs.order.length - 1 ? 'disabled' : ''}>&darr;</button></span>
                </li>`; }).join('')}
              </ul>
            </div>
          </div>
          <div class="cv-preview-wrap">
            <h3 class="visually-hidden">Live preview</h3>
            <div class="card cv-preview" id="cv-preview">${renderCvHTML(cv, prefs)}</div>
          </div>
        </div>
        <div class="card mt-5 no-print">
          <label for="cv-text" class="small muted">Plain text version (editable, for pasting into forms)</label>
          <textarea id="cv-text" rows="14" class="mt-3">${escapeHTML(text)}</textarea>
          <p class="muted small mt-3">Keep it ATS-friendly: real text and simple headings. Edits here do not change the preview.</p>
        </div>
      </div>
    </section>
  `);
}

function professorsPage() {
  setPageTitle('Professor finder');
  const user = getCurrentUser();
  const p = user ? (storage.getProfileByUser(user.id) || {}) : {};
  const interests = (p.preferences?.interests || []).join(', ');
  const country = (p.preferences?.countries || [])[0] || '';
  const shortlist = getProfessors();
  return pageShell(`
    <section class="section">
      <div class="container">
        <div class="page-header">
          <div>
            <p class="eyebrow">Professor finder</p>
            <h1>Find and track professors.</h1>
            <p class="muted">We do not invent professors. Use the tools below to search and check fit, then save notes here.</p>
          </div>
        </div>
        <div class="grid-2 mt-5">
          <div class="card">
            <h3>Keyword fit checker</h3>
            <p class="muted small mt-3">Paste a professor’s research keywords/topics (or paper titles) to compare with your interests.</p>
            <div class="field mt-4">
              <label for="pf_user">Your interests (from profile)</label>
              <textarea id="pf_user" rows="3">${escapeHTML(interests)}</textarea>
            </div>
            <div class="field">
              <label for="pf_prof">Professor keywords/topics</label>
              <textarea id="pf_prof" rows="3" maxlength="3000" placeholder="e.g., machine learning, education technology, NLP"></textarea>
            </div>
            <button class="btn btn-secondary" id="btn-pf-check" type="button">Check fit</button>
            <div id="pf_result" class="mt-4" aria-live="polite"></div>
          </div>
          <div class="card">
            <h3>Search helper</h3>
            <p class="muted small mt-3">Build search links using your interests and target country.</p>
            <div class="field mt-4">
              <label for="pf_query">Search query</label>
              <input id="pf_query" type="text" value="${escapeHTML(interests || p.preferences?.fields?.[0] || '')}" placeholder="e.g., human computer interaction education">
            </div>
            <div class="field">
              <label for="pf_country">Country (optional)</label>
              <input id="pf_country" type="text" value="${escapeHTML(country)}" placeholder="e.g., Germany">
            </div>
            <div class="row gap-3 wrap" id="pf_links"></div>
            <p class="muted small mt-3">Tip: Open links, find professors, then save them in the shortlist.</p>
          </div>
        </div>
        <div class="card mt-5">
          <h3>Shortlist</h3>
          <form id="pf_form" class="form-grid mt-4" novalidate>
            <div class="field"><label for="ps_name">Name</label><input id="ps_name" type="text" placeholder="Prof. ..."></div>
            <div class="field"><label for="ps_uni">University</label><input id="ps_uni" type="text" placeholder="..."></div>
            <div class="field span-2"><label for="ps_link">Link</label><input id="ps_link" type="url" placeholder="https://..."></div>
            <div class="field span-2"><label for="ps_keywords">Keywords (comma separated)</label><input id="ps_keywords" type="text" placeholder="machine learning, NLP"></div>
            <div class="field span-2"><label for="ps_notes">Notes</label><textarea id="ps_notes" rows="2" placeholder="Fit, email status, last contact..."></textarea></div>
            <div class="field span-2"><button class="btn btn-primary" type="submit">Save to shortlist</button></div>
          </form>
          <div class="mt-5" id="pf_list">
            ${shortlist.length ? shortlist.map(s => `
              <div class="repeat-item">
                <div class="repeat-item-head">
                  <strong>${escapeHTML(s.name || 'Unnamed')}</strong>
                  <span class="row gap-3 wrap">
                    <a class="btn btn-primary btn-sm" href="#/writing?prof=${encodeURIComponent(s.id)}">Write approach letter</a>
                    <button class="btn btn-secondary btn-sm" data-edit-prof="${escapeHTML(s.id)}" type="button">Edit</button>
                    <button class="btn btn-ghost btn-sm" data-del-prof="${escapeHTML(s.id)}" type="button">Remove</button>
                  </span>
                </div>
                <p class="muted small">${escapeHTML(s.university || '—')}${s.link ? ` · <a href="${escapeHTML(s.link)}" target="_blank" rel="noopener noreferrer">Link</a>` : ''}</p>
                ${s.keywords ? `<p class="small mt-3"><strong>Keywords:</strong> ${escapeHTML(s.keywords)}</p>` : ''}
                ${s.notes ? `<p class="small mt-3">${escapeHTML(s.notes)}</p>` : ''}
              </div>`).join('') : '<div class="empty-state"><p><strong>No professors saved yet.</strong></p><p class="muted mt-3">Use the search helper above to find professors, then save them here with notes.</p></div>'}
          </div>
        </div>
      </div>
    </section>
  `);
}

function chartCard(title, series, ariaTitle) {
  return `<div class="card chart-card">
    <h3>${escapeHTML(title)}</h3>
    <div class="mt-3">${barChartSVG(series, { title: ariaTitle || title })}</div>
    <details class="mt-3"><summary>Show as table</summary>
      <div class="table-wrap mt-3"><table class="table"><caption class="visually-hidden">${escapeHTML(title)}</caption><thead><tr><th scope="col">Category</th><th scope="col">Count</th></tr></thead><tbody>
      ${series.map(s => `<tr><td>${escapeHTML(s.label)}</td><td>${s.value}</td></tr>`).join('')}
      </tbody></table></div>
    </details>
  </div>`;
}

function adminPage() {
  setPageTitle('Admin panel');
  const stats = getAdminStats();
  const users = getAllUsers();
  const listings = getAllListings(true);
  const titleById = Object.fromEntries(listings.map(l => [l.id, l.title]));
  const reports = storage.getAll('reports').slice().reverse().slice(0, 30);
  const charts = getChartSeries(stats, APP_STATUSES);
  const templates = getTemplates();
  const me = getCurrentUser();
  return pageShell(`
    <section class="section">
      <div class="container">
        <div class="page-header">
          <div>
            <p class="eyebrow">Admin</p>
            <h1>Admin panel</h1>
            <p class="muted">Manage listings and users, review reports and edit form templates (demo data).</p>
          </div>
        </div>
        <div class="grid-4 mt-5">
          <div class="card stat-card"><p class="stat-label">Users</p><p class="stat-value">${stats.totalUsers}</p><p class="muted small">${stats.totalApplicants} applicants, ${stats.totalAdmins} admins</p></div>
          <div class="card stat-card"><p class="stat-label">Listings</p><p class="stat-value">${stats.totalListings}</p><p class="muted small">High: ${stats.byTrust.High||0}, Med: ${stats.byTrust.Medium||0}, Low: ${stats.byTrust.Low||0}</p></div>
          <div class="card stat-card"><p class="stat-label">Open reports</p><p class="stat-value">${stats.reportsOpen}</p><p class="muted small">${stats.reportsTotal} total</p></div>
          <div class="card stat-card"><p class="stat-label">Applications</p><p class="stat-value">${Object.values(stats.byStatus).reduce((a,b)=>a+b,0)}</p><p class="muted small">Across all users</p></div>
        </div>
        <div class="grid-2 mt-5">
          ${chartCard('Users', charts.users)}
          ${chartCard('Listings by trust level', charts.trust)}
          ${chartCard('Applications by status', charts.applications)}
          ${chartCard('Reports: open vs resolved', charts.reports)}
        </div>
        <div class="grid-2 mt-5">
          <div class="card">
            <h3>Users</h3>
            <div class="table-wrap mt-4">
              <table class="table"><caption class="visually-hidden">Users</caption><thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>
                ${users.map(u => `<tr><td>${escapeHTML(u.name)}</td><td>${escapeHTML(u.email)}</td><td>${escapeHTML(u.role)}</td>
                  <td>${u.disabled ? `<span class="badge badge-danger">${statusIcon('missing')}Deactivated</span>` : `<span class="badge badge-success">${statusIcon('filled')}Active</span>`}</td>
                  <td>${u.id === me.id ? '<span class="muted small">You</span>' : `<button class="btn btn-secondary btn-sm" type="button" data-user-toggle="${escapeHTML(u.id)}" data-active="${u.disabled ? '1' : '0'}">${u.disabled ? 'Reactivate' : 'Deactivate'}</button>`}</td></tr>`).join('')}
              </tbody></table>
            </div>
          </div>
          <div class="card">
            <h3>Reports queue</h3>
            <div class="mt-4">
              ${reports.length ? reports.map(r => `
                <div class="repeat-item">
                  <div class="row-between">
                    <strong>${escapeHTML(r.reason)}</strong>
                    <span class="badge ${r.status==='open'?'badge-warn':'badge-success'}">${escapeHTML(r.status)}</span>
                  </div>
                  <p class="muted small mt-3 wrap-text">${escapeHTML(r.details || 'No details')}</p>
                  <p class="muted small">Listing: ${escapeHTML(titleById[r.listingId] || (r.listingId ? 'Unknown listing' : 'General report'))} &middot; ${escapeHTML(formatDate((r.createdAt||'').slice(0,10)))}</p>
                  ${r.status==='open' ? `<div class="row gap-3 mt-3"><button class="btn btn-secondary btn-sm" data-report-resolve="${escapeHTML(r.id)}" type="button">Resolve</button><button class="btn btn-ghost btn-sm" data-report-dismiss="${escapeHTML(r.id)}" type="button">Dismiss</button></div>` : ''}
                </div>`).join('') : '<p class="muted">No reports yet.</p>'}
            </div>
          </div>
        </div>
        <div class="card mt-5">
          <div class="row-between"><div><h3>Listings</h3><p class="muted small mt-3">Real listings need a source link and a verification date. Sample listings stay labelled Sample.</p></div><button class="btn btn-primary btn-sm" type="button" id="btn-add-listing">Add listing</button></div>
          <div class="table-wrap mt-4">
            <table class="table"><caption class="visually-hidden">Listings</caption><thead><tr><th scope="col">Title</th><th scope="col">Trust</th><th scope="col">Last verified</th><th scope="col">State</th><th scope="col">Actions</th></tr></thead><tbody>
              ${listings.map(l => `
                <tr class="${l.archived ? 'row-archived' : ''}">
                  <td>${escapeHTML(clip(l.title, 70))}${l.isSample ? ' <span class="badge badge-muted">Sample</span>' : ''}</td>
                  <td>${escapeHTML(l.trustLevel || 'Unverified')}</td>
                  <td>${escapeHTML(l.lastVerified ? formatDate(l.lastVerified) : 'Not verified')}</td>
                  <td>${l.archived ? 'Archived' : 'Live'}</td>
                  <td><span class="row gap-3"><button class="btn btn-secondary btn-sm" type="button" data-edit-listing="${escapeHTML(l.id)}">Edit</button><button class="btn btn-ghost btn-sm" type="button" data-archive-listing="${escapeHTML(l.id)}" data-archived="${l.archived ? '1' : '0'}">${l.archived ? 'Restore' : 'Archive'}</button></span></td>
                </tr>`).join('')}
            </tbody></table>
          </div>
        </div>
        <div class="card mt-5">
          <h3>Form templates</h3>
          <p class="muted small mt-3">Edit a field\u2019s label, help text, profile field and whether it is required. Edits are saved in this browser.</p>
          <div class="field mt-4"><label for="tpl-pick">Template</label>
            <select id="tpl-pick">${templates.map(tp => `<option value="${escapeHTML(tp.id)}">${escapeHTML(tp.name)}</option>`).join('')}</select></div>
          <div id="tpl-fields" class="mt-4"></div>
        </div>
      </div>
    </section>
  `);
}

function dueBadge(info) {
  const cls = info.cls === 'danger' ? 'badge-danger' : info.cls === 'warn' ? 'badge-warn' : info.cls === 'ok' ? 'badge-soft' : 'badge-muted';
  const icon = info.cls === 'danger' ? statusIcon('missing') : info.cls === 'warn' ? statusIcon('converted') : '';
  return `<span class="badge ${cls}">${icon}${escapeHTML(info.text)}</span>`;
}

function statusSelectHTML(a) {
  return `<label class="visually-hidden" for="st-${escapeHTML(a.id)}">Status for ${escapeHTML(a.title)}</label>
    <select id="st-${escapeHTML(a.id)}" class="inline-select status-select" data-status-select="${escapeHTML(a.id)}">
      ${APP_STATUSES.map(s => `<option value="${escapeHTML(s)}" ${s === a.status ? 'selected' : ''}>${escapeHTML(s)}</option>`).join('')}
    </select>`;
}

function appCardHTML(a, compact = false) {
  const di = deadlineInfo(a.deadline);
  return `<div class="card app-card ${compact ? 'app-card-compact' : ''}">
    <div class="row-between app-card-top">
      <h3 class="app-card-title"><a href="#/applications/${encodeURIComponent(a.id)}">${escapeHTML(a.title)}</a></h3>
      ${dueBadge(di)}
    </div>
    ${a.deadline ? `<p class="muted small mt-3">Deadline: ${escapeHTML(formatDate(a.deadline))}</p>` : ''}
    ${a.isSample ? '<p class="muted small mt-3"><span class="badge badge-muted">Sample</span></p>' : ''}
    ${!compact && a.notes ? `<p class="small mt-3">${escapeHTML(clip(a.notes, 120))}</p>` : ''}
    <div class="row gap-3 wrap mt-4">${statusSelectHTML(a)}<a class="btn btn-secondary btn-sm" href="#/applications/${encodeURIComponent(a.id)}">Open</a></div>
  </div>`;
}

function reminderGroupHTML(title, items, emptyText) {
  return `<div class="reminder-group">
    <h4>${escapeHTML(title)} <span class="muted small">(${items.length})</span></h4>
    ${items.length ? items.map(({ app, info }) => `<div class="reminder-row"><a href="#/applications/${encodeURIComponent(app.id)}">${escapeHTML(app.title)}</a>${dueBadge(info)}</div>`).join('') : `<p class="muted small">${escapeHTML(emptyText)}</p>`}
  </div>`;
}

function applicationsPage() {
  setPageTitle('Applications');
  const user = getCurrentUser();
  const apps = getApplications();
  const settings = storage.getSettings(user.id);
  const view = settings.trackerView === 'board' ? 'board' : 'list';
  const groups = groupReminders(apps);
  const condRem = conditionReminders(apps).filter(c => c.info.days <= 14);
  const board = groupByStatus(apps);
  return pageShell(`
    <section class="section">
      <div class="container">
        <div class="page-header">
          <div>
            <p class="eyebrow">Tracker</p>
            <h1>Your applications.</h1>
            <p class="muted">Track status, deadlines and offer conditions in one place.</p>
          </div>
          <button class="btn btn-primary" id="btn-add-app" type="button">Add application</button>
        </div>
        ${apps.length ? `
        <div class="card mt-4" aria-labelledby="rem-title">
          <h3 id="rem-title">Deadline reminders</h3>
          <div class="reminder-grid mt-3">
            ${reminderGroupHTML('Overdue', groups.overdue, 'Nothing overdue.')}
            ${reminderGroupHTML('This week', groups.week, 'Nothing due in the next 7 days.')}
            ${reminderGroupHTML('Later', groups.later, 'No later deadlines.')}
          </div>
          ${groups.none.length ? `<p class="muted small mt-3"><strong>No deadline set:</strong> ${groups.none.map(x => `<a href="#/applications/${encodeURIComponent(x.app.id)}">${escapeHTML(x.app.title)}</a>`).join(', ')}</p>` : ''}
          ${condRem.length ? `<div class="mt-3"><h4>Offer conditions</h4>${condRem.map(c => `<div class="reminder-row"><span>${escapeHTML(c.condition.text)} <span class="muted small">for ${escapeHTML(c.app.title)}</span></span>${dueBadge(c.info)}</div>`).join('')}</div>` : ''}
        </div>
        <div class="row-between mt-5">
          <h2 class="h2-sm">${apps.length} application${apps.length === 1 ? '' : 's'}</h2>
          <div class="segmented" role="group" aria-label="Application view">
            <button type="button" class="segmented-btn ${view === 'list' ? 'active' : ''}" data-tracker-view="list" aria-pressed="${view === 'list'}">List</button>
            <button type="button" class="segmented-btn ${view === 'board' ? 'active' : ''}" data-tracker-view="board" aria-pressed="${view === 'board'}">Board</button>
          </div>
        </div>
        ${view === 'list'
          ? `<div class="grid-2 mt-4">${[...apps].sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999')).map(a => appCardHTML(a)).join('')}</div>`
          : `<div class="board mt-4" role="list" aria-label="Applications by status">${APP_STATUSES.map(s => `
              <section class="board-col" role="listitem" aria-label="${escapeHTML(s)}">
                <h3 class="board-col-title">${escapeHTML(s)} <span class="badge badge-muted">${board[s].length}</span></h3>
                ${board[s].length ? board[s].map(a => appCardHTML(a, true)).join('') : '<p class="muted small board-empty">Nothing here.</p>'}
              </section>`).join('')}</div>`}
        ` : `<div class="card empty-state mt-5">
            <h3>No applications yet</h3>
            <p class="muted mt-3">Add the programmes or scholarships you plan to apply for and ScholarPath will track deadlines and offer conditions.</p>
            <div class="row gap-3 wrap mt-4 center-row"><button class="btn btn-primary" type="button" data-add-app="1">Add application</button><a class="btn btn-secondary" href="#/discover">Find an opportunity</a></div>
          </div>`}
      </div>
    </section>
  `);
}

function linkedItemsHTML(app) {
  const drafts = getDrafts();
  const profs = getProfessors();
  const linkedDrafts = drafts.filter(d => (app.linkedDraftIds || []).includes(d.id));
  const linkedProfs = profs.filter(p => (app.professorIds || []).includes(p.id));
  const draftOptions = drafts.filter(d => !(app.linkedDraftIds || []).includes(d.id));
  const profOptions = profs.filter(p => !(app.professorIds || []).includes(p.id));
  const typeLabel = (d) => (getWritingTypes().find(t => t.id === d.type) || {}).label || d.type;
  return `<div class="card">
    <h3>Linked drafts and professors</h3>
    <h4 class="mt-4">Drafts</h4>
    ${linkedDrafts.length ? `<ul class="simple-list">${linkedDrafts.map(d => `<li class="simple-list-item"><span>${escapeHTML(typeLabel(d))}<span class="muted small block">${escapeHTML(d.target?.university || 'No target')}</span></span><span class="row gap-3"><a class="btn btn-secondary btn-sm" href="#/writing?draft=${encodeURIComponent(d.id)}">Open</a><button class="btn btn-ghost btn-sm" type="button" data-unlink="draft" data-item="${escapeHTML(d.id)}">Unlink</button></span></li>`).join('')}</ul>` : '<p class="muted small">No drafts linked yet.</p>'}
    <div class="row gap-3 wrap mt-3">
      ${draftOptions.length ? `<label class="visually-hidden" for="link-draft">Choose a draft to link</label><select id="link-draft" class="inline-select">${draftOptions.map(d => `<option value="${escapeHTML(d.id)}">${escapeHTML(typeLabel(d))} - ${escapeHTML(d.target?.university || 'No target')}</option>`).join('')}</select><button class="btn btn-secondary btn-sm" type="button" data-link="draft">Link draft</button>` : ''}
      <a class="btn btn-ghost btn-sm" href="#/writing?app=${encodeURIComponent(app.id)}">Write a new draft</a>
    </div>
    <h4 class="mt-5">Professors</h4>
    ${linkedProfs.length ? `<ul class="simple-list">${linkedProfs.map(p => `<li class="simple-list-item"><span>${escapeHTML(p.name || 'Unnamed')}<span class="muted small block">${escapeHTML(p.university || '')}</span></span><span class="row gap-3"><a class="btn btn-secondary btn-sm" href="#/professors">Open list</a><button class="btn btn-ghost btn-sm" type="button" data-unlink="professor" data-item="${escapeHTML(p.id)}">Unlink</button></span></li>`).join('')}</ul>` : '<p class="muted small">No professors linked yet.</p>'}
    <div class="row gap-3 wrap mt-3">
      ${profOptions.length ? `<label class="visually-hidden" for="link-prof">Choose a professor to link</label><select id="link-prof" class="inline-select">${profOptions.map(p => `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name || 'Unnamed')}</option>`).join('')}</select><button class="btn btn-secondary btn-sm" type="button" data-link="professor">Link professor</button>` : '<a class="btn btn-ghost btn-sm" href="#/professors">Add a professor</a>'}
    </div>
  </div>`;
}

function applicationDetailPage({ params }) {
  const app = getApplication(params.id);
  if (!app) { setPageTitle('Application not found'); return pageShell(`<section class="section"><div class="container narrow"><h1>Application not found</h1><p class="muted">It may have been deleted.</p><a class="btn btn-primary" href="#/applications">Back to Applications</a></div></section>`); }
  setPageTitle(app.title || 'Application');
  const di = deadlineInfo(app.deadline);
  const conds = Array.isArray(app.conditions) ? app.conditions : [];
  const listing = app.listingId ? getAllListings(true).find(l => l.id === app.listingId) : null;
  return pageShell(`
    <section class="section">
      <div class="container">
        <p class="eyebrow"><a href="#/applications" class="muted">Applications</a></p>
        <div class="page-header mt-3">
          <div>
            <h1>${escapeHTML(app.title)}</h1>
            <p class="muted">Status: <strong>${escapeHTML(app.status)}</strong> &middot; ${dueBadge(di)}</p>
          </div>
          <div class="row gap-3 wrap">
            <button class="btn btn-secondary" id="btn-edit-app" data-id="${escapeHTML(app.id)}" type="button">Edit</button>
            <button class="btn btn-danger" id="btn-delete-app" data-id="${escapeHTML(app.id)}" type="button">Delete</button>
          </div>
        </div>
        <div class="grid-2 mt-5">
          <div class="card">
            <h3>Details</h3>
            <div class="kv-list mt-4">
              <div class="kv"><span class="muted">Status</span><strong>${escapeHTML(app.status)}</strong></div>
              <div class="kv"><span class="muted">Deadline</span><strong>${escapeHTML(app.deadline ? formatDate(app.deadline) : 'Not set')}</strong></div>
              <div class="kv"><span class="muted">Listing</span><strong>${listing ? `<a href="#/listing/${encodeURIComponent(listing.id)}">${escapeHTML(clip(listing.title, 60))}</a>` : 'Not linked'}</strong></div>
              <div class="kv"><span class="muted">Form</span><strong>${app.templateId && getTemplateById(app.templateId) ? `<a href="#/forms/${encodeURIComponent(app.templateId)}">${escapeHTML(getTemplateById(app.templateId).country)} form preview</a>` : 'Not linked'}</strong></div>
              <div class="kv"><span class="muted">Notes</span><strong class="wrap-text">${escapeHTML(app.notes || '\u2014')}</strong></div>
            </div>
            ${app.isSample ? '<p class="notice mt-4 small"><strong>Sample application:</strong> the deadline is a demo date. Edit it to match the real one.</p>' : ''}
          </div>
          <div class="card">
            <h3>Conditional offer helper</h3>
            <p class="muted small mt-3">Add conditions from your offer letter, give each a due date and tick them off.</p>
            <form id="cond-form" class="mt-4" novalidate>
              <div class="field"><label for="cond_text">Condition</label><input id="cond_text" type="text" maxlength="300" placeholder="e.g. Submit final transcript" aria-describedby="cond_text-err"><p class="field-error" id="cond_text-err" aria-live="polite"></p></div>
              <div class="field"><label for="cond_due">Due date (optional)</label><input id="cond_due" type="date" aria-describedby="cond_due-err"><p class="field-error" id="cond_due-err" aria-live="polite"></p></div>
              <button class="btn btn-secondary btn-sm" type="submit">Add condition</button>
            </form>
            <div class="mt-4">
              ${conds.length ? conds.map(c => {
                const ci = c.due ? deadlineInfo(c.due) : null;
                return `<div class="cond-row ${c.done ? 'done' : ''}">
                  <label class="row gap-3 cond-label">
                    <input type="checkbox" data-toggle-cond="${escapeHTML(c.id)}" ${c.done ? 'checked' : ''}>
                    <span><strong>${escapeHTML(c.text)}</strong>${c.due ? `<span class="muted small block">Due: ${escapeHTML(formatDate(c.due))}${!c.done && ci ? ' &middot; ' + escapeHTML(ci.text) : ''}</span>` : ''}</span>
                  </label>
                  <span class="row gap-3"><button class="btn btn-ghost btn-sm" data-edit-cond="${escapeHTML(c.id)}" type="button">Edit</button><button class="btn btn-ghost btn-sm" data-remove-cond="${escapeHTML(c.id)}" type="button">Delete</button></span>
                </div>`; }).join('') : '<p class="muted small">No conditions added.</p>'}
            </div>
          </div>
        </div>
        <div class="mt-5">${linkedItemsHTML(app)}</div>
      </div>
    </section>
  `);
}

function attachDiscoverHandlers() {
  const grid = document.getElementById('discover-grid');
  if (grid) {
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-listing-id].btn-save-listing');
      if (!btn) return;
      const user = getCurrentUser();
      if (!user) { toast('Log in to save listings.', 'warn'); navigate('/login'); return; }
      const id = btn.getAttribute('data-listing-id');
      const set = toggleSavedListing(user.id, id);
      const isSaved = set && set.has(id);
      btn.innerHTML = isSaved ? '★' : '☆';
      btn.setAttribute('aria-pressed', String(!!isSaved));
      toast(isSaved ? 'Saved.' : 'Removed from saved.', 'success');
    });
  }
  const form = document.getElementById('discover-filters');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const params = new URLSearchParams();
      const q = form.q?.value?.trim();
      const country = form.country?.value || '';
      const level = form.level?.value || '';
      const field = form.field?.value || '';
      const funding = form.funding?.value || '';
      const trust = form.trust?.value || '';
      const sort = form.sort?.value || 'deadline';
      if (q) params.set('q', q);
      if (country) params.set('country', country);
      if (level) params.set('level', level);
      if (field) params.set('field', field);
      if (funding) params.set('funding', funding);
      if (trust) params.set('trust', trust);
      if (sort && sort !== 'deadline') params.set('sort', sort);
      const qs = params.toString();
      navigate('/discover' + (qs ? '?' + qs : ''));
    });
  }
  const btnSaveDetail = document.getElementById('btn-save-detail');
  if (btnSaveDetail) {
    btnSaveDetail.addEventListener('click', () => {
      const user = getCurrentUser();
      if (!user) { toast('Log in to save listings.', 'warn'); navigate('/login'); return; }
      const id = btnSaveDetail.getAttribute('data-listing-id');
      const set = toggleSavedListing(user.id, id);
      const isSaved = set && set.has(id);
      btnSaveDetail.textContent = isSaved ? '★ Saved' : '☆ Save';
      btnSaveDetail.setAttribute('aria-pressed', String(!!isSaved));
      toast(isSaved ? 'Saved.' : 'Removed from saved.', 'success');
    });
  }
}

function attachListingTrackHandler() {
  const b = document.getElementById('btn-track-listing');
  if (!b) return;
  b.addEventListener('click', async () => {
    const l = getAllListings(true).find(x => x.id === b.getAttribute('data-listing-id'));
    if (!l) return;
    const saved = await openApplicationForm(null, { title: l.title.replace(/\s*\((Sample)[^)]*\)/i, ''), listingId: l.id, deadline: l.deadline || '' });
    if (saved) { toast('Added to your tracker.', 'success'); navigate('/applications/' + saved.id); }
  });
}

function attachTrustHandlers() {
  const btn = document.getElementById('btn-scam-check');
  if (btn) {
    btn.addEventListener('click', () => {
      const el = document.getElementById('scam-text');
      const text = el ? el.value : '';
      const box = document.getElementById('scam-result');
      if (!box) return;
      if (!text.trim()) { setFieldError(el, 'Paste a message first.'); el.focus(); return; }
      setFieldError(el, text.trim().length < 20 ? 'This is very short. The check works best on the full message.' : '');
      const MAX = 20000;
      const res = checkScamSignals(text.slice(0, MAX));
      const riskCls = res.risk === 'High' ? 'badge-danger' : res.risk === 'Medium' ? 'badge-warn' : res.risk === 'Unknown' ? 'badge-muted' : 'badge-success';
      const icon = res.risk === 'High' ? statusIcon('missing') : res.risk === 'Medium' ? statusIcon('converted') : statusIcon('filled');
      box.innerHTML = `
        <h3>Result</h3>
        <p class="mt-3">Risk level: <span class="badge ${riskCls}">${icon}${escapeHTML(res.risk)}</span></p>
        ${text.length > MAX ? `<p class="muted small mt-3">Only the first ${MAX.toLocaleString('en-GB')} characters were checked.</p>` : ''}
        <ul class="check-list mt-4">${res.flags.map(f => `<li><span class="check" aria-hidden="true">&bull;</span><span>${escapeHTML(f.text)}</span></li>`).join('')}</ul>
        <div class="notice mt-4"><strong>Reminder:</strong> This is a basic rule-based check, not proof. Always verify on the official website and never send money to personal accounts.</div>`;
    });
  }
  const rf = document.getElementById('report-form');
  if (rf) {
    rf.addEventListener('submit', (e) => {
      e.preventDefault();
      const listingId = document.getElementById('report-listing')?.value || '';
      const reason = document.getElementById('report-reason')?.value || 'Other';
      const detailsEl = document.getElementById('report-details');
      const details = (detailsEl?.value || '').trim();
      if (!details && reason === 'Other') { setFieldError(detailsEl, 'Please describe what looks wrong.'); detailsEl.focus(); return; }
      if (details.length > 2000) { setFieldError(detailsEl, 'Please keep details under 2000 characters.'); detailsEl.focus(); return; }
      setFieldError(detailsEl, '');
      submitReport({ listingId, reason, details });
      toast('Report submitted (saved locally).', 'success');
      rf.reset();
    });
  }
}

function currentAppId() {
  const m = location.hash.match(/#\/applications\/([^?]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}

/** Re-render the current route. Keeps the scroll position when `keepScroll` is true. */
function refresh(keepScroll = true) {
  keepScrollOnce = keepScroll ? window.scrollY : null;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

async function openApplicationForm(existing, prefill = {}) {
  const listings = getAllListings().filter(l => !l.archived);
  const base = existing || prefill;
  const values = await formModal({
    title: existing ? 'Edit application' : 'Add application',
    submitLabel: existing ? 'Save changes' : 'Add application',
    fields: [
      { name: 'title', label: 'Title', required: true, value: base.title || '', max: 120, placeholder: 'e.g. MSc Computer Science at TU Munich' },
      { name: 'listingId', label: 'Linked listing (optional)', type: 'select', value: base.listingId || '', options: [{ value: '', label: 'None' }, ...listings.map(l => ({ value: l.id, label: clip(l.title, 70) }))] },
      { name: 'status', label: 'Status', type: 'select', required: true, value: base.status || 'Planning', options: APP_STATUSES },
      { name: 'deadline', label: 'Deadline (optional)', type: 'date', value: base.deadline || '' },
      { name: 'notes', label: 'Notes (optional)', type: 'textarea', rows: 4, value: base.notes || '', max: 2000 }
    ],
    validate: validateApplication
  });
  if (!values) return null;
  const saved = saveApplication({ ...(existing ? { id: existing.id, templateId: existing.templateId } : { templateId: prefill.templateId || '' }), ...values });
  toast(existing ? 'Application updated.' : 'Application added.', 'success');
  return saved;
}

function attachApplicationsHandlers() {
  document.querySelectorAll('#btn-add-app, [data-add-app]').forEach(btn => btn.addEventListener('click', async () => {
    const saved = await openApplicationForm(null);
    if (saved) refresh(false);
  }));
  document.querySelectorAll('[data-tracker-view]').forEach(btn => btn.addEventListener('click', () => {
    const user = getCurrentUser(); if (!user) return;
    storage.saveSettings(user.id, { trackerView: btn.getAttribute('data-tracker-view') });
    refresh();
  }));
  document.querySelectorAll('[data-status-select]').forEach(sel => sel.addEventListener('change', () => {
    const res = setApplicationStatus(sel.getAttribute('data-status-select'), sel.value);
    toast(res ? `Status changed to ${sel.value}.` : 'Could not change the status.', res ? 'success' : 'danger');
    refresh();
  }));
  const editBtn = document.getElementById('btn-edit-app');
  if (editBtn) editBtn.addEventListener('click', async () => {
    const app = getApplication(editBtn.getAttribute('data-id'));
    if (!app) return;
    const saved = await openApplicationForm(app);
    if (saved) refresh();
  });
  const delBtn = document.getElementById('btn-delete-app');
  if (delBtn) delBtn.addEventListener('click', async () => {
    const app = getApplication(delBtn.getAttribute('data-id'));
    if (!app) return;
    const ok = await confirmDialog({ title: 'Delete application', message: `Delete "${clip(app.title, 80)}"? Its offer conditions are deleted too. This cannot be undone.`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    deleteApplication(app.id);
    toast('Application deleted.', 'success');
    navigate('/applications');
  });
  const condForm = document.getElementById('cond-form');
  if (condForm) condForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const textEl = document.getElementById('cond_text'); const dueEl = document.getElementById('cond_due');
    const errs = validateCondition({ text: textEl.value, due: dueEl.value });
    setFieldError(textEl, errs.text || ''); setFieldError(dueEl, errs.due || '');
    if (errs.text || errs.due) { (errs.text ? textEl : dueEl).focus(); return; }
    addCondition(currentAppId(), textEl.value, dueEl.value);
    toast('Condition added.', 'success');
    refresh();
  });
  document.querySelectorAll('[data-toggle-cond]').forEach(cb => cb.addEventListener('change', () => {
    toggleCondition(currentAppId(), cb.getAttribute('data-toggle-cond'));
    refresh();
  }));
  document.querySelectorAll('[data-edit-cond]').forEach(btn => btn.addEventListener('click', async () => {
    const app = getApplication(currentAppId());
    const cond = (app?.conditions || []).find(c => c.id === btn.getAttribute('data-edit-cond'));
    if (!cond) return;
    const values = await formModal({ title: 'Edit condition', fields: [
      { name: 'text', label: 'Condition', required: true, value: cond.text, max: 300 },
      { name: 'due', label: 'Due date (optional)', type: 'date', value: cond.due || '' }
    ], validate: validateCondition });
    if (!values) return;
    updateCondition(app.id, cond.id, values);
    toast('Condition updated.', 'success');
    refresh();
  }));
  document.querySelectorAll('[data-remove-cond]').forEach(btn => btn.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Delete condition', message: 'Delete this condition?', confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    removeCondition(currentAppId(), btn.getAttribute('data-remove-cond'));
    toast('Condition deleted.', 'success');
    refresh();
  }));
  document.querySelectorAll('[data-link]').forEach(btn => btn.addEventListener('click', () => {
    const kind = btn.getAttribute('data-link');
    const sel = document.getElementById(kind === 'draft' ? 'link-draft' : 'link-prof');
    if (!sel || !sel.value) return;
    linkItem(currentAppId(), kind, sel.value);
    toast(kind === 'draft' ? 'Draft linked.' : 'Professor linked.', 'success');
    refresh();
  }));
  document.querySelectorAll('[data-unlink]').forEach(btn => btn.addEventListener('click', () => {
    unlinkItem(currentAppId(), btn.getAttribute('data-unlink'), btn.getAttribute('data-item'));
    toast('Unlinked.', 'success');
    refresh();
  }));
}

function listingFormFields(l = {}) {
  return [
    { name: 'title', label: 'Title', required: true, value: l.title || '', max: 160 },
    { name: 'type', label: 'Type', type: 'select', value: l.type || 'university', options: [{ value: 'university', label: 'University programme' }, { value: 'scholarship', label: 'Scholarship' }] },
    { name: 'country', label: 'Country', required: true, value: l.country || '' },
    { name: 'level', label: 'Degree level', required: true, value: l.level || 'Masters' },
    { name: 'field', label: 'Field', value: l.field || 'Any' },
    { name: 'fundingType', label: 'Funding', value: l.fundingType || '' },
    { name: 'deadline', label: 'Deadline (optional)', type: 'date', value: l.deadline || '' },
    { name: 'trustLevel', label: 'Trust level', type: 'select', required: true, value: l.trustLevel || 'Unverified', options: TRUST_LEVELS },
    { name: 'sourceUrl', label: 'Source link', type: 'url', value: l.sourceUrl || '', placeholder: 'https://...', hint: 'Required for real (non-sample) listings.' },
    { name: 'lastVerified', label: 'Last verified', type: 'date', value: l.lastVerified || '' },
    { name: 'asksForFees', label: 'Asks applicants for fees?', type: 'select', value: l.asksForFees ? 'true' : 'false', options: [{ value: 'false', label: 'No' }, { value: 'true', label: 'Yes (flag it)' }] },
    { name: 'description', label: 'Description', type: 'textarea', rows: 3, value: l.description || '', max: 1000 }
  ];
}

function renderTemplateFields(templateId) {
  const box = document.getElementById('tpl-fields');
  const tpl = getTemplateById(templateId);
  if (!box || !tpl) return;
  box.innerHTML = `<div class="table-wrap"><table class="table"><caption class="visually-hidden">${escapeHTML(tpl.name)} fields</caption><thead><tr><th scope="col">Label</th><th scope="col">Profile field</th><th scope="col">Required</th><th scope="col">Action</th></tr></thead><tbody>
    ${tpl.sections.flatMap(s => s.fields).map(f => `<tr><td>${escapeHTML(f.label)}${f.edited ? ' <span class="badge badge-soft">Edited</span>' : ''}</td><td><code>${escapeHTML(f.profileKey || 'document')}</code></td><td>${f.required ? 'Yes' : 'No'}</td><td><button class="btn btn-secondary btn-sm" type="button" data-edit-tplfield="${escapeHTML(f.id)}">Edit</button></td></tr>`).join('')}
    </tbody></table></div>
    <div class="mt-3"><button class="btn btn-ghost btn-sm" type="button" id="tpl-reset">Reset this template to default</button></div>`;
  box.querySelectorAll('[data-edit-tplfield]').forEach(btn => btn.addEventListener('click', async () => {
    const fid = btn.getAttribute('data-edit-tplfield');
    const f = tpl.sections.flatMap(s => s.fields).find(x => x.id === fid);
    let lastErr = {};
    const values = await formModal({ title: 'Edit template field', intro: `${tpl.name}`, fields: [
      { name: 'label', label: 'Label', required: true, value: f.label, max: 80 },
      { name: 'help', label: 'Help text', type: 'textarea', rows: 3, value: f.help || '', max: 300 },
      ...(f.kind === 'field' ? [{ name: 'profileKey', label: 'Profile field', required: true, value: f.profileKey || '', hint: 'Example: personal.dob, contact.email, education.0.grade' }] : []),
      { name: 'required', label: 'Required', type: 'select', value: f.required ? 'true' : 'false', options: [{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }] }
    ], validate: (v) => { lastErr = {}; if (f.kind === 'field' && v.profileKey && !isKnownProfileKey(v.profileKey.trim())) lastErr.profileKey = 'This is not a profile field (example: personal.dob or education.0.grade).'; return lastErr; } });
    if (!values) return;
    const ok = await confirmDialog({ title: 'Save template change', message: 'This changes what every applicant sees on this form. Save it?', confirmLabel: 'Save change' });
    if (!ok) return;
    const res = saveTemplateFieldEdit(tpl.id, fid, values);
    if (!res.ok) { toast(Object.values(res.errors)[0] || 'Could not save.', 'danger'); return; }
    toast('Template field updated.', 'success');
    renderTemplateFields(tpl.id);
  }));
  box.querySelector('#tpl-reset').addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Reset template', message: 'Remove all edits for this template and restore the defaults?', confirmLabel: 'Reset', danger: true });
    if (!ok) return;
    resetTemplateOverride(tpl.id);
    toast('Template reset.', 'success');
    renderTemplateFields(tpl.id);
  });
}

function attachAdminHandlers() {
  const pick = document.getElementById('tpl-pick');
  if (pick) { renderTemplateFields(pick.value); pick.addEventListener('change', () => renderTemplateFields(pick.value)); }
  document.getElementById('btn-add-listing')?.addEventListener('click', async () => {
    const values = await formModal({ title: 'Add listing', submitLabel: 'Add listing', wide: true, fields: listingFormFields(), validate: (v) => validateListing({ ...v, isSample: false }) });
    if (!values) return;
    saveListing({ ...values, isSample: false });
    toast('Listing added.', 'success');
    refresh();
  });
  document.querySelectorAll('[data-edit-listing]').forEach(btn => btn.addEventListener('click', async () => {
    const l = getAllListings(true).find(x => x.id === btn.getAttribute('data-edit-listing'));
    if (!l) return;
    const values = await formModal({ title: 'Edit listing', wide: true, fields: listingFormFields(l), validate: (v) => validateListing({ ...v, isSample: l.isSample }) });
    if (!values) return;
    const ok = await confirmDialog({ title: 'Save listing changes', message: `Save changes to "${clip(l.title, 60)}"?`, confirmLabel: 'Save changes' });
    if (!ok) return;
    saveListing({ ...values, id: l.id, isSample: l.isSample });
    toast('Listing updated.', 'success');
    refresh();
  }));
  document.querySelectorAll('[data-archive-listing]').forEach(btn => btn.addEventListener('click', async () => {
    const restoring = btn.getAttribute('data-archived') === '1';
    const ok = await confirmDialog({ title: restoring ? 'Restore listing' : 'Archive listing', message: restoring ? 'Show this listing in Discover again?' : 'Hide this listing from Discover? You can restore it later.', confirmLabel: restoring ? 'Restore' : 'Archive', danger: !restoring });
    if (!ok) return;
    setListingArchived(btn.getAttribute('data-archive-listing'), !restoring);
    toast(restoring ? 'Listing restored.' : 'Listing archived.', 'success');
    refresh();
  }));
  document.querySelectorAll('[data-user-toggle]').forEach(btn => btn.addEventListener('click', async () => {
    const reactivate = btn.getAttribute('data-active') === '1';
    const ok = await confirmDialog({ title: reactivate ? 'Reactivate user' : 'Deactivate user', message: reactivate ? 'Allow this user to log in again?' : 'This user will be logged out and will not be able to log in until reactivated. Their data is kept.', confirmLabel: reactivate ? 'Reactivate' : 'Deactivate', danger: !reactivate });
    if (!ok) return;
    const res = setUserActive(btn.getAttribute('data-user-toggle'), reactivate, getCurrentUser()?.id);
    toast(res.ok ? (reactivate ? 'User reactivated.' : 'User deactivated.') : res.error, res.ok ? 'success' : 'danger');
    refresh();
  }));
  for (const [attr, status, done] of [['data-report-resolve', 'resolved', 'Report resolved.'], ['data-report-dismiss', 'dismissed', 'Report dismissed.']]) {
    document.querySelectorAll(`[${attr}]`).forEach(btn => btn.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: status === 'resolved' ? 'Resolve report' : 'Dismiss report', message: status === 'resolved' ? 'Mark this report as resolved?' : 'Dismiss this report without action?', confirmLabel: status === 'resolved' ? 'Resolve' : 'Dismiss' });
      if (!ok) return;
      updateReportStatus(btn.getAttribute(attr), status);
      toast(done, 'success');
      refresh();
    }));
  }
}

function renderChatMessages(container) {
  if (!container) return;
  const sess = getChatSession();
  const msgs = Array.isArray(sess.messages) ? sess.messages : [];
  const intro = '<div class="chat-msg bot">Hi! Ask me about ScholarPath, forms, documents, writing, interviews, offers or scam safety. I answer from ScholarPath guides and never invent deadlines or fees.</div>';
  container.innerHTML = intro + msgs.map((m, i) => {
    if (m.role === 'user') return `<div class="chat-msg user">${escapeHTML(m.text)}</div>`;
    const meta = m.meta || {};
    const label = meta.error ? '' : (SOURCE_LABELS[meta.source] || '');
    const acts = (meta.actions || []).filter(a => a && a.href);
    return `<div class="chat-msg bot${meta.error ? ' chat-error' : ''}">${escapeHTML(m.text)}
      ${label ? `<span class="chat-source">${escapeHTML(label)}</span>` : ''}
      ${acts.length ? `<span class="chat-actions">${acts.map(a => `<button type="button" class="chip chip-action" data-chat-href="${escapeHTML(a.href)}">${escapeHTML(a.label)}</button>`).join('')}</span>` : ''}
      ${meta.error && meta.retry ? `<span class="chat-actions"><button type="button" class="chip chip-action" data-chat-retry="${escapeHTML(meta.retry)}">Try again</button></span>` : ''}
    </div>`;
  }).join('');
  container.scrollTop = container.scrollHeight;
}

function renderChatChips() {
  const box = document.getElementById('chatbot-suggestions');
  if (!box) return;
  const path = (location.hash.slice(1).split('?')[0]) || '/';
  box.innerHTML = suggestedQuestions(path).map(q => `<button class="chip" type="button" data-chat-q="${escapeHTML(q)}">${escapeHTML(q)}</button>`).join('');
}

let chatWired = false;
function attachChatbotHandlers() {
  const toggle = document.getElementById('chatbot-toggle');
  const panel = document.getElementById('chatbot-panel');
  const msgs = document.getElementById('chatbot-messages');
  renderChatMessages(msgs);
  renderChatChips();
  if (chatWired || !toggle || !panel) return;
  chatWired = true;
  const closeBtn = document.getElementById('chatbot-close');
  const clearBtn = document.getElementById('chatbot-clear');
  const form = document.getElementById('chatbot-form');
  const input = document.getElementById('chatbot-text');
  const sendBtn = form.querySelector('button[type="submit"]');
  let busy = false;

  const open = () => {
    panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false');
    toggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('chat-open');
    renderChatChips();
    setTimeout(() => input.focus(), 30);
  };
  const close = () => {
    panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('chat-open');
    toggle.focus();
  };
  toggle.addEventListener('click', () => panel.classList.contains('open') ? close() : open());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('open') && document.getElementById('modal-root')?.getAttribute('aria-hidden') !== 'false') close();
  });
  closeBtn.addEventListener('click', close);
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return;
    const items = [...panel.querySelectorAll('button:not([disabled]), input:not([disabled])')].filter(el => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  clearBtn.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Clear chat', message: 'Delete this chat history from this browser?', confirmLabel: 'Clear chat', danger: true });
    if (!ok) return;
    clearChatSession(); renderChatMessages(msgs); toast('Chat cleared.', 'success');
    panel.classList.contains('open') && input.focus();
  });

  async function ask(text) {
    if (busy) return;
    busy = true; sendBtn.disabled = true;
    addChatMessage('user', text);
    renderChatMessages(msgs);
    const typing = document.createElement('div');
    typing.className = 'chat-msg bot chat-typing'; typing.setAttribute('role', 'status');
    typing.innerHTML = '<span class="visually-hidden">Assistant is typing</span><span class="dot"></span><span class="dot"></span><span class="dot"></span>';
    msgs.appendChild(typing); msgs.scrollTop = msgs.scrollHeight;
    try {
      const res = await answerUserMessage(text);
      addChatMessage('bot', res.text, { source: res.source, actions: (res.actions || []).map(a => ({ label: a.label, href: a.href })) });
    } catch {
      addChatMessage('bot', 'Sorry, something went wrong while answering. Please try again.', { error: true, retry: text });
    }
    busy = false; sendBtn.disabled = false;
    renderChatMessages(msgs);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    if (text.length > 500) { toast('Please keep questions under 500 characters.', 'warn'); return; }
    input.value = '';
    ask(text);
  });
  panel.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-chat-q]'); if (chip) { ask(chip.getAttribute('data-chat-q')); return; }
    const act = e.target.closest('[data-chat-href]'); if (act) { navigate(act.getAttribute('data-chat-href')); if (window.matchMedia('(max-width: 640px)').matches) close(); return; }
    const retry = e.target.closest('[data-chat-retry]'); if (retry) ask(retry.getAttribute('data-chat-retry'));
  });
}

function attachWritingHandlers() {
  const form = document.getElementById('writing-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const type = document.getElementById('w_type')?.value || 'sop';
      const uni = document.getElementById('w_uni')?.value || '';
      const program = document.getElementById('w_program')?.value || '';
      const prompt = document.getElementById('w_prompt')?.value || '';
      const answers = {};
      if (prompt.trim()) {
        // simple mapping by type
        if (type === 'sop') answers.motivation = prompt;
        else answers.experience = prompt;
      }
      const profNote = document.getElementById('w-prof-note');
      if (type === 'approach' && profNote) {
        const pr = getProfessors().find(x => x.id === profNote.getAttribute('data-prof-id'));
        if (pr) {
          answers.profName = String(pr.name || '').replace(/^(prof(essor)?\.?|dr\.?)\s+/i, '').trim().split(/\s+/).slice(-1)[0] || '';
          const kw = String(pr.keywords || '').split(',').map(x => x.trim()).filter(Boolean)[0];
          if (kw) answers.topic = kw;
        }
      }
      const draft = generateDraft(type, { university: uni, program }, answers);
      const out = document.getElementById('w_output');
      if (out) out.value = draft;
      updateWordCount();
    });
  }
  const out = document.getElementById('w_output');
  if (out) out.addEventListener('input', updateWordCount);
  const copyBtn = document.getElementById('btn-w-copy');
  if (copyBtn) copyBtn.addEventListener('click', async () => {
    const txt = document.getElementById('w_output')?.value || '';
    try { await navigator.clipboard.writeText(txt); toast('Copied.', 'success'); } catch { toast('Could not copy.', 'warn'); }
  });
  const saveBtn = document.getElementById('btn-w-save');
  if (saveBtn) saveBtn.addEventListener('click', () => {
    const type = document.getElementById('w_type')?.value || 'sop';
    const uni = document.getElementById('w_uni')?.value || '';
    const program = document.getElementById('w_program')?.value || '';
    const content = document.getElementById('w_output')?.value || '';
    if (!content.trim()) { toast('Nothing to save.', 'warn'); return; }
    const saved = saveDraft({ type, target: { university: uni, program }, answers: {}, content });
    const appNote = document.getElementById('w-app-note');
    if (saved && appNote) linkItem(appNote.getAttribute('data-app-id'), 'draft', saved.id);
    toast(appNote ? 'Draft saved and linked to your application.' : 'Draft saved.', 'success');
    refresh();
  });
  document.querySelectorAll('[data-load-draft]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-load-draft');
      const d = getDraftById(id);
      if (!d) return;
      const typeEl = document.getElementById('w_type');
      const uniEl = document.getElementById('w_uni');
      const progEl = document.getElementById('w_program');
      const outEl = document.getElementById('w_output');
      if (typeEl) typeEl.value = d.type || 'sop';
      if (uniEl) uniEl.value = d.target?.university || '';
      if (progEl) progEl.value = d.target?.program || '';
      if (outEl) outEl.value = d.content || '';
      updateWordCount();
      toast('Draft loaded.', 'success');
    });
  });
  function updateWordCount() {
    const el = document.getElementById('w_count');
    const txt = document.getElementById('w_output')?.value || '';
    const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
    if (el) el.textContent = `${words} word${words===1?'':'s'}`;
  }
  updateWordCount();
  const qd = new URLSearchParams(location.hash.split('?')[1] || '').get('draft');
  const d0 = qd ? getDraftById(qd) : null;
  if (d0 && form) {
    document.getElementById('w_type').value = d0.type || 'sop';
    document.getElementById('w_uni').value = d0.target?.university || '';
    document.getElementById('w_program').value = d0.target?.program || '';
    document.getElementById('w_output').value = d0.content || '';
    updateWordCount();
  }
}

function attachCvHandlers() {
  const copyBtn = document.getElementById('btn-cv-copy');
  if (copyBtn) copyBtn.addEventListener('click', async () => {
    const txt = document.getElementById('cv-text')?.value || '';
    try { await navigator.clipboard.writeText(txt); toast('Copied.', 'success'); } catch { fallbackCopy(txt); }
  });
  const printBtn = document.getElementById('btn-cv-print');
  if (printBtn) printBtn.addEventListener('click', () => window.print());
  document.querySelectorAll('input[name="cv-template"]').forEach(r => r.addEventListener('change', () => {
    const cur = getCvPrefs();
    saveCvPrefs({ ...defaultCvPrefs(r.value), hidden: cur.hidden });
    refresh();
  }));
  document.querySelectorAll('[data-cv-toggle]').forEach(cb => cb.addEventListener('change', () => {
    const cur = getCvPrefs();
    saveCvPrefs({ ...cur, hidden: toggleHidden(cur.hidden, cb.getAttribute('data-cv-toggle')) });
    refresh();
  }));
  document.querySelectorAll('[data-cv-move]').forEach(btn => btn.addEventListener('click', () => {
    const cur = getCvPrefs();
    const id = btn.getAttribute('data-cv-id');
    saveCvPrefs({ ...cur, order: moveSection(cur.order, id, btn.getAttribute('data-cv-move') === 'up' ? -1 : 1) });
    refresh();
    // keep keyboard focus on the same control after re-render
    requestAnimationFrame(() => document.querySelector(`[data-cv-move="${btn.getAttribute('data-cv-move')}"][data-cv-id="${id}"]:not([disabled])`)?.focus() || document.querySelector(`[data-cv-id="${id}"]:not([disabled])`)?.focus());
  }));
}

function validateProfessor(v) {
  const e = {};
  if (!String(v.name || '').trim()) e.name = 'Enter the professor\u2019s name.';
  const link = String(v.link || '').trim();
  if (link && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(link)) e.link = 'Enter a full web address starting with https://';
  if (String(v.notes || '').length > 2000) e.notes = 'Keep notes under 2000 characters.';
  return e;
}

function attachProfessorsHandlers() {
  const btnCheck = document.getElementById('btn-pf-check');
  if (btnCheck) btnCheck.addEventListener('click', () => {
    const userEl = document.getElementById('pf_user'); const profEl = document.getElementById('pf_prof');
    const box = document.getElementById('pf_result');
    if (!box) return;
    if (!profEl.value.trim()) { setFieldError(profEl, 'Paste the professor\u2019s keywords or topics first.'); profEl.focus(); return; }
    setFieldError(profEl, '');
    if (!userEl.value.trim()) { box.innerHTML = '<div class="notice">Add your interests first. <a href="#/profile?step=funding">Add them in your profile</a>.</div>'; return; }
    const res = computeKeywordFit(userEl.value, profEl.value);
    box.innerHTML = `
      <div class="notice">
        <strong>Keyword overlap:</strong> ${res.score}%<br>
        <strong>Shared keywords:</strong> ${res.shared.length ? escapeHTML(res.shared.join(', ')) : 'None detected'}<br>
        <strong>From your interests not seen:</strong> ${res.missing.length ? escapeHTML(res.missing.join(', ')) : '\u2014'}
        <p class="muted small mt-3">A rough word overlap, not a judgement of fit. Read their recent papers before you write.</p>
      </div>`;
  });
  const qEl = document.getElementById('pf_query');
  const cEl = document.getElementById('pf_country');
  const linksBox = document.getElementById('pf_links');
  function renderLinks() {
    if (!linksBox) return;
    const links = buildSearchLinks(qEl?.value || '', cEl?.value || '');
    linksBox.innerHTML = links.length ? links.map(l => `<a class="btn btn-secondary btn-sm" href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)}</a>`).join('') : '<p class="muted small">Type a search query to get links.</p>';
  }
  if (qEl) qEl.addEventListener('input', renderLinks);
  if (cEl) cEl.addEventListener('input', renderLinks);
  renderLinks();
  const form = document.getElementById('pf_form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const get = (id) => document.getElementById(id);
      const v = { name: get('ps_name').value, university: get('ps_uni').value, link: get('ps_link').value, keywords: get('ps_keywords').value, notes: get('ps_notes').value };
      const errs = validateProfessor(v);
      setFieldError(get('ps_name'), errs.name || ''); setFieldError(get('ps_link'), errs.link || ''); setFieldError(get('ps_notes'), errs.notes || '');
      if (errs.name || errs.link || errs.notes) { get(errs.name ? 'ps_name' : errs.link ? 'ps_link' : 'ps_notes').focus(); return; }
      saveProfessor({ ...v, emailStatus: 'not_contacted' });
      toast('Saved to shortlist.', 'success');
      refresh();
    });
  }
  document.querySelectorAll('[data-edit-prof]').forEach(btn => btn.addEventListener('click', async () => {
    const s = getProfessors().find(x => x.id === btn.getAttribute('data-edit-prof'));
    if (!s) return;
    const values = await formModal({ title: 'Edit professor', fields: [
      { name: 'name', label: 'Name', required: true, value: s.name || '' },
      { name: 'university', label: 'University', value: s.university || '' },
      { name: 'link', label: 'Link', type: 'url', value: s.link || '', placeholder: 'https://...' },
      { name: 'keywords', label: 'Keywords (comma separated)', value: s.keywords || '' },
      { name: 'emailStatus', label: 'Contact status', type: 'select', value: s.emailStatus || 'not_contacted', options: [{ value: 'not_contacted', label: 'Not contacted' }, { value: 'emailed', label: 'Emailed' }, { value: 'replied', label: 'Replied' }, { value: 'no_reply', label: 'No reply' }] },
      { name: 'notes', label: 'Notes', type: 'textarea', rows: 3, value: s.notes || '', max: 2000 }
    ], validate: validateProfessor });
    if (!values) return;
    saveProfessor({ ...s, ...values });
    toast('Professor updated.', 'success');
    refresh();
  }));
  document.querySelectorAll('[data-del-prof]').forEach(btn => btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-del-prof');
    if (!id) return;
    const ok = await confirmDialog({ title: 'Remove professor', message: 'Remove this professor from your shortlist?', confirmLabel: 'Remove', danger: true });
    if (!ok) return;
    deleteProfessor(id);
    toast('Removed.', 'success');
    refresh();
  }));
}

function attachAutofillHandlers() {
  // copy summary
  const copyBtn = document.getElementById('btn-copy-form');
  if (copyBtn) copyBtn.addEventListener('click', async () => {
    const rows = [...document.querySelectorAll('.field-row')].map(r => {
      const label = r.querySelector('.field-name')?.textContent?.trim() || '';
      const val = r.querySelector('.value-box')?.textContent?.trim() || '';
      const status = r.querySelector('.badge-status')?.textContent?.trim() || '';
      return `${label}\t${val}\t${status}`;
    });
    const text = rows.join('\n');
    try { await navigator.clipboard.writeText(text); toast('Form summary copied.', 'success'); }
    catch { fallbackCopy(text); }
  });
  const printBtn = document.getElementById('btn-print-form');
  if (printBtn) printBtn.addEventListener('click', () => window.print());

  document.querySelectorAll('[data-copy-value]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-copy-value');
      const val = document.getElementById('val-' + id)?.textContent?.trim() || '';
      try { await navigator.clipboard.writeText(val); toast('Copied.', 'success'); } catch { fallbackCopy(val); }
    });
  });

  document.querySelectorAll('[data-fix-field]').forEach(btn => {
    btn.addEventListener('click', () => {
      const fieldId = btn.getAttribute('data-fix-field');
      const templateId = btn.getAttribute('data-template');
      const box = document.getElementById('fix-' + fieldId);
      if (!box) return;
      if (!box.hidden) { box.hidden = true; box.innerHTML = ''; return; }
      const template = getTemplateById(templateId);
      const field = template?.sections.flatMap(s=>s.fields).find(f=>f.id===fieldId);
      if (!field) return;
      const current = document.getElementById('val-' + fieldId)?.textContent?.trim();
      const safeVal = current === 'No value yet' ? '' : (current || '');
      box.hidden = false;
      box.innerHTML = `
        <div class="inline-fix-inner">
          <label class="small" for="fix-input-${escapeHTML(fieldId)}">Save to your profile (${escapeHTML(field.profileKey)})</label>
          <div class="row gap-3 mt-3 wrap">
            <input id="fix-input-${escapeHTML(fieldId)}" class="inline-fix-input" type="text" value="${escapeHTML(safeVal)}" placeholder="Enter value">
            <button class="btn btn-primary btn-sm" data-save-fix="${escapeHTML(fieldId)}" data-template="${escapeHTML(templateId)}">Save</button>
            <button class="btn btn-ghost btn-sm" data-cancel-fix="${escapeHTML(fieldId)}">Cancel</button>
          </div>
          <p class="muted small mt-3">This updates your master profile so other forms can use it too.</p>
        </div>`;
      box.querySelector('[data-cancel-fix]')?.addEventListener('click', () => { box.hidden = true; box.innerHTML = ''; });
      box.querySelector('[data-save-fix]')?.addEventListener('click', () => {
        const input = box.querySelector('input');
        const value = input ? input.value.trim() : '';
        const user = getCurrentUser();
        if (!user) return;
        const profile = storage.getProfileByUser(user.id) || { userId: user.id, personal:{},contact:{},passport:{},family:{},education:[],tests:[],experience:[],referees:[],statements:{},funding:{},preferences:{},documents:[] };
        saveInlineFix(profile, field, value);
        toast('Saved to your profile.', 'success');
        refresh();
      });
    });
  });
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position='fixed'; ta.style.opacity='0';
  document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Copied.', 'success'); } catch { toast('Could not copy automatically.', 'warn'); }
  ta.remove();
}

/* ---------- routes ---------- */
addRoute('/', () => homePage());
addRoute('/login', () => loginPage(), { guestOnly: true });
addRoute('/register', () => registerPage(), { guestOnly: true });
addRoute('/dashboard', () => {
  const user = getCurrentUser();
  setPageTitle('Dashboard');
  const profile = storage.getProfileByUser(user.id);
  const apps = getApplications();
  const saved = (storage.getAll('savedListings').find(s => s.userId === user.id) || {listingIds:[]}).listingIds.length;
  const completeness = profile ? calcCompleteness(profile).percent : 0;
  const next = user.role === 'admin'
    ? { tone: 'info', title: 'Review the admin panel', text: 'Check open reports and listings that need verification.', href: '/admin', cta: 'Open admin panel' }
    : computeNextAction(profile, apps);
  const nd = nextDeadline(apps);
  return pageShell(`
    <section class="section">
      <div class="container">
        <div class="page-header">
          <div>
            <p class="eyebrow">Dashboard</p>
            <h1>Welcome, ${escapeHTML(user.name.split(/\\s+/)[0])}.</h1>
            <p class="muted">Here is your next step.</p>
          </div>
        </div>
        <div class="card next-action next-${escapeHTML(next.tone)} mt-4" role="region" aria-label="Next best action">
          <div>
            <p class="eyebrow">Next best action</p>
            <h2 class="h2-sm">${escapeHTML(next.title)}</h2>
            <p class="muted mt-3">${escapeHTML(next.text)}</p>
          </div>
          <a class="btn btn-primary" href="#${escapeHTML(next.href)}">${escapeHTML(next.cta)}</a>
        </div>
        <div class="grid-4 mt-5">
          ${statCard('Profile', profile ? (completeness + '% complete') : 'Not started', 'Complete your master profile to unlock matching and autofill.')}
          ${statCard('Applications', String(apps.length), 'Track every application and deadline in one place.')}
          ${statCard('Saved', String(saved), 'Opportunities you bookmarked.')}
          ${statCard('Next deadline', nd ? nd.info.text : 'None set', nd ? nd.app.title : 'Add a deadline to an application.')}
        </div>
        <div class="grid-2 mt-5">
          <div class="card">
            <div class="card-header-row"><h3>Quick actions</h3></div>
            <div class="action-list">
              <a class="action-item" href="#/profile"><span class="action-icon" aria-hidden="true">P</span><span><strong>Complete your profile</strong><span class="muted small block">Add education, tests and documents.</span></span></a>
              <a class="action-item" href="#/forms"><span class="action-icon" aria-hidden="true">F</span><span><strong>Open form autofill</strong><span class="muted small block">See university forms pre-filled from your profile.</span></span></a>
              <a class="action-item" href="#/discover"><span class="action-icon" aria-hidden="true">D</span><span><strong>Discover opportunities</strong><span class="muted small block">Search scholarships and universities.</span></span></a>
              <a class="action-item" href="#/trust"><span class="action-icon" aria-hidden="true">T</span><span><strong>Check a message</strong><span class="muted small block">Paste an offer to spot scam signals.</span></span></a>
            </div>
          </div>
          <div class="card">
            <div class="card-header-row"><h3>Recent applications</h3><a href="#/applications" class="small">View all</a></div>
            ${apps.length ? `<ul class="simple-list">${apps.slice(0,4).map(a => `<li class="simple-list-item"><span><a href="#/applications/${encodeURIComponent(a.id)}"><strong>${escapeHTML(a.title)}</strong></a><span class="muted small block">${escapeHTML(a.status)}${a.deadline ? ' &middot; due ' + escapeHTML(formatDate(a.deadline)) : ''}</span></span>${dueBadge(deadlineInfo(a.deadline))}</li>`).join('')}</ul>`
            : `<div class="empty-state"><p class="muted">No applications yet.</p><a class="btn btn-secondary btn-sm mt-3" href="#/discover">Find an opportunity</a></div>`}
          </div>
        </div>
      </div>
    </section>`);
}, { auth: true });


/* ---------- first-run onboarding (3 steps, dismissible, shown once) ---------- */
const ONBOARDING_STEPS = [
  { title: 'Welcome to ScholarPath', body: 'ScholarPath helps you prepare study-abroad and scholarship applications: one profile, pre-filled form previews, a tracker and scam checks. It does not submit anything for you.' },
  { title: 'Build your profile once', body: 'Add your details in the profile wizard. It saves as you type, and every form preview, match score and draft reads from it. Skip anything you do not have yet.' },
  { title: 'See your matches', body: 'Open Discover to see listings with an explainable match score, then add the ones you like to your tracker. Always confirm details on the official website.' }
];
let onboardingOpen = false;
let onboardingAborted = false;
window.addEventListener('hashchange', () => {
  // If the person navigates elsewhere before finishing, close the welcome without marking it done.
  if (!onboardingOpen) return;
  const path = (location.hash.slice(1).split('?')[0]) || '/';
  if (path !== '/dashboard' && path !== '/profile') { onboardingAborted = true; closeModal(); }
});
function maybeShowOnboarding() {
  const user = getCurrentUser();
  if (!user || user.role !== 'applicant' || onboardingOpen) return;
  const path = (location.hash.slice(1).split('?')[0]) || '/';
  if (path !== '/dashboard' && path !== '/profile') return;
  if (storage.getSettings(user.id).onboardingDone) return;
  onboardingOpen = true;
  let step = 0;
  onboardingAborted = false;
  const finish = () => { if (!onboardingAborted) storage.saveSettings(user.id, { onboardingDone: true }); onboardingOpen = false; };
  const render = (m) => {
    const s = ONBOARDING_STEPS[step];
    const last = step === ONBOARDING_STEPS.length - 1;
    m.root.querySelector('.modal-body').innerHTML = `
      <p class="eyebrow">Step ${step + 1} of ${ONBOARDING_STEPS.length}</p>
      <h4>${escapeHTML(s.title)}</h4>
      <p class="mt-3">${escapeHTML(s.body)}</p>
      <div class="row-between mt-5">
        <button class="btn btn-ghost" type="button" id="onb-skip">Skip</button>
        <span class="row gap-3">
          ${step > 0 ? '<button class="btn btn-secondary" type="button" id="onb-back">Back</button>' : ''}
          <button class="btn btn-primary" type="button" id="onb-next">${last ? 'Get started' : 'Next'}</button>
        </span>
      </div>`;
    m.root.querySelector('#onb-skip').addEventListener('click', () => closeModal());
    m.root.querySelector('#onb-back')?.addEventListener('click', () => { step -= 1; render(m); m.root.querySelector('#onb-next').focus(); });
    m.root.querySelector('#onb-next').addEventListener('click', () => { if (last) closeModal(); else { step += 1; render(m); m.root.querySelector('#onb-next').focus(); } });
  };
  const m = openModal({ title: 'Quick welcome', contentHTML: '', onClose: finish });
  render(m);
  m.root.querySelector('#onb-next').focus();
}

function statCard(label, value, note) {
  return `<div class="card stat-card"><p class="stat-label">${escapeHTML(label)}</p><p class="stat-value">${escapeHTML(value)}</p><p class="muted small">${escapeHTML(note)}</p></div>`;
}
addRoute('/profile', () => { setPageTitle('My Profile'); return pageShell(renderProfilePage()); }, { auth: true });
addRoute('/forms', () => formsListPage(), { auth: true });
addRoute('/forms/:id', (ctx) => formDetailPage(ctx), { auth: true });
  addRoute('/discover', () => discoverPage());
  addRoute('/listing/:id', (ctx) => listingDetailPage(ctx));
  addRoute('/guides', () => guidesPage());
  addRoute('/guides/:slug', (ctx) => guideDetailPage(ctx));
  addRoute('/applications', () => applicationsPage(), { auth: true });
  addRoute('/applications/:id', (ctx) => applicationDetailPage(ctx), { auth: true });
  addRoute('/trust', () => trustPage());
  addRoute('/writing', () => writingPage(), { auth: true });
  addRoute('/cv', () => cvPage(), { auth: true });
  addRoute('/professors', () => professorsPage(), { auth: true });
  addRoute('/admin', () => adminPage(), { auth: true, role: 'admin' });
addRoute('/privacy', () => {
  setPageTitle('Privacy & your data');
  const user = getCurrentUser();
  return pageShell(`
    <section class="section"><div class="container narrow">
      <p class="eyebrow">Privacy</p>
      <h1>Your data stays in your control.</h1>
      <p class="lead">ScholarPath is a prototype. your data is stored locally in this browser, not on a server.</p>
      <div class="notice mt-5"><strong>Public demo:</strong> data lives only in your browser. Passwords are hashed in the browser, which is prototype-level security. Do not enter sensitive details such as a real passport number.</div>
      <div class="card mt-5">
        <h3>What is stored</h3>
        <ul class="check-list mt-3">
          <li><span class="check" aria-hidden="true">&bull;</span> Account and profile details you enter</li>
          <li><span class="check">•</span> Saved listings, applications, drafts, and reports</li>
          <li><span class="check">•</span> Settings (theme, language, chat consent)</li>
        </ul>
        <h3 class="mt-5">What is not done</h3>
        <ul class="check-list mt-3">
          <li><span class="check">•</span> No real payment or visa processing</li>
          <li><span class="check">•</span> No selling of your data</li>
          <li><span class="check">•</span> API keys are never stored in the browser (Layer B uses a server .env)</li>
        </ul>
 <h3 class="mt-5">Assistant and your profile</h3>
        <p class="muted mt-3">By default the chat assistant answers from ScholarPath guides only and does not read your profile. You can let it read your profile to answer questions like "what am I missing for Germany". The profile is read on this device. If an optional AI server is configured, only a short summary is sent with your question.</p>
        <label class="row gap-3 mt-3 consent-row"><input type="checkbox" id="chat-consent" ${!user ? 'disabled' : ''} ${user && hasProfileConsent() ? 'checked' : ''}><span>Let the assistant read my profile</span></label>
        ${!user ? '<p class="muted small mt-3">Log in to change this setting.</p>' : ''}
        <div class="mt-5 row gap-3 wrap">
          <button class="btn btn-secondary" id="btn-export-data" ${!user ? 'disabled' : ''}>Export my data</button>
          <button class="btn btn-danger" id="btn-delete-data" ${!user ? 'disabled' : ''}>Delete my data</button>
          ${!user ? '<span class="muted small">Log in to export or delete your account data.</span>' : ''}
        </div>
      </div>
    </div></section>`);
});
setNotFound(() => { setPageTitle('Page not found'); return pageShell(`<section class="section"><div class="container narrow"><p class="eyebrow">404</p><h1>Page not found</h1><p class="muted">That page doesn't exist. Try the home page or discovery.</p><div class="mt-4"><a class="btn btn-primary" href="#/">Go home</a> <a class="btn btn-secondary" href="#/discover">Explore opportunities</a></div></div></section>`); });

/* ---------- environment checks and storage health ---------- */
function showAppNotice(html, id) {
  let bar = document.getElementById('app-notice');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'app-notice'; bar.className = 'app-notice'; bar.setAttribute('role', 'status');
    document.getElementById('app-shell').prepend(bar);
  }
  let row = bar.querySelector(`[data-notice="${id}"]`);
  if (!row) { row = document.createElement('p'); row.setAttribute('data-notice', id); bar.appendChild(row); }
  row.innerHTML = html;
}
function clearAppNotice(id) {
  const bar = document.getElementById('app-notice');
  bar?.querySelector(`[data-notice="${id}"]`)?.remove();
  if (bar && !bar.children.length) bar.remove();
}

function environmentProblem() {
  if (location.protocol === 'file:') return 'ScholarPath cannot run when index.html is opened straight from a folder, because the browser blocks its scripts. Start a local server (for example run "npx serve ." in the project folder) and open the address it shows, or use the hosted version.';
  if (!(window.crypto && window.crypto.subtle)) return 'This page needs a secure connection (HTTPS or localhost) so the browser can protect passwords. Open it over HTTPS or from localhost.';
  return '';
}

function watchStorage() {
  storage.getDB();
  let lastToast = 0;
  const handle = (s) => {
    if (s.mode === 'memory') showAppNotice('Browser storage is unavailable (private mode or blocked). You can keep using ScholarPath, but your changes will be lost when you close this tab.', 'storage');
    else if (s.error === 'quota') {
      showAppNotice('Browser storage is full, so your latest change was not saved. Export your data from the Privacy page and delete old drafts or chat history.', 'storage');
      if (Date.now() - lastToast > 8000) { toast('Storage is full. Your latest change was not saved.', 'danger', 7000); lastToast = Date.now(); }
    } else if (s.nearlyFull) showAppNotice('Browser storage is almost full. Export your data from the Privacy page and remove drafts or chat history you no longer need.', 'storage');
    else clearAppNotice('storage');
    if (s.recovered) { showAppNotice('Saved data could not be read, so ScholarPath started fresh. A copy of the unreadable data was kept in this browser.', 'recovered'); }
  };
  storage.onStatus(handle);
  handle(storage.getStatus());
  // Another tab changed the data: reload from storage and redraw (unless a dialog is open).
  window.addEventListener('storage', (e) => {
    if (e.key !== storage.DB_KEY) return;
    storage.invalidate();
    if (document.getElementById('modal-root')?.getAttribute('aria-hidden') === 'false') return;
    renderNav(); applyTheme();
    if (!getCurrentUser() && (getHashPathSafe() !== '/')) { /* session ended in another tab */ }
    refresh();
  });
}
function getHashPathSafe() { return (location.hash.slice(1).split('?')[0]) || '/'; }

/* ---------- boot ---------- */
async function boot() {
  const problem = environmentProblem();
  if (problem) {
    document.getElementById('main').innerHTML = `<div class="container section"><div class="card"><h2>ScholarPath needs a web server</h2><p class="mt-3">${escapeHTML(problem)}</p></div></div>`;
    return;
  }
  watchStorage();
  await ensureSeed();
  setupNav();
  applyTheme();
  renderNav();
  startRouter(async (renderFn) => {
    const html = await renderFn();
    mount(html);
    attachAuthHandlers();
    attachPrivacyHandlers();
    attachProfileHandlers(main(), () => { refresh(); });
    attachAutofillHandlers();
    attachDiscoverHandlers();
    attachTrustHandlers();
    attachWritingHandlers();
    attachCvHandlers();
    attachProfessorsHandlers();
    attachApplicationsHandlers();
    attachListingTrackHandler();
    attachAdminHandlers();
    attachChatbotHandlers();
    maybeShowOnboarding();
    window.__spBooted = true;
  });
}

function attachPrivacyHandlers() {
  const consent = document.getElementById('chat-consent');
  if (consent) consent.addEventListener('change', () => {
    setProfileConsent(consent.checked);
    toast(consent.checked ? 'The assistant can now read your profile on this device.' : 'The assistant will no longer read your profile.', 'success');
  });
  const exportBtn = document.getElementById('btn-export-data');
  if (exportBtn) exportBtn.addEventListener('click', () => {
    const user = getCurrentUser();
    if (!user) return;
    const data = storage.exportUserData(user.id);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'scholarpath-my-data.json';
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Your data export was downloaded.', 'success');
  });
  const delBtn = document.getElementById('btn-delete-data');
  if (delBtn) delBtn.addEventListener('click', async () => {
    const user = getCurrentUser();
    if (!user) return;
    const ok = await confirmDialog({ title: 'Delete my data', message: 'This will delete your account and all local data for it from this browser. This cannot be undone.', confirmLabel: 'Delete my data', danger: true });
    if (!ok) return;
    storage.deleteUserData(user.id);
    logout(); applyTheme(); renderNav();
    toast('Your data was deleted from this browser.', 'success');
    navigate('/');
  });
}

boot().catch((err) => {
  console.error(err);
  main().innerHTML = `<div class="container section"><div class="card"><h2>Something went wrong</h2><p class="muted">The app could not start. Please refresh. If the problem continues, reset demo data.</p><pre class="small muted">${escapeHTML(err.message || String(err))}</pre></div></div>`;
});


