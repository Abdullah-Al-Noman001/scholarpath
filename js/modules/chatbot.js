/**
 * chatbot.js - ScholarPath assistant.
 *   Layer A (default): local retrieval + intent router. No server, no key.
 *   Layer B (optional): a small proxy server. Only used when AI_SERVER_URL is set and /api/health succeeds.
 * Profile data is read only when the user has turned on "chatConsentProfile".
 */
import { searchKnowledge, searchFieldHelp, topicSuggestions, tokenize } from '../data/knowledge.js';
import { getCurrentUser } from '../auth.js';
import { storage } from '../storage.js';
import { getApplications, deadlineInfo, APP_STATUSES } from './tracker.js';
import { getTemplates, evaluateTemplate, missingFieldsReport } from './autofill.js';
import { scoreListing } from './match.js';
import { formatDate } from '../ui.js';

/** Base URL of the optional AI server (Layer B). Leave empty to run fully offline. Example: 'http://localhost:8787' */
export const AI_SERVER_URL = '';
const AI_TIMEOUT_MS = 12000;
const MAX_HISTORY = 100;

/* ---------------- session persistence ---------------- */
function sessionKey() { const u = getCurrentUser(); return u ? u.id : 'guest'; }

export function getChatSession() {
  const key = sessionKey();
  const sess = storage.getAll('chatSessions').find(s => s.userId === key);
  return sess || { userId: key, messages: [] };
}

export function addChatMessage(role, text, meta) {
  const key = sessionKey();
  const all = storage.getAll('chatSessions');
  const idx = all.findIndex(s => s.userId === key);
  const msg = { role, text: String(text || ''), ts: new Date().toISOString(), meta: meta || {} };
  if (idx >= 0) {
    const messages = Array.isArray(all[idx].messages) ? all[idx].messages : [];
    messages.push(msg);
    storage.update('chatSessions', all[idx].id, { messages: messages.slice(-MAX_HISTORY) });
  } else {
    storage.insert('chatSessions', { userId: key, messages: [msg] });
  }
  return msg;
}

export function clearChatSession() {
  const key = sessionKey();
  const mine = storage.getAll('chatSessions').filter(s => s.userId === key);
  for (const s of mine) storage.remove('chatSessions', s.id);
}

/* ---------------- consent ---------------- */
export function hasProfileConsent() {
  const u = getCurrentUser();
  return !!u && storage.getSettings(u.id).chatConsentProfile === true;
}
export function setProfileConsent(on) {
  const u = getCurrentUser();
  if (!u) return false;
  storage.saveSettings(u.id, { chatConsentProfile: !!on });
  return true;
}

/* ---------------- page-aware chips ---------------- */
export function suggestedQuestions(path) {
  const p = String(path || '/').toLowerCase();
  if (p.startsWith('/forms')) return ['What do Filled, Check and Missing mean?', 'What is a referee?', 'What am I missing for Germany?'];
  if (p.startsWith('/profile')) return ['What should I put under education?', 'Why do forms ask for the grade scale?', 'What is the master profile?'];
  if (p.startsWith('/discover') || p.startsWith('/listing')) return ['What does the match score mean?', 'How do I spot a fake scholarship?', 'What does the trust level mean?'];
  if (p.startsWith('/applications')) return ['Summarize my applications', 'What is a conditional offer?', 'Show my deadlines'];
  if (p.startsWith('/trust')) return ['How do I spot a fake scholarship?', 'Should I pay fees to an agent?', 'What should I do if I was scammed?'];
  if (p.startsWith('/writing')) return ['How do I write a good SOP?', 'How do I ask for a recommendation letter?', 'Start an SOP'];
  if (p.startsWith('/cv')) return ['Is the CV builder ATS-friendly?', 'How long should my CV be?'];
  if (p.startsWith('/professors')) return ['How do I email a professor?', 'What if a professor does not reply?'];
  return ['What is ScholarPath?', 'How do I spot a fake scholarship?', 'Where is my data stored?'];
}

/* ---------------- intent router (pure, testable) ---------------- */
const PAGES = [
  { path: '/dashboard', label: 'Dashboard', words: ['dashboard', 'home page', 'overview'] },
  { path: '/profile', label: 'My profile', words: ['profile', 'my details', 'my information'] },
  { path: '/forms', label: 'University forms', words: ['forms', 'autofill', 'form list', 'templates'] },
  { path: '/discover', label: 'Discover', words: ['discover', 'scholarships', 'listings', 'universities', 'opportunities', 'search'] },
  { path: '/guides', label: 'Guides', words: ['guides', 'guide', 'help articles'] },
  { path: '/trust', label: 'Trust Center', words: ['trust', 'scam checker', 'scam', 'report'] },
  { path: '/writing', label: 'Writing assistant', words: ['writing', 'writer', 'draft', 'letters'] },
  { path: '/cv', label: 'CV builder', words: ['cv', 'resume'] },
  { path: '/professors', label: 'Professor finder', words: ['professor', 'professors', 'supervisor'] },
  { path: '/applications', label: 'Applications', words: ['applications', 'tracker', 'deadlines', 'deadline'] },
  { path: '/privacy', label: 'Privacy and data', words: ['privacy', 'my data', 'export', 'delete my data'] }
];

const COUNTRY_WORDS = {
  tpl_commonapp_usa: ['usa', 'us', 'america', 'american', 'common app', 'commonapp', 'united states'],
  tpl_ucas_uk: ['uk', 'britain', 'british', 'england', 'ucas', 'united kingdom'],
  tpl_uniassist_de: ['germany', 'german', 'uni assist', 'uniassist', 'uni-assist', 'deutschland'],
  tpl_canada_uni: ['canada', 'canadian'],
  tpl_australia_uni: ['australia', 'australian', 'aus'],
  tpl_mext_japan: ['japan', 'japanese', 'mext'],
  tpl_csc_china: ['china', 'chinese', 'csc'],
  tpl_gks_korea: ['korea', 'korean', 'gks'],
  tpl_studielink_nl: ['netherlands', 'dutch', 'holland', 'studielink'],
  tpl_malaysia_uni: ['malaysia', 'malaysian']
};

const WRITING_TYPES = [
  { id: 'sop', words: ['sop', 'statement of purpose', 'personal statement', 'motivation letter'] },
  { id: 'lor', words: ['lor', 'recommendation', 'reference letter'] },
  { id: 'cover', words: ['cover letter'] },
  { id: 'scholarship', words: ['scholarship letter', 'why me'] },
  { id: 'approach', words: ['approach email', 'professor email', 'email a professor', 'approach letter'] }
];

function norm(s) { return ` ${String(s || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim()} `; }
function hasWord(n, w) { return n.includes(` ${w} `) || n.includes(` ${w}s `); }

function findTemplateByText(text, templates) {
  const n = norm(text);
  for (const t of templates) {
    const words = COUNTRY_WORDS[t.id] || [];
    if (words.some(w => hasWord(n, w))) return t;
  }
  const toks = tokenize(text);
  let best = null;
  for (const t of templates) {
    const tt = tokenize(`${t.country} ${t.name}`);
    const overlap = tt.filter(x => toks.includes(x)).length;
    if (overlap && (!best || overlap > best.overlap)) best = { t, overlap };
  }
  return best && best.overlap >= 1 ? best.t : null;
}

/** Decide what the user wants. Returns { type, ... } or { type: 'none' }. */
export function routeIntent(text, ctx = {}) {
  const n = norm(text);
  const templates = ctx.templates || [];
  const listings = ctx.listings || [];

  // what am I missing for <country>
  if (/\b(missing|lack|need|ready)\b/.test(n) && /\b(for|on|in)\b/.test(n) && (/\bwhat\b/.test(n) || /\bam i\b/.test(n))) {
    const t = findTemplateByText(text, templates);
    if (t) return { type: 'missing', template: t };
  }
  // match score for <listing>
  if (/\b(match|score|fit)\b/.test(n) && /\b(for|with|on)\b/.test(n) && /\b(my|the)\b/.test(n)) {
    const toks = tokenize(text);
    let best = null;
    for (const l of listings) {
      const lt = tokenize(`${l.title} ${l.country}`);
      const overlap = lt.filter(x => toks.includes(x) && !['match', 'score', 'fit'].includes(x)).length;
      if (overlap && (!best || overlap > best.overlap)) best = { l, overlap };
    }
    if (best && best.overlap >= 1) return { type: 'match', listing: best.l };
    return { type: 'match', listing: null };
  }
  // summarize applications
  if (/\b(summari[sz]e|summary|overview|status)\b/.test(n) && /\bapplication/.test(n)) return { type: 'apps_summary' };
  if (/\b(show|list|see|view|what are)\b/.test(n) && /\bdeadline/.test(n)) return { type: 'deadlines' };

  // start a writing draft
  if (/\b(start|write|draft|begin|create|help me write)\b/.test(n)) {
    for (const w of WRITING_TYPES) if (w.words.some(x => n.includes(` ${x} `) || n.includes(` ${x}`))) return { type: 'writing', writingType: w.id };
  }
  // open a form by country/system
  if (/\b(open|show|go|take|start|see|view)\b/.test(n) && /\b(form|application form|template)\b/.test(n)) {
    const t = findTemplateByText(text, templates);
    if (t) return { type: 'open_form', template: t };
    return { type: 'open_page', page: PAGES.find(p => p.path === '/forms') };
  }
  // open a page
  if (/\b(open|show me|go to|take me|navigate|visit|bring me)\b/.test(n)) {
    for (const p of PAGES) if (p.words.some(w => n.includes(` ${w} `))) return { type: 'open_page', page: p };
    const t = findTemplateByText(text, templates);
    if (t) return { type: 'open_form', template: t };
  }
  return { type: 'none' };
}

/* ---------------- answering ---------------- */
function bySource(label) { return { guides: 'From ScholarPath guides', applications: 'From your applications', profile: 'From your profile', ai: 'AI-generated, please verify with official sources', none: '' }[label] || ''; }
export const SOURCE_LABELS = { guides: bySource('guides'), applications: bySource('applications'), profile: bySource('profile'), ai: bySource('ai') };

function pageHint(path) {
  const p = String(path || '/').toLowerCase();
  const m = PAGES.find(x => p.startsWith(x.path));
  return m ? `You are on ${m.label}.` : '';
}

function profileSummaryForAI(profile) {
  if (!profile) return '';
  const e = (profile.education || [])[0] || {};
  const prefs = profile.preferences || {};
  return [
    e.degree ? `Latest education: ${e.degree}${e.major ? ' in ' + e.major : ''}` : '',
    (prefs.levels || []).length ? `Preferred levels: ${prefs.levels.join(', ')}` : '',
    (prefs.fields || []).length ? `Preferred fields: ${prefs.fields.join(', ')}` : '',
    (prefs.countries || []).length ? `Preferred countries: ${prefs.countries.join(', ')}` : ''
  ].filter(Boolean).join('; ');
}

function answerLocal(text, ctx) {
  const intent = routeIntent(text, ctx);
  const consent = !!ctx.consent;
  const profile = ctx.profile || null;
  const path = ctx.path || '/';

  switch (intent.type) {
    case 'open_page':
      return { text: `${intent.page.label} is one click away. Use the button to open it.`, source: 'guides', actions: [{ label: `Open ${intent.page.label}`, href: intent.page.path }] };
    case 'open_form':
      return { text: `Here is the ${intent.template.name} preview. Use the button to open it. It shows each field as Filled, Check, Missing or Document.`, source: 'guides', actions: [{ label: `Open ${intent.template.country} form`, href: `/forms/${intent.template.id}` }] };
    case 'writing':
      return { text: 'I can take you to the Writing assistant for this type of draft. It makes a starting draft from your profile with placeholders where facts are missing. Edit it in your own words.', source: 'guides', actions: [{ label: 'Open Writing assistant', href: `/writing?type=${intent.writingType}` }] };
    case 'deadlines': {
      const apps = (ctx.applications || []).filter(a => a.deadline).sort((a, b) => String(a.deadline).localeCompare(String(b.deadline))).slice(0, 5);
      const actions = [{ label: 'Open Applications', href: '/applications' }];
      if (!apps.length) return { text: 'You have no application deadlines saved yet. Add a deadline to an application and it will show up here.', source: 'applications', actions };
      const lines = apps.map(a => `\u2022 ${a.title}: ${formatDate(a.deadline)} (${deadlineInfo(a.deadline, ctx.today || new Date()).text.toLowerCase()})`);
      return { text: `Your nearest deadlines:\n${lines.join('\n')}`, source: 'applications', actions };
    }
    case 'apps_summary': {
      const apps = ctx.applications || [];
      const actions = [{ label: 'Open Applications', href: '/applications' }];
      if (!apps.length) return { text: 'You have no applications yet. Add one from the Applications page to start tracking.', source: 'applications', actions };
      const counts = {};
      for (const a of apps) counts[a.status || 'Planning'] = (counts[a.status || 'Planning'] || 0) + 1;
      const parts = APP_STATUSES.filter(s => counts[s]).map(s => `${counts[s]} ${s.toLowerCase()}`);
      const dated = apps.filter(a => a.deadline).map(a => ({ a, info: deadlineInfo(a.deadline, ctx.today || new Date()) })).filter(x => x.info.days !== null).sort((x, y) => x.info.days - y.info.days);
      const next = dated.find(x => x.info.days >= 0) || dated[0];
      return { text: `You have ${apps.length} application${apps.length === 1 ? '' : 's'}: ${parts.join(', ')}.${next ? ` Next deadline: ${next.a.title} (${next.info.text.toLowerCase()}).` : ' None has a deadline set yet.'}`, source: 'applications', actions };
    }
    case 'missing': {
      const formAction = { label: `Open ${intent.template.country} form`, href: `/forms/${intent.template.id}` };
      if (!consent || !profile) {
        return { text: `To check what is missing for ${intent.template.country} I would need to read your profile, and profile access is off. You can turn it on under Privacy, or open the form: it shows the same checklist without me reading your profile.`, source: 'guides', actions: [formAction, { label: 'Open Privacy settings', href: '/privacy' }] };
      }
      const ev = evaluateTemplate(intent.template, profile);
      const miss = missingFieldsReport(ev).slice(0, 8);
      if (!miss.length) return { text: `From your profile: nothing is missing for ${intent.template.country}. Review the fields marked Check and confirm everything on the official form.`, source: 'profile', actions: [formAction] };
      const lines = miss.map(m => `\u2022 ${m.label}${m.status === 'needs-document' ? ' (document)' : ''}`);
      return { text: `For ${intent.template.country} your form is ${ev.percent}% ready. Still missing or to prepare:\n${lines.join('\n')}`, source: 'profile', actions: [formAction, { label: 'Fix in profile', href: '/profile' }] };
    }
    case 'match': {
      if (!consent || !profile) return { text: 'Match scores use your profile, and profile access is off. Turn it on under Privacy, or open the listing page, which shows the score directly.', source: 'guides', actions: [{ label: 'Open Privacy settings', href: '/privacy' }, { label: 'Open Discover', href: '/discover' }] };
      const saved = (ctx.savedIds || []);
      const pool = (ctx.listings || []);
      if (!intent.listing) return { text: 'Tell me which listing, for example "my match score for the DAAD scholarship". I can only name listings that are in Discover.', source: 'guides', actions: [{ label: 'Open Discover', href: '/discover' }] };
      const res = scoreListing(intent.listing, profile);
      const note = saved.includes(intent.listing.id) ? '' : ' (this one is not in your saved list)';
      return { text: `From your profile: ${intent.listing.title} is a ${res.percent}% rule-based match${note}. Met: ${res.reasons.met.length}, missing: ${res.reasons.missing.length}, unknown: ${res.reasons.unknown.length}. It is not a guarantee.`, source: 'profile', actions: [{ label: 'See match details', href: `/listing/${intent.listing.id}` }], _pool: pool.length };
    }
    default: break;
  }

  // Field help ("what is a referee", "what is passport number")
  const field = searchFieldHelp(text, ctx.templates || []);
  const results = searchKnowledge(text, 3);
  if (field && (!results.length || field.score >= 0.85)) {
    const bits = [field.help, field.why ? `Why it is asked: ${field.why}` : '', field.how ? `How to answer: ${field.how}` : ''].filter(Boolean);
    return { text: `${field.label}: ${bits.join(' ')}`, source: 'guides', actions: [{ label: 'Open forms', href: '/forms' }] };
  }
  if (results.length) {
    const top = results[0];
    const more = results.slice(1, 3).map(r => r.q);
    let reply = top.a;
    if (more.length) reply += `\n\nRelated: ${more.join(' / ')}`;
    const hint = pageHint(path);
    if (hint) reply += `\n\n${hint}`;
    return { text: reply, source: 'guides', actions: [], related: more, snippets: results.map(r => `${r.q} ${r.a}`) };
  }
  if (field) {
    const bits = [field.help, field.why ? `Why it is asked: ${field.why}` : ''].filter(Boolean);
    return { text: `${field.label}: ${bits.join(' ')}`, source: 'guides', actions: [{ label: 'Open forms', href: '/forms' }] };
  }
  return {
    text: 'I am not sure about that. I can help with using ScholarPath, forms and documents, writing letters, professors, interviews, offers and scam safety. For official rules, fees and deadlines, check the university or scholarship website.',
    source: 'none', actions: [], suggestions: topicSuggestions().slice(0, 4), notFound: true
  };
}

/* ---------------- Layer B (optional) ---------------- */
let aiState = { checked: false, available: false };

export async function checkAIHealth(fetchImpl = (typeof fetch === 'function' ? fetch : null), url = AI_SERVER_URL) {
  if (aiState.checked) return aiState.available;
  aiState.checked = true;
  if (!url || !fetchImpl) return false;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 4000);
    const r = await fetchImpl(`${url.replace(/\/$/, '')}/api/health`, { signal: ctl.signal });
    clearTimeout(t);
    const j = await r.json();
    aiState.available = !!(r.ok && j && j.ok && j.aiConfigured);
  } catch { aiState.available = false; }
  return aiState.available;
}

export function resetAIState() { aiState = { checked: false, available: false }; }

async function askAI(text, local, ctx, fetchImpl, url) {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), AI_TIMEOUT_MS);
    const context = [
      `Current page: ${ctx.path || '/'}`,
      ...(local.snippets || []).slice(0, 3).map((s, i) => `ScholarPath snippet ${i + 1}: ${s}`),
      ctx.consent && ctx.profile ? `User profile summary (shared with consent): ${profileSummaryForAI(ctx.profile)}` : ''
    ].filter(Boolean).join('\n');
    const r = await fetchImpl(`${url.replace(/\/$/, '')}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
      body: JSON.stringify({ messages: [{ role: 'user', content: text }], context })
    });
    clearTimeout(t);
    if (!r.ok) return null;
    const j = await r.json();
    return j && typeof j.answer === 'string' && j.answer.trim() ? j.answer.trim() : null;
  } catch { return null; }
}

/** Build the data context the router needs. Profile is included only with consent. */
export function buildContext(path) {
  const user = getCurrentUser();
  const consent = hasProfileConsent();
  const saved = user ? ((storage.getAll('savedListings').find(s => s.userId === user.id) || {}).listingIds || []) : [];
  return {
    path,
    templates: getTemplates(),
    listings: storage.getAll('listings').filter(l => !l.archived),
    applications: getApplications(),
    savedIds: saved,
    consent,
    profile: consent && user ? storage.getProfileByUser(user.id) : null,
    today: new Date()
  };
}

export async function answerUserMessage(input, opts = {}) {
  const text = String(input || '').trim();
  if (!text) return { text: 'Type a question and I will help.', source: 'none', actions: [] };
  const ctx = opts.ctx || buildContext(opts.path || (typeof location !== 'undefined' ? location.hash.replace(/^#/, '').split('?')[0] : '/'));
  const local = answerLocal(text, ctx);
  const fetchImpl = opts.fetchImpl || (typeof fetch === 'function' ? fetch : null);
  // Layer B only for open questions Layer A could not answer with an action or a precise result.
  const aiUrl = opts.aiUrl ?? AI_SERVER_URL;
  if (aiUrl && fetchImpl && (local.source === 'none' || (local.source === 'guides' && !local.actions.length))) {
    if (await checkAIHealth(fetchImpl, aiUrl)) {
      const ai = await askAI(text, local, ctx, fetchImpl, aiUrl);
      if (ai) return { text: ai, source: 'ai', actions: local.actions || [] };
    }
  }
  return local;
}

export { answerLocal };
