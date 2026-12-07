/**
 * writing.js - drafting helper (Layer A templates). No invented facts; use placeholders.
 */
import { getCurrentUser } from '../auth.js';
import { storage } from '../storage.js';

const TYPES = [
  { id: 'sop', label: 'Statement of Purpose' },
  { id: 'lor', label: 'Letter of Recommendation (recommender draft)' },
  { id: 'cover', label: 'Cover Letter' },
  { id: 'scholarship', label: 'Scholarship “Why me” letter' },
  { id: 'approach', label: 'Professor approach email' }
];

export function getWritingTypes() { return TYPES; }

function getProfile() {
  const user = getCurrentUser();
  if (!user) return null;
  return storage.getProfileByUser(user.id);
}

function nameFromProfile(p) {
  if (!p) return '[Your Name]';
  const n = [p.personal?.givenName, p.personal?.familyName].filter(Boolean).join(' ').trim();
  return n || '[Your Name]';
}

export function generateDraft(type, target, answers) {
  const p = getProfile();
  const name = nameFromProfile(p);
  const country = (p?.preferences?.countries || [])[0] || '[Target Country]';
  const field = (p?.preferences?.fields || [])[0] || (p?.education?.[0]?.major) || '[Your Field]';
  const goals = p?.statements?.goals || '[Your goals]';
  const about = p?.statements?.about || '[Short background]';
  const uni = target?.university || '[University Name]';
  const program = target?.program || '[Program Name]';
  const a = answers || {};

  let body = '';
  if (type === 'sop') {
    body = `Dear Admissions Committee,

My name is ${name}. I am applying for ${program} at ${uni} because it aligns with my academic interests in ${field} and my long-term goals.

${about || '[Add a short background: your degree, key skills, and one or two achievements.]'}

My motivation for this program is ${a.motivation || '[Explain what attracts you to this program/university/country.]'}. I am particularly interested in ${a.interests || field || '[specific areas/topics]'}. Through my studies and experiences, I have developed skills such as ${a.skills || '[list 2–4 skills with examples]'}. 

My goals are: ${goals}. After completing ${program}, I plan to ${a.after || '[career/academic plan in your country or globally, honestly stated].'}

I understand that admission is competitive and I am prepared to work hard. Thank you for considering my application.

Sincerely,
${name}`;
  } else if (type === 'lor') {
    body = `To whom it may concern,

I am writing to recommend ${a.studentName || name} for ${program || '[Program]'} at ${uni || '[University]'}. I have known ${a.studentName || name} in my capacity as ${a.recommenderTitle || '[your title]'} at ${a.recommenderOrg || '[organization]'} since ${a.knownSince || '[time period]'}.

During this time, ${a.studentName || name} demonstrated ${a.strengths || '[specific strengths with examples]'}. One example that stands out is ${a.example || '[a concrete project/task and outcome]'}.

In terms of academic/professional qualities, I would rate ${a.studentName || name} as ${a.rating || '[e.g., one of the top students/employees I have worked with]'} in ${a.context || '[context]'}. I believe they are well-prepared for ${program || '[Program]'} because ${a.reason || '[reason tied to program needs]'}.

Please feel free to contact me if you need further information.

Sincerely,
${a.recommenderName || '[Recommender Name]'}
${a.recommenderTitle || '[Title]'}, ${a.recommenderOrg || '[Organization]'}
${a.recommenderEmail || '[Email]'}`;
  } else if (type === 'cover') {
    body = `Dear ${a.recipient || 'Hiring/Admissions Committee'},

I am writing to express my interest in ${a.positionOrProgram || program || '[position/program]'}. With a background in ${field}, I am eager to contribute and grow in this opportunity.

${about || '[Brief background]'}. In my recent experience, I ${a.experience || '[describe a relevant experience and result]'}.

I am motivated by ${a.motivation || '[why this role/program]'}. I would welcome the chance to discuss how I can contribute.

Thank you for your time and consideration.

Sincerely,
${name}`;
  } else if (type === 'scholarship') {
    body = `Dear Scholarship Committee,

My name is ${name}, and I am applying for support to pursue ${program || '[Program]'} at ${uni || '[University]'}.

I need this scholarship because ${a.need || '[explain financial need honestly, without exaggeration]'}. My goals are ${goals}. This opportunity matters because ${a.impact || '[how it changes your education/career/family/community]'}. 

I have worked toward these goals by ${a.effort || '[studies, work, volunteering, projects]'}. If selected, I plan to ${a.commitment || '[what you will do during/after study, e.g., contribute to community or field]'}.

Thank you for considering my application.

Sincerely,
${name}`;
  } else if (type === 'approach') {
    body = `Subject: Prospective ${a.level || "master's"} student interested in ${a.topic || field}

Dear Prof. ${a.profName || '[Last Name]'},

My name is ${name}. I am planning to apply for ${program || '[Program]'} and I am very interested in your work on ${a.topic || '[specific topic from their research]'}. I read ${a.paper || '[paper/title or “your recent work”]'} and found ${a.why || '[one specific thing that interested you]'} especially interesting.

My background includes ${about || '[relevant coursework/projects/experience]'}. I have experience with ${a.skills || '[skills/tools]'}. 

Would you be open to sharing whether you are taking students for ${a.term || '[term/year]'}? I would be happy to send my CV and a short research statement if helpful.

Thank you for your time.

Sincerely,
${name}
${p?.contact?.email || '[your email]'}${p?.contact?.country ? ', ' + p.contact.country : ''}`;
  } else {
    body = '[Unknown draft type]';
  }

  return body.trim();
}

export function saveDraft({ id, type, target, answers, content }) {
  const user = getCurrentUser();
  if (!user) return null;
  const record = {
    id: id || storage.uid('drf'),
    userId: user.id,
    type,
    target: target || {},
    answers: answers || {},
    content: content || '',
    createdAt: id ? undefined : storage.nowISO(),
    updatedAt: storage.nowISO()
  };
  if (id) {
    const existing = storage.getById('drafts', id);
    if (existing) return storage.update('drafts', id, record);
  }
  return storage.insert('drafts', record);
}

export function getDrafts() {
  const user = getCurrentUser();
  if (!user) return [];
  return storage.getAll('drafts').filter(d => d.userId === user.id);
}

export function getDraftById(id) {
  const user = getCurrentUser();
  if (!user) return null;
  const d = storage.getById('drafts', id);
  return d && d.userId === user.id ? d : null;
}