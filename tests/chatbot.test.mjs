import test from 'node:test';
import assert from 'node:assert/strict';
import { installLocalStorage, fullProfile } from './helpers.mjs';
installLocalStorage();
const { KNOWLEDGE, searchKnowledge, searchFieldHelp, tokenize, stem } = await import('../js/data/knowledge.js');
const { routeIntent, answerUserMessage, suggestedQuestions, AI_SERVER_URL } = await import('../js/modules/chatbot.js');
const { getBaseTemplates } = await import('../js/modules/autofill.js');

const templates = getBaseTemplates();
const listings = [{ id: 'l1', title: 'DAAD Scholarship (Sample listing)', country: 'Germany', deadline: '2027-01-01', requirements: { level: 'Masters', field: 'Any', cgpa: 3.0, language: 'IELTS 6.5', budget: 0 } }];
const base = { templates, listings, applications: [], consent: false, profile: null, path: '/', today: new Date(2026, 11, 7) };

test('knowledge base has 60+ unique entries across the required topics', () => {
  assert.ok(KNOWLEDGE.length >= 60);
  assert.equal(new Set(KNOWLEDGE.map(k => k.id)).size, KNOWLEDGE.length);
  const topics = new Set(KNOWLEDGE.map(k => k.topic));
  for (const t of ['app', 'profile', 'writing', 'cv', 'professors', 'interview', 'offers', 'safety', 'deadlines']) assert.ok(topics.has(t), t);
});

test('knowledge never states specific fees, scores or visa rules as facts', () => {
  const text = KNOWLEDGE.map(k => k.a).join(' ');
  assert.ok(!/\b\d{2,}\s?(USD|EUR|GBP|euro|dollars?)\b/i.test(text));
  assert.ok(!/IELTS\s+[5-9](\.\d)?\b/.test(text));
});

test('tokenizer and stemmer', () => {
  assert.deepEqual(tokenize('The scholarships are Fake!'), ['scholarship', 'fake']);
  assert.equal(stem('universities'), 'university');
  assert.equal(stem('writing'), 'writ');
});

test('retrieval finds the right entry, handles synonyms, and returns nothing for nonsense', () => {
  assert.equal(searchKnowledge('how do I spot a fake scholarship')[0].id, 'k57');
  assert.equal(searchKnowledge('what is a referee')[0].id, 'k15');
  assert.equal(searchKnowledge('my deadline passed what now')[0].id, 'k63');
  assert.equal(searchKnowledge('how do I delete my account data')[0].id, 'k8');
  assert.equal(searchKnowledge('resume length')[0].id, 'k38');
  assert.deepEqual(searchKnowledge('blorptastic zebra quantum'), []);
  assert.deepEqual(searchKnowledge(''), []);
  assert.deepEqual(searchKnowledge('the of and'), []);
});

test('field help search uses template field text', () => {
  const r = searchFieldHelp('what is passport number', templates);
  assert.equal(r.label, 'Passport number');
  assert.ok(r.help.length > 0);
  assert.equal(searchFieldHelp('what is quantum entanglement', templates), null);
});

test('intent router: pages, forms, writing, deadlines, summary, missing, match', () => {
  assert.equal(routeIntent('show my deadlines', base).type, 'deadlines');
  assert.equal(routeIntent('summarize my applications', base).type, 'apps_summary');
  assert.equal(routeIntent('open the Japan form', base).template.id, 'tpl_mext_japan');
  assert.equal(routeIntent('open Germany form', base).template.id, 'tpl_uniassist_de');
  assert.equal(routeIntent('start an SOP', base).writingType, 'sop');
  assert.equal(routeIntent('write a cover letter', base).writingType, 'cover');
  assert.equal(routeIntent('take me to the dashboard', base).page.path, '/dashboard');
  assert.equal(routeIntent('go to my cv', base).page.path, '/cv');
  assert.equal(routeIntent('what am I missing for Canada', base).template.id, 'tpl_canada_uni');
  assert.equal(routeIntent('what is my match score for the DAAD scholarship', base).type, 'match');
  assert.equal(routeIntent('how do i email a professor', base).type, 'none');
});

test('profile-based answers need consent and say where they came from', async () => {
  const off = await answerUserMessage('what am I missing for Germany', { ctx: base });
  assert.match(off.text, /profile access is off/);
  assert.equal(off.source, 'guides');
  const on = await answerUserMessage('what am I missing for Germany', { ctx: { ...base, consent: true, profile: { ...fullProfile(), education: [], tests: [] } } });
  assert.equal(on.source, 'profile');
  assert.match(on.text, /ready|missing/i);
  const m = await answerUserMessage('my match score for the DAAD scholarship', { ctx: { ...base, consent: true, profile: fullProfile() } });
  assert.equal(m.source, 'profile');
  assert.match(m.text, /\d+% rule-based match/);
});

test('answers use honest source labels, never claim AI for Layer A, and never claim to have acted', async () => {
  assert.equal(AI_SERVER_URL, '');
  const a = await answerUserMessage('how do I spot a fake scholarship', { ctx: base });
  assert.equal(a.source, 'guides');
  const open = await answerUserMessage('open the Japan form', { ctx: base });
  assert.ok(open.actions.length === 1 && open.actions[0].href === '/forms/tpl_mext_japan');
  assert.ok(!/\bI (opened|have opened|went)\b/i.test(open.text));
  const apps = await answerUserMessage('summarize my applications', { ctx: { ...base, applications: [{ id: '1', title: 'A', status: 'Planning', deadline: '2026-12-10' }] } });
  assert.equal(apps.source, 'applications');
  assert.match(apps.text, /1 application/);
});

test('unknown questions say "not sure" and suggest topics; empty input is handled', async () => {
  const r = await answerUserMessage('asdkjh qwpoei zzz', { ctx: base });
  assert.match(r.text, /not sure/i);
  assert.ok(r.suggestions.length >= 3);
  assert.match((await answerUserMessage('   ', { ctx: base })).text, /Type a question/);
});

test('Layer B is silent when absent and falls back on failure', async () => {
  let called = 0;
  const r = await answerUserMessage('asdkjh qwpoei zzz', { ctx: base, fetchImpl: () => { called++; throw new Error('offline'); } });
  assert.equal(called, 0, 'no network call when AI_SERVER_URL is empty');
  assert.equal(r.source, 'none');
});

test('suggested chips change with the page', () => {
  assert.notDeepEqual(suggestedQuestions('/forms'), suggestedQuestions('/cv'));
  assert.ok(suggestedQuestions('/unknown').length >= 3);
});

test('Layer B: health is checked once, answers are labelled AI, failures fall back to Layer A', async () => {
  const { resetAIState } = await import('../js/modules/chatbot.js');
  resetAIState();
  const calls = [];
  const okFetch = async (url, init) => {
    calls.push(url);
    if (url.endsWith('/api/health')) return { ok: true, json: async () => ({ ok: true, aiConfigured: true }) };
    const body = JSON.parse(init.body);
    assert.ok(Array.isArray(body.messages));
    assert.ok(!/Amina|passport/i.test(body.context), 'no profile data without consent');
    return { ok: true, json: async () => ({ answer: 'Some AI answer' }) };
  };
  const r1 = await answerUserMessage('asdkjh qwpoei zzz', { ctx: base, fetchImpl: okFetch, aiUrl: 'http://ai.test' });
  assert.equal(r1.source, 'ai');
  await answerUserMessage('another zzzz qqqq', { ctx: base, fetchImpl: okFetch, aiUrl: 'http://ai.test' });
  assert.equal(calls.filter(u => u.endsWith('/api/health')).length, 1, 'health only once');
  const failing = async (url) => { if (url.endsWith('/api/health')) return { ok: true, json: async () => ({ ok: true, aiConfigured: true }) }; throw new Error('boom'); };
  resetAIState();
  const r2 = await answerUserMessage('asdkjh qwpoei zzz', { ctx: base, fetchImpl: failing, aiUrl: 'http://ai.test' });
  assert.equal(r2.source, 'none');
  resetAIState();
  const noKey = async () => ({ ok: true, json: async () => ({ ok: true, aiConfigured: false }) });
  const r3 = await answerUserMessage('asdkjh qwpoei zzz', { ctx: base, fetchImpl: noKey, aiUrl: 'http://ai.test' });
  assert.equal(r3.source, 'none');
  resetAIState();
});
