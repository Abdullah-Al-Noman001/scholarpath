/**
 * knowledge.js - Layer A knowledge base + retrieval (no server, no API key).
 * General process knowledge only. Where rules vary (fees, scores, deadlines, visa rules)
 * the answer says so and points to the official source.
 */
const E = (id, topic, q, a, tags = []) => ({ id, topic, q, a, tags });

export const KNOWLEDGE = [
  /* --- Using ScholarPath --- */
  E('k1', 'app', 'What is ScholarPath?', 'ScholarPath helps you keep one master profile, preview university forms pre-filled from it, discover opportunities, track applications and check messages for scam signs. It prepares you to apply; it does not submit anything for you.', ['about', 'overview']),
  E('k2', 'app', 'Can ScholarPath submit forms for me?', 'No. ScholarPath shows a pre-filled preview and a checklist. You must submit on the official university or scholarship website yourself.', ['autofill', 'forms', 'submit']),
  E('k3', 'app', 'What is the master profile?', 'Your master profile is one place for personal, education, test, experience and document details. ScholarPath uses it to pre-fill form previews, suggest matches and draft letters, so you enter facts once.', ['profile', 'master']),
  E('k4', 'app', 'What does the match score mean?', 'The match score is rule-based. It compares your profile (level, field, grade, language test, budget, deadline) with a listing and shows what is met, missing or unknown. It is not a prediction of admission.', ['match', 'score']),
  E('k5', 'app', 'What do the form statuses Filled, Check, Missing and Document mean?', 'Filled means the value came straight from your profile. Check means ScholarPath converted it (for example a date format or grade scale) and you should review it. Missing means your profile has no value yet. Document means you need to prepare a file separately.', ['status', 'autofill', 'converted']),
  E('k6', 'app', 'What is Fix and save on a form row?', 'It lets you type the missing value on the form page and saves it to your master profile, so every other form can use it too.', ['fix', 'save', 'autofill']),
  E('k7', 'app', 'Where is my data stored?', 'In this browser only (localStorage). Nothing is sent to a ScholarPath server in the default mode. Clearing browser data removes it, so export a copy from the Privacy page if it matters.', ['privacy', 'data', 'storage']),
  E('k8', 'app', 'How do I export or delete my data?', 'Open the Privacy page while logged in. Export downloads a JSON file with your profile, applications, drafts, professors, settings and chat history. Delete removes your account and all of that data from this browser.', ['export', 'delete', 'privacy']),
  E('k9', 'app', 'Why does the app say sample data?', 'Listings marked Sample are illustrative examples for the demo, not real current offers. Always confirm requirements, fees and deadlines on the official website.', ['sample', 'demo', 'listings']),
  E('k10', 'app', 'What does the trust level on a listing mean?', 'Trust level shows how well a listing can be checked: whether it has an official source link and a recent verification date. Even High trust does not replace checking the official website.', ['trust', 'verified']),
  E('k11', 'app', 'How do I save a listing?', 'Use the star button on a listing card or on the listing page. You need to be logged in. Saved listings can also be used by the assistant when you ask for a match score.', ['save', 'bookmark', 'listing']),
  E('k12', 'app', 'How do I report a suspicious listing?', 'Open the Trust Center, scroll to Report a suspicious listing, choose the listing and reason, and add details. Reports go to the admin queue in this demo.', ['report', 'trust']),

  /* --- Profile --- */
  E('k13', 'profile', 'What should I put under education?', 'Add each degree or school with institution, degree, major, dates and your grade with its scale (for example 3.65 out of 4.00). Start with your highest or most recent one because forms often read the first entry.', ['education', 'cgpa', 'grade']),
  E('k14', 'profile', 'Why do forms ask for the grade scale?', 'A grade only makes sense with its maximum. 3.5 means different things on a 4.0 and a 5.0 scale. Copy the scale from your transcript or grading policy.', ['gpa', 'cgpa', 'scale']),
  E('k15', 'profile', 'What is a referee?', 'A referee is a person, usually a teacher or supervisor, who writes or confirms a recommendation for you. Forms ask for their name, position, institution and email.', ['referee', 'recommender']),
  E('k16', 'profile', 'Why do forms ask for passport details?', 'Passports are used for identity checks and later for visa steps. Enter details exactly as printed in your passport. If you do not have one yet, leave it empty and the forms will mark it as missing.', ['passport', 'identity']),
  E('k17', 'profile', 'How should I write my name on forms?', 'Use your name exactly as in your passport or official documents, including the order of given and family names. Mismatches can cause delays when documents are checked.', ['name', 'passport']),
  E('k18', 'profile', 'What is the completeness meter?', 'It shows how many profile sections have the key details filled in. It is a guide for what to add next, not a score for your chances.', ['completeness', 'profile']),
  E('k19', 'profile', 'What is an English test score used for?', 'Universities and scholarships often ask for proof of English. Common tests include IELTS, TOEFL and Duolingo, and the required level varies by programme. Check the official page for the accepted tests and scores.', ['ielts', 'toefl', 'duolingo', 'english']),
  E('k20', 'profile', 'Do English test scores expire?', 'Many institutions only accept results from the last couple of years, but the exact limit varies. Add the test date in your profile and check the programme page.', ['ielts', 'expire', 'validity']),
  E('k21', 'profile', 'What is a sponsor?', 'A sponsor is the person or organisation that pays for your studies and living costs. Some forms and financial checks ask for sponsor name and relationship.', ['sponsor', 'funding']),
  E('k22', 'profile', 'What is a transcript?', 'A transcript is the official record of your courses and grades issued by your institution. Request it from the registrar early because it can take time.', ['transcript', 'documents']),
  E('k23', 'profile', 'What is a certified copy?', 'A certified copy is a copy confirmed as genuine by an authorised person or institution. Who may certify and how varies, so check the instructions for your application.', ['certified', 'copy', 'documents']),
  E('k24', 'profile', 'What is APS?', 'APS usually refers to an academic evaluation certificate that some German application routes ask for from applicants from certain countries. Whether you need it depends on your programme and country, so confirm on the official university or DAAD page.', ['aps', 'germany', 'evaluation']),
  E('k25', 'profile', 'What is a blocked account?', 'A blocked account is a type of financial proof some countries ask for in student visa steps. Rules, amounts and providers change, so check the official embassy or university page.', ['blocked', 'finance', 'proof']),

  /* --- Writing --- */
  E('k26', 'writing', 'How do I write a good SOP (statement of purpose)?', 'Say why this programme, what you have done (with specific examples), what you want to do next and how this programme connects them. Use your own voice and facts. Never invent achievements.', ['sop', 'statement', 'purpose']),
  E('k27', 'writing', 'How long should my SOP be?', 'Follow the programme instructions. If no limit is stated, one to two pages is a common range. A clear, specific shorter text is better than a padded long one.', ['sop', 'length']),
  E('k28', 'writing', 'Can I copy a sample SOP?', 'No. Copying sample text is plagiarism and many universities check for it. Use samples to learn the structure, then write about your own experience.', ['sop', 'plagiarism', 'sample']),
  E('k29', 'writing', 'How do I ask for a recommendation letter?', 'Ask early, in person or by a polite email. Give your CV, your goals, the programmes and the deadlines, and remind them once. Allow them several weeks if you can.', ['lor', 'recommendation', 'letter']),
  E('k30', 'writing', 'What makes a strong recommendation letter?', 'Specific examples of your work, how long and in what role the writer knows you, and an honest comparison with others. The writer should write it; you only supply information.', ['lor', 'recommendation']),
  E('k31', 'writing', 'What is a cover letter for an application?', 'A short letter that introduces you, states what you are applying for and highlights two or three relevant strengths with evidence. Keep it to one page.', ['cover', 'letter']),
  E('k32', 'writing', 'How do I write a scholarship letter?', 'Explain your goals, your need or merit honestly, what you have already done toward your goals and what you will do with the opportunity. Avoid exaggeration; committees read many letters.', ['scholarship', 'letter', 'why me']),
  E('k33', 'writing', 'Can I use AI to write my application?', 'Use drafts only as a starting point. Admissions teams want your own voice and facts, some programmes have rules about AI help, and you are responsible for everything you submit. Check the programme rules.', ['ai', 'writing', 'plagiarism']),
  E('k34', 'writing', 'What is a motivation letter?', 'It is another name for a statement of purpose or personal statement in many European applications. Answer the questions the programme asks and keep it specific.', ['motivation', 'letter', 'sop']),
  E('k35', 'writing', 'What is a research proposal or research plan?', 'A short document describing the question you want to study, why it matters, how you would approach it and how it connects to the supervisor\'s work. Required mainly for research degrees.', ['research', 'proposal', 'plan']),
  E('k36', 'writing', 'What is a study plan?', 'Some programmes ask for a plan describing the courses or topics you want to focus on and how they support your goals. Keep it realistic and tied to the programme.', ['study', 'plan']),

  /* --- CV --- */
  E('k37', 'cv', 'Is the CV builder ATS-friendly?', 'The CV is real text with plain headings and lists, without layout tables, which is what automated screening reads best. Review and edit it, then use Print and choose Save as PDF.', ['cv', 'ats', 'resume']),
  E('k38', 'cv', 'How long should my CV be?', 'One page is common for early-career applicants and two pages for more experience. For academic applications, follow the programme guidance.', ['cv', 'length', 'resume']),
  E('k39', 'cv', 'What should I put first on my CV?', 'Put the section that proves fit first. For most study applications that is education, for job-style scholarships it may be experience. The CV builder lets you reorder sections.', ['cv', 'order', 'sections']),
  E('k40', 'cv', 'How do I describe experience on a CV?', 'Start with what you did, then add a result you can support, like what you built, improved or learned. Keep each point to one or two lines.', ['cv', 'experience']),

  /* --- Professors --- */
  E('k41', 'professors', 'How do I email a professor?', 'Keep it short: who you are, which programme you plan to apply for, one specific thing from their work that interests you, your relevant background and a clear question. Avoid mass emails.', ['professor', 'email', 'approach']),
  E('k42', 'professors', 'How do I find a professor to contact?', 'Search the department pages of universities you like and use Google Scholar to see recent papers. ScholarPath does not invent professors; it gives search links and a place to track the ones you find.', ['professor', 'find', 'supervisor']),
  E('k43', 'professors', 'Should I attach my CV when I email a professor?', 'Many professors appreciate a short CV, but send it only if it is relevant. Offer it in the email if you are unsure.', ['professor', 'cv', 'attachment']),
  E('k44', 'professors', 'What if a professor does not reply?', 'Professors receive many messages. Wait one to two weeks, send one polite follow-up and then move on to other options. Do not send repeated messages.', ['professor', 'followup', 'reply']),
  E('k45', 'professors', 'What does the keyword fit score mean?', 'It compares the words in your interests with the words you paste from a professor\'s research. It is a rough overlap check to help you decide who to read about, not a judgement of fit.', ['professor', 'fit', 'keyword']),

  /* --- Interview and viva --- */
  E('k46', 'interview', 'How should I prepare for an interview or viva?', 'Re-read your application, CV and statement. Practise common questions aloud, prepare two or three questions for them, test your technology for online calls and be honest.', ['interview', 'viva', 'prepare']),
  E('k47', 'interview', 'What questions are common in a study interview?', 'Why this programme and country, what you studied, a project you are proud of, your plans after the degree and how you will fund your studies. Prepare honest, specific answers.', ['interview', 'questions']),
  E('k48', 'interview', 'What if I do not know the answer in an interview?', 'It is fine to say you are not sure and explain how you would think about it. Honesty and clear reasoning are better than guessing confidently.', ['interview', 'viva', 'unsure']),
  E('k49', 'interview', 'What should I do after an interview?', 'Send a short thank-you message if appropriate, note anything they said about next steps and dates, and update your tracker.', ['interview', 'after', 'followup']),
  E('k50', 'interview', 'What is a visa interview?', 'Some countries interview student visa applicants. Rules and questions vary by country and embassy, so read the official embassy guidance and answer honestly with documents you can show.', ['visa', 'interview']),

  /* --- Offers --- */
  E('k51', 'offers', 'What is a conditional offer?', 'A conditional offer means you are accepted if you meet conditions, such as final results or a language score, by a stated date. Read the letter carefully and track each condition.', ['offer', 'conditional']),
  E('k52', 'offers', 'What is an unconditional offer?', 'An unconditional offer means you have met the academic conditions. There may still be other steps such as accepting, paying a deposit or arranging a visa. Read the letter.', ['offer', 'unconditional']),
  E('k53', 'offers', 'How do I track offer conditions?', 'Open the application in Applications and use the offer conditions list. Add each condition with its due date and tick it off when it is done.', ['offer', 'conditions', 'tracker']),
  E('k54', 'offers', 'How do I check an offer letter is real?', 'Check the sender domain, look up the university contact on its official website and confirm the offer through that contact. Be careful of offers you did not apply for and requests for payment to personal accounts.', ['offer', 'verify', 'fake']),
  E('k55', 'offers', 'What should I do before accepting an offer?', 'Check the deadline to accept, the conditions, the total cost including living costs, and any deposit rules. Keep a copy of everything in writing.', ['offer', 'accept']),
  E('k56', 'offers', 'Can I accept more than one offer?', 'Rules differ. Many programmes expect you to accept only one. Read the offer terms and ask the admissions office if you are unsure.', ['offer', 'multiple']),

  /* --- Scam safety --- */
  E('k57', 'safety', 'How do I spot a fake scholarship?', 'Red flags include guaranteed admission or visa, payment requests to personal accounts or mobile wallets, urgency, free email addresses and no official website you can check. Use the Trust Center checker and verify on official sites.', ['scam', 'fake', 'scholarship']),
  E('k58', 'safety', 'Should I pay fees to an agent?', 'Be careful. Official fees are normally explained on the university or funder website and paid through its official portal. Never pay into a personal account or mobile wallet, and get any agreement in writing.', ['scam', 'agent', 'fees', 'payment']),
  E('k59', 'safety', 'Does the scam checker prove something is a scam?', 'No. It is a rule-based check that looks for common warning signs. A clean result does not prove safety and a warning does not prove fraud. Verify on the official website.', ['scam', 'checker', 'trust']),
  E('k60', 'safety', 'Can anyone guarantee a visa?', 'No. Only the immigration authority decides visas. Anyone who guarantees a visa or admission is a warning sign.', ['visa', 'guarantee', 'scam']),
  E('k61', 'safety', 'What should I do if I think I was scammed?', 'Stop paying, keep receipts and messages, contact your bank or wallet provider, report to the platform and local authorities, and change passwords if you shared any.', ['scam', 'report', 'victim']),
  E('k62', 'safety', 'Is it safe to share my passport photo?', 'Only share it with the official university or authority through their official portal. Do not send it to unknown agents or in public chats, and cover details if a site does not need them.', ['passport', 'privacy', 'safety']),

  /* --- Deadlines and planning --- */
  E('k63', 'deadlines', 'What if a deadline passed?', 'Look for the next intake or similar programmes. Some have rolling admissions but many do not. The official website has the accurate dates.', ['deadline', 'passed', 'missed']),
  E('k64', 'deadlines', 'When should I start applying?', 'Start months before the deadline. Documents such as transcripts, recommendation letters and test results take time, so begin those first.', ['deadline', 'start', 'timeline']),
  E('k65', 'deadlines', 'How do the deadline reminders work?', 'Applications with a deadline are grouped as Overdue, This week and Later in the tracker. Applications without a deadline are listed separately and are never marked overdue.', ['deadline', 'reminder', 'tracker']),
  E('k66', 'deadlines', 'What are intakes?', 'An intake is a start period for a programme, such as autumn or spring. Deadlines usually relate to a particular intake, so check which one you are applying to.', ['intake', 'semester']),
  E('k67', 'deadlines', 'How do I track my applications?', 'Use Applications: add an application with a status and deadline, change status from its card, add offer conditions and link drafts or professors. The board view groups cards by status.', ['tracker', 'applications', 'status']),

  /* --- Money and funding --- */
  E('k68', 'funding', 'What is the difference between a scholarship and a grant or loan?', 'A scholarship or grant is money you do not repay, usually with conditions. A loan must be repaid, often with interest. Read the terms before you accept.', ['scholarship', 'loan', 'grant']),
  E('k69', 'funding', 'What costs should I plan for besides tuition?', 'Living costs, health insurance, travel, visa and document fees, and any deposit. The amounts vary a lot, so use the official university and government pages for current figures.', ['cost', 'budget', 'tuition']),
  E('k70', 'funding', 'What does fully funded mean?', 'It usually means the funder covers tuition and a living allowance, but what is covered differs by scheme. Read the official description to see exactly what is included.', ['fully', 'funded', 'scholarship'])
];

/* ------------------------------------------------------------------ */
/* Retrieval: tokenizer, light stemmer, synonyms, BM25-style scoring   */
/* ------------------------------------------------------------------ */
const STOP = new Set(('a an the and or but if then of to in on at for from by with about as is are was were be been am do does did i me my we you your it its this that these those what whats how why when where which who can could should would will shall may might please tell show give want need get have has had not no yes any some there their them they he she his her our us so up out into over under more most very just also than too ok').split(' '));

export function stem(w) {
  let s = String(w || '').toLowerCase();
  if (s.length > 4 && s.endsWith('ies')) return s.slice(0, -3) + 'y';
  if (s.length > 5 && s.endsWith('ing')) return s.slice(0, -3);
  if (s.length > 4 && s.endsWith('ed')) return s.slice(0, -2);
  if (s.length > 4 && s.endsWith('es')) return s.slice(0, -2);
  if (s.length > 3 && s.endsWith('s') && !s.endsWith('ss')) return s.slice(0, -1);
  if (s.length > 5 && s.endsWith('ly')) return s.slice(0, -2);
  return s;
}

export function tokenize(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)
    .filter(w => w && !STOP.has(w) && (w.length > 1)).map(stem);
}

/* Query-side synonym expansion (stems on both sides). */
const SYN = {
  fake: ['scam'], fraud: ['scam'], cheat: ['scam'], suspicious: ['scam'], legit: ['verify'], genuine: ['verify'], real: ['verify'],
  cost: ['fee', 'budget'], price: ['fee'], money: ['fee', 'fund'], fund: ['scholarship'], bursary: ['scholarship'],
  resume: ['cv'], curriculum: ['cv'], recommendation: ['lor', 'referee'], reference: ['referee', 'lor'], recommender: ['referee'],
  sop: ['statement', 'purpose'], essay: ['sop', 'statement'], motivation: ['sop'], personal: ['statement'],
  teacher: ['professor'], supervisor: ['professor'], lecturer: ['professor'], faculty: ['professor'],
  grades: ['gpa', 'cgpa'], marks: ['gpa'], result: ['grade'], cgpa: ['gpa', 'grade'],
  ielts: ['english'], toefl: ['english'], duolingo: ['english'], language: ['english'],
  delete: ['remove', 'erase'], erase: ['delete'], download: ['export'], backup: ['export'],
  deadline: ['due', 'date'], due: ['deadline'], late: ['passed'], missed: ['passed'],
  privacy: ['data', 'storage'], stored: ['storage'], secure: ['privacy'],
  visa: ['immigration'], embassy: ['visa'],
  accept: ['offer'], admit: ['offer'], acceptance: ['offer'],
  viva: ['interview'], talk: ['interview'],
  length: ['long'], long: ['length'], pages: ['length'], words: ['length']
};

const docCache = new Map();
function docTokens(entry) {
  if (docCache.has(entry.id)) return docCache.get(entry.id);
  // Question and tags are weighted more by repetition.
  const toks = [...tokenize(entry.q), ...tokenize(entry.q), ...(entry.tags || []).flatMap(t => tokenize(t)), ...(entry.tags || []).flatMap(t => tokenize(t)), ...tokenize(entry.a)];
  docCache.set(entry.id, toks);
  return toks;
}

function queryTokens(text) {
  const base = tokenize(text);
  const expanded = [];
  for (const t of base) { for (const s of (SYN[t] || [])) expanded.push(stem(s)); }
  return { base, expanded: [...new Set(expanded.filter(t => !base.includes(t)))] };
}

/** BM25-style ranking. Returns [{...entry, score}] above `minScore`, best first. */
export function searchKnowledge(query, limit = 4, opts = {}) {
  const minScore = opts.minScore ?? 2.2;
  const entries = opts.entries || KNOWLEDGE;
  const { base, expanded } = queryTokens(query);
  if (!base.length) return [];
  const docs = entries.map(e => ({ e, toks: docTokens(e) }));
  const N = docs.length;
  const avg = docs.reduce((s, d) => s + d.toks.length, 0) / N;
  const df = new Map();
  for (const d of docs) for (const t of new Set(d.toks)) df.set(t, (df.get(t) || 0) + 1);
  const k1 = 1.4, b = 0.7;
  const scored = docs.map(({ e, toks }) => {
    const tf = new Map();
    for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1);
    let score = 0; let matched = 0;
    const accumulate = (t, weight) => {
      const f = tf.get(t) || 0;
      if (!f) return;
      const n = df.get(t) || 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += weight * idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (toks.length / avg))));
      matched += weight === 1 ? 1 : 0;
    };
    for (const t of base) accumulate(t, 1);
    for (const t of expanded) accumulate(t, 0.5);
    return { ...e, score, matched };
  });
  // Require at least one direct (non-synonym) match, or a strong synonym match.
  return scored.filter(r => r.score >= minScore && (r.matched >= 1 || r.score >= minScore * 1.6))
    .sort((a, b2) => b2.score - a.score).slice(0, limit);
}

export function topicSuggestions() {
  return [
    'How do I spot a fake scholarship?',
    'What is the master profile?',
    'How do I write a good SOP?',
    'What is a conditional offer?',
    'How do I email a professor?',
    'How do I track my applications?'
  ];
}

/**
 * Field-help search across every form template: "what is APS", "what is a referee" ...
 * Returns the best matching field (label/help/why/how) or null.
 */
export function searchFieldHelp(query, templates) {
  const qt = tokenize(query).filter(t => !['field', 'form', 'mean', 'meaning', 'tell', 'explain', 'define', 'definition'].includes(t));
  if (!qt.length || !Array.isArray(templates)) return null;
  const seen = new Map();
  for (const t of templates) {
    for (const s of t.sections || []) {
      for (const f of s.fields || []) {
        const key = f.label.toLowerCase();
        if (!seen.has(key)) seen.set(key, { field: f, templates: new Set() });
        seen.get(key).templates.add(t.name);
      }
    }
  }
  let best = null;
  for (const { field, templates: tpls } of seen.values()) {
    const lt = tokenize(field.label);
    if (!lt.length) continue;
    const overlap = lt.filter(t => qt.includes(t)).length;
    if (!overlap) continue;
    const coverage = overlap / lt.length;        // how much of the label the question names
    const precision = overlap / qt.length;       // how much of the question is about this label
    const score = coverage * 0.6 + precision * 0.4;
    if (score >= 0.55 && (!best || score > best.score)) best = { score, field, templates: [...tpls] };
  }
  if (!best) return null;
  const f = best.field;
  return { label: f.label, help: f.help || '', why: f.why || '', how: f.how || '', templates: best.templates, score: best.score };
}
