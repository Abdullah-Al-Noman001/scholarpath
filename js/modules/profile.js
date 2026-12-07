import { storage } from '../storage.js';
import { getCurrentUser, defaultDocuments } from '../auth.js';
import { escapeHTML, toast } from '../ui.js';

const STEPS = [
  { id:'personal', title:'Personal', unlock:'Used to pre-fill name and identity fields on university forms.' },
  { id:'contact', title:'Contact', unlock:'Needed for application contact details and email fields.' },
  { id:'passport', title:'Passport', unlock:'Needed for international applications and visa-related forms.' },
  { id:'family', title:'Family & Sponsor', unlock:'Used for family/sponsor sections some forms require.' },
  { id:'education', title:'Education', unlock:'Unlocks eligibility matching (CGPA, degree, field) and academic form sections.' },
  { id:'tests', title:'Test scores', unlock:'Improves match accuracy for language/standardized test requirements.' },
  { id:'experience', title:'Experience', unlock:'Strengthens CV and SOP drafts with real activities.' },
  { id:'referees', title:'Referees', unlock:'Needed for recommendation/reference sections.' },
  { id:'statements', title:'Goals', unlock:'Used to draft SOP and motivation letters in your own words.' },
  { id:'funding', title:'Funding & Preferences', unlock:'Improves match accuracy for budget, country, level, and field.' },
  { id:'documents', title:'Documents', unlock:'Shows what to prepare before deadlines.' }
];

export function getEmptyProfile(user){
  const name = (user?.name||'').trim();
  const parts = name.split(/\s+/).filter(Boolean);
  return {
    userId: user?.id,
    personal:{ givenName:parts[0]||'', familyName:parts.slice(1).join(' '), middleName:'', dob:'', gender:'', nationality:'', countryOfBirth:'', maritalStatus:'' },
    contact:{ email:user?.email||'', phone:'', address:'', city:'', state:'', postalCode:'', country:'' },
    passport:{ number:'', issueDate:'', expiryDate:'', issueCountry:'' },
    family:{ fatherName:'', motherName:'', guardianName:'', sponsorName:'', sponsorRelation:'', sponsorPhone:'' },
    education:[], tests:[], experience:[], referees:[],
    statements:{ about:'', goals:'', whyField:'' },
    funding:{ source:'', budget:'', needsScholarship:true, currency:'USD' },
    preferences:{ countries:[], levels:[], fields:[], interests:[] },
    documents: defaultDocuments()
  };
}

function deepMerge(base, over){
  if(Array.isArray(base)) return Array.isArray(over) ? over : base;
  if(base && typeof base==='object'){
    const out = {...base};
    for(const k of Object.keys(over||{})){
      const bv = base[k]; const ov = over[k];
      if(ov && typeof ov==='object' && !Array.isArray(ov) && bv && typeof bv==='object' && !Array.isArray(bv)) out[k]=deepMerge(bv, ov);
      else out[k]=ov;
    }
    return out;
  }
  return over ?? base;
}
function normalizeDocs(docs){
  const defs = defaultDocuments();
  const byId = new Map((Array.isArray(docs)?docs:[]).map(d=>[d.id,d]));
  return defs.map(d=>({ ...d, ...(byId.get(d.id)||{}) }));
}
function ensureProfile(){
  const user = getCurrentUser();
  if(!user) return null;
  const existing = storage.getProfileByUser(user.id);
  const merged = deepMerge(getEmptyProfile(user), existing || {});
  merged.userId = user.id;
  merged.contact.email = merged.contact.email || user.email;
  merged.documents = normalizeDocs(merged.documents);
  storage.saveProfile(merged);
  return merged;
}
function val(v){ return String(v ?? '').trim(); }
function has(v){ return val(v).length>0; }
function uid(prefix){ return prefix + '_' + Math.random().toString(36).slice(2,8); }

export function calcCompleteness(profile){
  const p = profile || {};
  const checks = [
    {id:'personal', label:'Personal', weight:12, done: ['givenName','familyName','dob','nationality','countryOfBirth'].every(k=>has(p.personal?.[k]))},
    {id:'contact', label:'Contact', weight:10, done: ['email','phone','country','city'].every(k=>has(p.contact?.[k]))},
    {id:'passport', label:'Passport', weight:8, done: has(p.passport?.number) && has(p.passport?.expiryDate)},
    {id:'family', label:'Family/Sponsor', weight:6, done: has(p.family?.fatherName) || has(p.family?.motherName) || has(p.family?.sponsorName)},
    {id:'education', label:'Education', weight:18, done: Array.isArray(p.education) && p.education.some(e=>has(e.institution)&&has(e.degree)&&has(e.major)&&has(e.grade))},
    {id:'tests', label:'Test scores', weight:10, done: Array.isArray(p.tests) && p.tests.some(t=>has(t.type)&&has(t.score))},
    {id:'experience', label:'Experience', weight:8, done: Array.isArray(p.experience) && p.experience.some(e=>has(e.title)&&has(e.organization))},
    {id:'referees', label:'Referees', weight:6, done: Array.isArray(p.referees) && p.referees.some(r=>has(r.name)&&has(r.email))},
    {id:'statements', label:'Goals', weight:8, done: has(p.statements?.about) && has(p.statements?.goals)},
    {id:'funding', label:'Funding/Preferences', weight:8, done: (Array.isArray(p.preferences?.countries)&&p.preferences.countries.length>0) || has(p.funding?.source)},
    {id:'documents', label:'Documents', weight:6, done: Array.isArray(p.documents) && p.documents.some(d=>d.status==='have' || d.status==='uploaded')}
  ];
  const total = checks.reduce((s,c)=>s+c.weight,0);
  const earned = checks.reduce((s,c)=>s+(c.done?c.weight:0),0);
  const percent = Math.round((earned/total)*100);
  const missing = checks.filter(c=>!c.done).map(c=>c.label);
  return { percent, checks, missing };
}

function profileStrengthTip(profile){
  const c = calcCompleteness(profile);
  if(c.percent >= 90) return 'Your profile is strong. Review missing documents and start applying.';
  if(!profile.education?.length) return 'Add your education history to unlock match accuracy and academic form sections.';
  if(!profile.tests?.length) return 'Add your IELTS/TOEFL/GRE score to improve match accuracy.';
  if(!profile.passport?.number) return 'Add your passport details to unlock international form sections.';
  return 'Next: complete ' + (c.missing[0] || 'the remaining sections') + ' to improve your matches.';
}

function saveProfile(profile){
  profile.updatedAt = new Date().toISOString();
  storage.saveProfile(profile);
  return profile;
}
function parseList(str){ return String(str||'').split(',').map(s=>s.trim()).filter(Boolean); }
function listValue(arr){ return Array.isArray(arr)?arr.join(', '):''; }

function inputField(id,label,value,opts={}){
  const type = opts.type||'text';
  const hint = opts.hint ? '<p class="field-hint">'+escapeHTML(opts.hint)+'</p>' : '';
  const ph = opts.placeholder ? ' placeholder="'+escapeHTML(opts.placeholder)+'"' : '';
  const req = opts.required ? ' required' : '';
  return '<div class="field '+(opts.className||'')+'">'
    + '<label for="'+id+'">'+escapeHTML(label)+(opts.required?'<span class="req"> *</span>':'')+'</label>'
    + '<input id="'+id+'" name="'+escapeHTML(opts.name||id)+'" type="'+type+'" value="'+escapeHTML(value??'')+'"'+ph+req+'>'
    + hint + '</div>';
}
function selectField(id,label,value,options,opts={}){
  const hint = opts.hint ? '<p class="field-hint">'+escapeHTML(opts.hint)+'</p>' : '';
  return '<div class="field '+(opts.className||'')+'">'
    + '<label for="'+id+'">'+escapeHTML(label)+'</label>'
    + '<select id="'+id+'" name="'+escapeHTML(opts.name||id)+'"><option value="">Select...</option>'
    + options.map(o=>'<option value="'+escapeHTML(o)+'" '+(String(value)===String(o)?'selected':'')+'>'+escapeHTML(o)+'</option>').join('')
    + '</select>' + hint + '</div>';
}
function textareaField(id,label,value,opts={}){
  const hint = opts.hint ? '<p class="field-hint">'+escapeHTML(opts.hint)+'</p>' : '';
  return '<div class="field '+(opts.className||'')+'">'
    + '<label for="'+id+'">'+escapeHTML(label)+'</label>'
    + '<textarea id="'+id+'" name="'+escapeHTML(opts.name||id)+'" rows="'+(opts.rows||4)+'" placeholder="'+escapeHTML(opts.placeholder||'')+'">'+escapeHTML(value??'')+'</textarea>'
    + hint + '</div>';
}

function getStepFromHash(){
  const hash = location.hash.slice(1);
  const q = hash.indexOf('?');
  if(q===-1) return 'personal';
  const p = new URLSearchParams(hash.slice(q+1));
  return p.get('step') || 'personal';
}

export function renderProfilePage(){
  const profile = ensureProfile();
  const stepId = getStepFromHash();
  const stepIndex = Math.max(0, STEPS.findIndex(s=>s.id===stepId));
  const step = STEPS[stepIndex] || STEPS[0];
  const comp = calcCompleteness(profile);
  const doneIds = new Set(comp.checks.filter(c=>c.done).map(c=>c.id));
  return `
  <section class="section">
    <div class="container">
      <div class="page-header">
        <div>
          <p class="eyebrow">Master profile</p>
          <h1>Build your profile once.</h1>
          <p class="muted">We use this to pre-fill forms, check matches, and draft documents. You can skip and come back.</p>
        </div>
        <div class="save-indicator" id="save-indicator" aria-live="polite">All changes saved</div>
      </div>

      <div class="profile-layout mt-5">
        <aside class="profile-side card">
          <div class="profile-progress">
            <div class="profile-progress-top">
              <strong>Profile completeness</strong>
              <span id="completeness-pct">${comp.percent}%</span>
            </div>
            <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${comp.percent}" aria-label="Profile completeness">
              <div class="progress-fill" id="completeness-bar" style="width:${comp.percent}%"></div>
            </div>
            <p class="muted small mt-3" id="completeness-tip">${escapeHTML(profileStrengthTip(profile))}</p>
          </div>
          <nav class="stepper" aria-label="Profile sections">
            ${STEPS.map((s,i)=>{
              const active = s.id===step.id ? 'active' : '';
              const done = doneIds.has(s.id) ? 'done' : '';
              return `<a class="stepper-item ${active} ${done}" href="#/profile?step=${s.id}">
                <span class="stepper-dot">${doneIds.has(s.id)?'✓':(i+1)}</span>
                <span class="stepper-label">${escapeHTML(s.title)}</span>
              </a>`;
            }).join('')}
          </nav>
        </aside>

        <div class="profile-main card">
          <div class="profile-step-head">
            <div>
              <p class="eyebrow">Step ${stepIndex+1} of ${STEPS.length}</p>
              <h2>${escapeHTML(step.title)}</h2>
              <p class="muted small">${escapeHTML(step.unlock)}</p>
            </div>
          </div>

          <form id="profile-form" class="profile-form" novalidate data-step="${step.id}">
            ${renderStep(step.id, profile)}
          </form>

          <div class="profile-actions">
            <div>
              ${stepIndex>0 ? `<a class="btn btn-secondary" href="#/profile?step=${STEPS[stepIndex-1].id}">Back</a>` : '<a class="btn btn-secondary" href="#/dashboard">Back to dashboard</a>'}
            </div>
            <div class="row gap-3 wrap">
              ${stepIndex < STEPS.length-1 ? `<a class="btn btn-ghost" id="btn-skip-step" href="#/profile?step=${STEPS[stepIndex+1].id}">Skip for now</a>` : ''}
              ${stepIndex < STEPS.length-1
                ? `<a class="btn btn-primary" id="btn-next-step" href="#/profile?step=${STEPS[stepIndex+1].id}">Save & continue</a>`
                : '<a class="btn btn-primary" href="#/dashboard" id="btn-finish-profile">Finish profile</a>'}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}

function renderStep(stepId, p){
  switch(stepId){
    case 'personal': return `
      <div class="form-grid">
        ${inputField('p_given', 'Given name (as in passport)', p.personal.givenName, {required:true, placeholder:'Amina'})}
        ${inputField('p_middle', 'Middle name (optional)', p.personal.middleName)}
        ${inputField('p_family', 'Family name / surname', p.personal.familyName, {required:true, placeholder:'Rahman'})}
        ${inputField('p_dob', 'Date of birth', p.personal.dob, {type:'date'})}
        ${selectField('p_gender', 'Gender', p.personal.gender, ['Female','Male','Non-binary','Prefer not to say'])}
        ${selectField('p_marital', 'Marital status', p.personal.maritalStatus, ['Single','Married','Other'])}
        ${inputField('p_nationality', 'Nationality', p.personal.nationality, {placeholder:'Bangladeshi'})}
        ${inputField('p_cob', 'Country of birth', p.personal.countryOfBirth, {placeholder:'Bangladesh'})}
      </div>`;
    case 'contact': return `
      <div class="form-grid">
        ${inputField('c_email', 'Email', p.contact.email, {type:'email', placeholder:'you@example.com'})}
        ${inputField('c_phone', 'Phone number', p.contact.phone, {placeholder:'+8801...'})}
        ${inputField('c_address', 'Address', p.contact.address, {className:'span-2', placeholder:'House, road, area'})}
        ${inputField('c_city', 'City', p.contact.city)}
        ${inputField('c_state', 'State / Division', p.contact.state)}
        ${inputField('c_postal', 'Postal code', p.contact.postalCode)}
        ${inputField('c_country', 'Country', p.contact.country, {placeholder:'Bangladesh'})}
      </div>`;
    case 'passport': return `
      <div class="form-grid">
        ${inputField('pp_number', 'Passport number', p.passport.number, {placeholder:'A12345678'})}
        ${inputField('pp_issue', 'Issue date', p.passport.issueDate, {type:'date'})}
        ${inputField('pp_expiry', 'Expiry date', p.passport.expiryDate, {type:'date'})}
        ${inputField('pp_country', 'Issuing country', p.passport.issueCountry, {placeholder:'Bangladesh'})}
      </div>
      <p class="muted small mt-3">Tip: If you don't have a passport yet, you can skip this now. Forms will mark it as missing.</p>
      <div class="notice mt-4"><strong>Privacy:</strong> Your details stay in this browser only. On a public or shared demo, use sample values and do not enter your real passport number.</div>`;
    case 'family': return `
      <div class="form-grid">
        ${inputField('f_father', "Father's name", p.family.fatherName)}
        ${inputField('f_mother', "Mother's name", p.family.motherName)}
        ${inputField('f_guardian', 'Guardian (optional)', p.family.guardianName)}
        ${inputField('f_sponsor', 'Sponsor name', p.family.sponsorName, {placeholder:'Who will fund your studies?'})}
        ${inputField('f_relation', 'Sponsor relationship', p.family.sponsorRelation, {placeholder:'Father / Self / Organization'})}
        ${inputField('f_sphone', 'Sponsor phone (optional)', p.family.sponsorPhone)}
      </div>`;
    case 'education': return `
      <div id="edu-list" class="repeat-list">
        ${p.education.map((e,i)=>educationItem(e,i)).join('') || emptyRepeat('No education entries yet. Add at least your highest degree.')}
      </div>
      <button type="button" class="btn btn-secondary mt-3" id="add-education">+ Add education</button>`;
    case 'tests': return `
      <div id="test-list" class="repeat-list">
        ${p.tests.map((t,i)=>testItem(t,i)).join('') || emptyRepeat('No test scores yet. Add IELTS/TOEFL/GRE if you have them.')}
      </div>
      <button type="button" class="btn btn-secondary mt-3" id="add-test">+ Add test score</button>`;
    case 'experience': return `
      <div id="exp-list" class="repeat-list">
        ${p.experience.map((e,i)=>expItem(e,i)).join('') || emptyRepeat('No experience yet. Add work, internships, research, volunteering, or awards.')}
      </div>
      <button type="button" class="btn btn-secondary mt-3" id="add-exp">+ Add experience</button>`;
    case 'referees': return `
      <div id="ref-list" class="repeat-list">
        ${p.referees.map((r,i)=>refItem(r,i)).join('') || emptyRepeat('No referees yet. Add a teacher or supervisor who can recommend you.')}
      </div>
      <button type="button" class="btn btn-secondary mt-3" id="add-ref">+ Add referee</button>`;
    case 'statements': return `
      ${textareaField('s_about', 'About me (short)', p.statements.about, {rows:4, placeholder:'A short summary of your background and interests.'})}
      ${textareaField('s_goals', 'Study goals', p.statements.goals, {rows:4, placeholder:'What do you want to study and why?'})}
      ${textareaField('s_why', 'Why this field? (optional)', p.statements.whyField, {rows:4, placeholder:'What motivates you about this field?'})}`;
    case 'funding': return `
      <div class="form-grid">
        ${selectField('fn_source', 'Main funding source', p.funding.source, ['Self/Family','Scholarship','Employer','Sponsor/Organization','Mixed'])}
        ${inputField('fn_budget', 'Approx yearly budget (USD)', p.funding.budget, {placeholder:'15000'})}
        ${selectField('fn_need', 'Need scholarship?', String(p.funding.needsScholarship), ['true','false'])}
        ${inputField('fn_currency', 'Budget currency', p.funding.currency || 'USD', {placeholder:'USD'})}
        ${inputField('pr_countries', 'Preferred countries (comma separated)', listValue(p.preferences.countries), {className:'span-2', placeholder:'Germany, Canada, UK'})}
        ${inputField('pr_levels', 'Preferred degree levels (comma separated)', listValue(p.preferences.levels), {placeholder:'Masters, PhD'})}
        ${inputField('pr_fields', 'Preferred fields (comma separated)', listValue(p.preferences.fields), {placeholder:'Computer Science, Data Science'})}
        ${inputField('pr_interests', 'Research interests / keywords (comma separated)', listValue(p.preferences.interests), {className:'span-2', placeholder:'machine learning, HCI, education technology'})}
      </div>`;
    case 'documents': return `
      <p class="muted small mb-4">Track what you have. This helps the form autofill and tracker show what's missing.</p>
      <div class="doc-checklist" id="doc-checklist">
        ${p.documents.map((d,i)=>docItem(d,i)).join('')}
      </div>`;
    default: return '<p>Unknown section.</p>';
  }
}

function emptyRepeat(msg){ return `<div class="empty-repeat">${escapeHTML(msg)}</div>`; }
function educationItem(e,i){
  return `<div class="repeat-item" data-index="${i}">
    <div class="repeat-item-head"><strong>Education ${i+1}</strong><button type="button" class="btn btn-ghost btn-sm" data-remove="education" data-index="${i}">Remove</button></div>
    <div class="form-grid">
      ${inputField('edu_'+i+'_inst','Institution',e.institution,{placeholder:'University of Dhaka'})}
      ${inputField('edu_'+i+'_degree','Degree',e.degree,{placeholder:'Bachelor of Science'})}
      ${inputField('edu_'+i+'_major','Major / Field',e.major,{placeholder:'Computer Science'})}
      ${selectField('edu_'+i+'_status','Status',e.status,['Completed','In progress','Withdrawn'])}
      ${inputField('edu_'+i+'_start','Start (YYYY-MM)',e.startDate,{placeholder:'2021-01'})}
      ${inputField('edu_'+i+'_end','End (YYYY-MM)',e.endDate,{placeholder:'2025-01'})}
      ${inputField('edu_'+i+'_grade','Grade / CGPA',e.grade,{placeholder:'3.65'})}
      ${inputField('edu_'+i+'_scale','Scale',e.scale,{placeholder:'4.00'})}
    </div></div>`;
}
function testItem(t,i){
  return `<div class="repeat-item" data-index="${i}">
    <div class="repeat-item-head"><strong>Test ${i+1}</strong><button type="button" class="btn btn-ghost btn-sm" data-remove="test" data-index="${i}">Remove</button></div>
    <div class="form-grid">
      ${selectField('test_'+i+'_type','Test type',t.type,['IELTS','TOEFL iBT','Duolingo','GRE','GMAT','SAT','PTE','Other'])}
      ${inputField('test_'+i+'_score','Overall score',t.score,{placeholder:'6.5'})}
      ${inputField('test_'+i+'_date','Test date',t.date,{type:'date'})}
      ${inputField('test_'+i+'_id','Test/report ID (optional)',t.idNumber)}
    </div></div>`;
}
function expItem(e,i){
  return `<div class="repeat-item" data-index="${i}">
    <div class="repeat-item-head"><strong>Experience ${i+1}</strong><button type="button" class="btn btn-ghost btn-sm" data-remove="exp" data-index="${i}">Remove</button></div>
    <div class="form-grid">
      ${selectField('exp_'+i+'_type','Type',e.type,['Work','Internship','Research','Volunteering','Award','Publication','Extracurricular','Other'])}
      ${inputField('exp_'+i+'_title','Title / Role',e.title)}
      ${inputField('exp_'+i+'_org','Organization',e.organization,{className:'span-2'})}
      ${inputField('exp_'+i+'_start','Start (YYYY-MM)',e.startDate,{placeholder:'2024-06'})}
      ${inputField('exp_'+i+'_end','End (YYYY-MM)',e.endDate,{placeholder:'2024-09'})}
      ${textareaField('exp_'+i+'_desc','Description',e.description,{className:'span-2', rows:3, placeholder:'What did you do? Use numbers if possible.'})}
    </div></div>`;
}
function refItem(r,i){
  return `<div class="repeat-item" data-index="${i}">
    <div class="repeat-item-head"><strong>Referee ${i+1}</strong><button type="button" class="btn btn-ghost btn-sm" data-remove="ref" data-index="${i}">Remove</button></div>
    <div class="form-grid">
      ${inputField('ref_'+i+'_name','Name',r.name)}
      ${inputField('ref_'+i+'_title','Title / Position',r.title)}
      ${inputField('ref_'+i+'_inst','Institution / Organization',r.institution,{className:'span-2'})}
      ${inputField('ref_'+i+'_email','Email',r.email,{type:'email'})}
      ${inputField('ref_'+i+'_rel','Relationship',r.relationship,{placeholder:'Professor / Supervisor'})}
    </div></div>`;
}
function docItem(d,i){
  const options = [['missing','Missing'],['in_progress','In progress'],['have','Have it'],['uploaded','Uploaded/ready'],['not_needed','Not needed']];
  return `<div class="doc-row">
    <div class="doc-row-main">
      <label class="doc-label" for="doc_${i}">${escapeHTML(d.label)}</label>
      <p class="muted small">${escapeHTML(docHint(d.id))}</p>
    </div>
    <select id="doc_${i}" data-doc-id="${escapeHTML(d.id)}" class="doc-select">
      ${options.map(([v,l])=>`<option value="${v}" ${d.status===v?'selected':''}>${l}</option>`).join('')}
    </select>
  </div>`;
}
function docHint(id){
  const map = {
    passport:'Required for most international applications.',
    transcript:'Official record of grades from your institution.',
    certificate:'Degree certificate or provisional certificate.',
    cv:'A clear academic/professional CV.',
    sop:'Statement of Purpose / motivation letter.',
    lor:'Usually 1-3 recommendation letters.',
    english:'IELTS/TOEFL/Duolingo score if required.',
    photo:'Recent passport-size photo.',
    portfolio:'Only for some programs (design, writing, research).',
    study_plan:'Some programs ask for a short study plan.',
    research_plan:'Needed for research-based programs (for example PhD).',
    health:'Some countries ask for a health certificate or medical report.'
  };
  return map[id] || 'Supporting document.';
}

export function attachProfileHandlers(container, onRerender){
  const form = container.querySelector('#profile-form');
  if(!form) return;
  const step = form.dataset.step;
  const indicator = container.querySelector('#save-indicator');
  let timer = null;
  const markSaving = ()=>{ if(indicator){ indicator.textContent='Saving...'; indicator.classList.add('saving'); } };
  const markSaved = ()=>{ if(indicator){ indicator.textContent='All changes saved'; indicator.classList.remove('saving'); } };
  const scheduleSave = ()=>{
    markSaving();
    clearTimeout(timer);
    timer = setTimeout(()=>{ saveCurrent(); markSaved(); updateCompletenessUI(container); }, 350);
  };
  form.addEventListener('input', scheduleSave);
  form.addEventListener('change', scheduleSave);

  form.addEventListener('click', (e)=>{
    const add = e.target.closest('#add-education, #add-test, #add-exp, #add-ref');
    if(add){
      saveCurrent();
      const p = ensureProfile();
      if(add.id==='add-education') p.education.push({id:uid('edu'), institution:'', degree:'', major:'', startDate:'', endDate:'', grade:'', scale:'', status:''});
      if(add.id==='add-test') p.tests.push({id:uid('tst'), type:'', score:'', date:'', idNumber:''});
      if(add.id==='add-exp') p.experience.push({id:uid('exp'), type:'', title:'', organization:'', startDate:'', endDate:'', description:''});
      if(add.id==='add-ref') p.referees.push({id:uid('ref'), name:'', title:'', institution:'', email:'', relationship:''});
      saveProfile(p);
      onRerender();
      return;
    }
    const rem = e.target.closest('[data-remove]');
    if(rem){
      saveCurrent();
      const p = ensureProfile();
      const idx = Number(rem.dataset.index);
      const kind = rem.dataset.remove;
      if(kind==='education') p.education.splice(idx,1);
      if(kind==='test') p.tests.splice(idx,1);
      if(kind==='exp') p.experience.splice(idx,1);
      if(kind==='ref') p.referees.splice(idx,1);
      saveProfile(p);
      onRerender();
    }
  });

  container.querySelectorAll('a[href^="#/profile"]').forEach(a=>{
    a.addEventListener('click', ()=>{ clearTimeout(timer); saveCurrent(); });
  });
  const finish = container.querySelector('#btn-finish-profile');
  if(finish) finish.addEventListener('click', ()=>{ clearTimeout(timer); saveCurrent(); toast('Profile saved. You can keep improving it anytime.','success'); });

  function readVal(id){ const el = form.querySelector('#'+CSS.escape(id)); return el ? el.value : ''; }
  function saveCurrent(){
    const p = ensureProfile();
    if(step==='personal'){
      p.personal.givenName = readVal('p_given'); p.personal.middleName = readVal('p_middle'); p.personal.familyName = readVal('p_family');
      p.personal.dob = readVal('p_dob'); p.personal.gender = readVal('p_gender'); p.personal.maritalStatus = readVal('p_marital');
      p.personal.nationality = readVal('p_nationality'); p.personal.countryOfBirth = readVal('p_cob');
    } else if(step==='contact'){
      p.contact.email = readVal('c_email'); p.contact.phone = readVal('c_phone'); p.contact.address = readVal('c_address');
      p.contact.city = readVal('c_city'); p.contact.state = readVal('c_state'); p.contact.postalCode = readVal('c_postal'); p.contact.country = readVal('c_country');
    } else if(step==='passport'){
      p.passport.number = readVal('pp_number'); p.passport.issueDate = readVal('pp_issue'); p.passport.expiryDate = readVal('pp_expiry'); p.passport.issueCountry = readVal('pp_country');
    } else if(step==='family'){
      p.family.fatherName = readVal('f_father'); p.family.motherName = readVal('f_mother'); p.family.guardianName = readVal('f_guardian');
      p.family.sponsorName = readVal('f_sponsor'); p.family.sponsorRelation = readVal('f_relation'); p.family.sponsorPhone = readVal('f_sphone');
    } else if(step==='education'){
      p.education = (p.education||[]).map((e,i)=>({
        ...e,
        institution: readVal('edu_'+i+'_inst'), degree: readVal('edu_'+i+'_degree'), major: readVal('edu_'+i+'_major'), status: readVal('edu_'+i+'_status'),
        startDate: readVal('edu_'+i+'_start'), endDate: readVal('edu_'+i+'_end'), grade: readVal('edu_'+i+'_grade'), scale: readVal('edu_'+i+'_scale')
      }));
    } else if(step==='tests'){
      p.tests = (p.tests||[]).map((t,i)=>({ ...t, type:readVal('test_'+i+'_type'), score:readVal('test_'+i+'_score'), date:readVal('test_'+i+'_date'), idNumber:readVal('test_'+i+'_id') }));
    } else if(step==='experience'){
      p.experience = (p.experience||[]).map((e,i)=>({ ...e, type:readVal('exp_'+i+'_type'), title:readVal('exp_'+i+'_title'), organization:readVal('exp_'+i+'_org'), startDate:readVal('exp_'+i+'_start'), endDate:readVal('exp_'+i+'_end'), description:readVal('exp_'+i+'_desc') }));
    } else if(step==='referees'){
      p.referees = (p.referees||[]).map((r,i)=>({ ...r, name:readVal('ref_'+i+'_name'), title:readVal('ref_'+i+'_title'), institution:readVal('ref_'+i+'_inst'), email:readVal('ref_'+i+'_email'), relationship:readVal('ref_'+i+'_rel') }));
    } else if(step==='statements'){
      p.statements.about = readVal('s_about'); p.statements.goals = readVal('s_goals'); p.statements.whyField = readVal('s_why');
    } else if(step==='funding'){
      p.funding.source = readVal('fn_source'); p.funding.budget = readVal('fn_budget'); p.funding.needsScholarship = readVal('fn_need') === 'true'; p.funding.currency = readVal('fn_currency') || 'USD';
      p.preferences.countries = parseList(readVal('pr_countries')); p.preferences.levels = parseList(readVal('pr_levels')); p.preferences.fields = parseList(readVal('pr_fields')); p.preferences.interests = parseList(readVal('pr_interests'));
    } else if(step==='documents'){
      p.documents = (p.documents||[]).map((d,i)=>{
        const sel = form.querySelector('#'+CSS.escape('doc_'+i));
        return { ...d, status: sel ? sel.value : d.status };
      });
    }
    saveProfile(p);
    return p;
  }

  function updateCompletenessUI(root){
    const p = ensureProfile();
    const comp = calcCompleteness(p);
    const pct = root.querySelector('#completeness-pct');
    const bar = root.querySelector('#completeness-bar');
    const tip = root.querySelector('#completeness-tip');
    if(pct) pct.textContent = comp.percent + '%';
    if(bar){ bar.style.width = comp.percent + '%'; bar.parentElement.setAttribute('aria-valuenow', String(comp.percent)); }
    if(tip) tip.textContent = profileStrengthTip(p);
  }
}

export { ensureProfile, STEPS, profileStrengthTip };
