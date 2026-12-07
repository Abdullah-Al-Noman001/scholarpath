/* Seed/demo data. Listings/templates marked sample unless sourceUrl+lastVerified present.
 * Sources noted per template in templates files. Listing requirements are representative samples.
 */
const DAY = 86400000;

function ymd(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Sample deadlines used to be fixed dates (and are now in the past). They are generated
 * relative to the current date instead, keeping the original ordering between listings.
 * `orig` is the original fixed date; `fixedDays` forces an exact offset.
 */
export function relativeSampleDeadline(orig, now = new Date(), fixedDays) {
  let offset = fixedDays;
  if (offset == null) {
    const o = new Date(orig + 'T00:00:00');
    const days = Math.round((o - new Date('2026-04-01T00:00:00')) / DAY);
    offset = 18 + Math.round(Math.max(days, 0) * 0.62);
  }
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  return ymd(base);
}

/** The demo application as shipped in schema v1 (used to detect an untouched record on migration). */
export const DEMO_APP_V1 = { id: 'app_demo1', userId: 'usr_demo', title: 'MSc Computer Science (Germany sample)', status: 'Preparing', deadline: '2026-07-15', notes: 'Need passport and SOP.' };

export function buildSeedData(nowDate = new Date()) {
  const now = nowDate.toISOString();
  const adminId = 'usr_admin';
  const demoId = 'usr_demo';
  // Password hashes will be injected by app on first run using auth helper; store placeholders.
  return {
    users: [
      { id: adminId, name: 'ScholarPath Admin', email: 'admin@scholarpath.local', role: 'admin', passHash: '__SEED__', salt: '__SEED__', createdAt: now },
      { id: demoId, name: 'Amina Rahman', email: 'demo@scholarpath.local', role: 'applicant', passHash: '__SEED__', salt: '__SEED__', createdAt: now }
    ],
    profiles: [
      {
        id: 'prf_demo', userId: demoId,
        personal: { givenName: 'Amina', familyName: 'Rahman', dob: '2003-05-14', gender: 'Female', nationality: 'Bangladeshi', countryOfBirth: 'Bangladesh' },
        contact: { email: 'demo@scholarpath.local', phone: '+8801712345678', address: 'House 12, Road 5, Dhanmondi', city: 'Dhaka', country: 'Bangladesh' },
        passport: { number: '', issueDate: '', expiryDate: '', issueCountry: 'Bangladesh' },
        family: { fatherName: 'Kamal Rahman', motherName: 'Nusrat Rahman', guardianName: '', sponsorName: 'Kamal Rahman', sponsorRelation: 'Father' },
        education: [
          { id: 'edu1', institution: 'University of Dhaka', degree: 'Bachelor of Science', major: 'Computer Science', startDate: '2021-01', endDate: '2025-01', grade: '3.65', scale: '4.00', status: 'Completed' }
        ],
        tests: [
          { id: 't1', type: 'IELTS', score: '6.5', date: '2025-10-10', idNumber: '' }
        ],
        experience: [
          { id: 'ex1', type: 'Internship', title: 'Web Development Intern', organization: 'Local Tech Studio', startDate: '2024-06', endDate: '2024-09', description: 'Built responsive pages and helped test forms.' }
        ],
        referees: [],
        statements: { about: 'Computer science graduate interested in human-centered software and education technology.', goals: 'I want to pursue a masters in computer science and work on accessible education tools.' },
        funding: { source: 'Family + scholarship', budget: '15000 USD/year', needsScholarship: true },
        preferences: { countries: ['Germany', 'Canada', 'UK'], levels: ['Masters'], fields: ['Computer Science', 'Data Science'], interests: ['human-computer interaction', 'education technology', 'machine learning'] },
        documents: [
          { id: 'passport', label: 'Passport', status: 'missing' },
          { id: 'transcript', label: 'Academic transcripts', status: 'have' },
          { id: 'certificate', label: 'Degree certificate / provisional', status: 'have' },
          { id: 'cv', label: 'CV / Resume', status: 'in_progress' },
          { id: 'sop', label: 'Statement of Purpose', status: 'missing' },
          { id: 'lor', label: 'Recommendation letters', status: 'missing' },
          { id: 'english', label: 'English test score (IELTS/TOEFL/Duolingo)', status: 'have' },
          { id: 'photo', label: 'Photo (passport size)', status: 'have' },
          { id: 'portfolio', label: 'Portfolio / writing sample (if required)', status: 'not_needed' }
        ]
      }
    ],
    listings: sampleListingsRaw().map(l => ({ ...l, deadline: relativeSampleDeadline(l.deadline, nowDate) })),
    templates: [],
    applications: [
      { id:'app_demo1', userId: demoId, listingId:'lst_germany_sample', templateId:'tpl_uniassist_de', title:'MSc Computer Science (Germany sample)', status:'Preparing', deadline: relativeSampleDeadline('2026-07-15', nowDate, 45), isSample: true, notes:'Need passport and SOP.', documents:[{name:'Transcript',status:'ready'},{name:'Passport',status:'missing'},{name:'SOP',status:'draft'}], conditions:[], linkedDraftIds:[], professorIds:[], createdAt: now, updatedAt: now }
    ],
    drafts: [],
    professors: [],
    reports: [],
    settings: [
      { userId: demoId, darkMode: 'system', lang: 'en', chatConsentProfile: false, onboardingDone: false, trackerView: 'list' }
    ],
    chatSessions: [],
    savedListings: [{ userId: demoId, listingIds: ['lst_germany_sample','lst_daAD_sample'] }]
  };
}

function sampleListingsRaw() {
  // All sample. Real sourceUrls point to official program homepages where possible; requirements are illustrative and must be verified.
  return [
    L('lst_usa_sample','university','Midwest State University (Sample) — MS Computer Science','USA','Masters','Computer Science','Partial funding','2027-01-15',{cgpa:3.0,level:'Masters',field:'Computer Science',language:'IELTS 6.5 or TOEFL 80',budget:25000}, 'Sample listing for demo. Check the official university website for exact requirements and deadlines.', 'Medium','https://www.usa.gov/study-in-us','',false,true,['STEM','GRE optional']),
    L('lst_uk_sample','university','Northbridge University (Sample) — MSc Data Science','UK','Masters','Data Science','Scholarship available','2027-03-01',{cgpa:3.2,level:'Masters',field:'Data Science',language:'IELTS 6.5',budget:22000}, 'Sample UK-style postgraduate listing. Verify via official UCAS/university pages.', 'Medium','https://www.ucas.com/postgraduate','',false,true,['UCAS','1 year']),
    L('lst_germany_sample','university','Rhine Technical University (Sample) — MSc CS','Germany','Masters','Computer Science','Low/No tuition','2026-07-15',{cgpa:2.7,level:'Masters',field:'Computer Science',language:'IELTS 6.5',budget:12000}, 'Sample German public-university style listing. Many programs have low/no tuition; verify semester fees and blocked account rules.', 'Medium','https://www.daad.de/en/','',false,true,['uni-assist','low tuition']),
    L('lst_canada_sample','university','Lakeview University (Sample) — MSc Computing','Canada','Masters','Computer Science','Funding possible','2027-02-01',{cgpa:3.0,level:'Masters',field:'Computer Science',language:'IELTS 6.5',budget:20000}, 'Sample Canadian listing. Confirm requirements on the official university site.', 'Medium','https://www.educanada.ca/','',false,true,['research']),
    L('lst_australia_sample','university','Southern Coast University (Sample) — Master of IT','Australia','Masters','Information Technology','Scholarship available','2026-10-15',{cgpa:2.8,level:'Masters',field:'IT',language:'IELTS 6.5',budget:24000}, 'Sample Australian listing. Verify on official university site.', 'Medium','https://www.studyaustralia.gov.au/','',false,true,['IT']),
    L('lst_nl_sample','university','Delta University (Sample) — MSc AI','Netherlands','Masters','Data Science','Scholarship available','2027-04-01',{cgpa:3.0,level:'Masters',field:'AI/Data Science',language:'IELTS 6.5',budget:18000}, 'Sample Netherlands listing. Verify on official university site.', 'Medium','https://www.studyinnl.org/','',false,true,['English-taught']),
    L('lst_japan_sample','university','Sakura University (Sample) — Engineering Masters','Japan','Masters','Engineering','MEXT eligible','2026-09-01',{cgpa:2.8,level:'Masters',field:'Engineering',language:'IELTS 6.0',budget:10000}, 'Sample Japan listing. For MEXT, verify embassy/university routes.', 'Medium','https://www.studyinjapan.go.jp/en/','',false,true,['MEXT']),
    L('lst_korea_sample','university','Han River University (Sample) — MS CS','South Korea','Masters','Computer Science','GKS eligible','2026-09-30',{cgpa:2.8,level:'Masters',field:'Computer Science',language:'IELTS 6.0',budget:10000}, 'Sample Korea listing. Verify GKS/university track on official sites.', 'Medium','https://www.studyinkorea.go.kr/','',false,true,['GKS']),
    L('lst_malaysia_sample','university','Putra Tech University (Sample) — MSc Software Eng','Malaysia','Masters','Software Engineering','Partial funding','2027-05-01',{cgpa:2.75,level:'Masters',field:'Software Engineering',language:'IELTS 6.0',budget:8000}, 'Sample Malaysia listing.', 'Low','https://educationmalaysia.gov.my/','',false,true,['affordable']),
    L('lst_bd_sample','university','North South University (Sample) — MS CSE','Bangladesh','Masters','Computer Science','Merit-based waiver','2026-12-01',{cgpa:2.75,level:'Masters',field:'Computer Science',language:'English proficiency',budget:5000}, 'Sample local listing. Verify on official NSU website.', 'Low','http://www.northsouth.edu/','',false,true,['local']),

    L('lst_daAD_sample','scholarship','DAAD Scholarship (Sample listing)','Germany','Masters','Any','Fully funded','2026-10-31',{cgpa:3.0,level:'Masters',field:'Any',language:'IELTS 6.5',budget:0}, 'Sample representation. DAAD has many programs with different rules; ALWAYS check the official DAAD database.', 'High','https://www.daad.de/en/studying-in-germany/scholarships/','',false,true,['fully funded','Germany']),
    L('lst_chevening_sample','scholarship','Chevening Scholarship (Sample listing)','UK','Masters','Any','Fully funded','2026-11-05',{cgpa:2.8,level:'Masters',field:'Any',language:'IELTS 6.5',budget:0}, 'Sample representation. Check official Chevening site for country-specific eligibility and deadlines.', 'High','https://www.chevening.org/','',false,true,['fully funded','leadership']),
    L('lst_commonwealth_sample','scholarship','Commonwealth Scholarship (Sample listing)','UK','Masters','Any','Fully funded','2026-12-15',{cgpa:3.0,level:'Masters',field:'Any',language:'IELTS 6.5',budget:0}, 'Sample. Verify on official Commonwealth Scholarship Commission site.', 'High','https://cscuk.fcdo.gov.uk/','',false,true,['fully funded']),
    L('lst_mext_sample','scholarship','MEXT Scholarship (Sample listing)','Japan','Masters','Any','Fully funded','2026-05-20',{cgpa:2.8,level:'Masters',field:'Any',language:'English/Japanese',budget:0}, 'Sample. Routes and deadlines vary by embassy/university. Verify official embassy page.', 'High','https://www.studyinjapan.go.jp/en/planning/scholarship/','',false,true,['fully funded','embassy']),
    L('lst_gks_sample','scholarship','Global Korea Scholarship GKS (Sample listing)','South Korea','Masters','Any','Fully funded','2026-09-30',{cgpa:2.8,level:'Masters',field:'Any',language:'IELTS 6.0',budget:0}, 'Sample. Verify on official Study in Korea site.', 'High','https://www.studyinkorea.go.kr/','',false,true,['fully funded']),
    L('lst_fulbright_sample','scholarship','Fulbright Foreign Student Program (Sample)','USA','Masters','Any','Fully funded','2026-05-15',{cgpa:3.0,level:'Masters',field:'Any',language:'TOEFL/IELTS',budget:0}, 'Sample. Country-specific; verify with your local Fulbright commission.', 'High','https://foreign.fulbrightonline.org/','',false,true,['fully funded']),
    L('lst_erasmus_sample','scholarship','Erasmus Mundus Joint Masters (Sample)','Europe','Masters','Any','Fully funded','2027-01-15',{cgpa:3.0,level:'Masters',field:'Any',language:'IELTS 6.5',budget:0}, 'Sample. Each EMJM has its own deadline. Verify on official Erasmus+ catalogue.', 'High','https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en','',false,true,['EU','mobility']),
    L('lst_manaaki_sample','scholarship','Manaaki New Zealand Scholarship (Sample)','New Zealand','Masters','Any','Fully funded','2027-02-28',{cgpa:3.0,level:'Masters',field:'Any',language:'IELTS 6.5',budget:0}, 'Sample. Verify on official MFAT site.', 'High','https://www.nzscholarships.govt.nz/','',false,true,['fully funded']),
    L('lst_australia_award_sample','scholarship','Australia Awards (Sample listing)','Australia','Masters','Any','Fully funded','2026-04-30',{cgpa:2.8,level:'Masters',field:'Any',language:'IELTS 6.5',budget:0}, 'Sample. Check participating country eligibility on official site.', 'High','https://www.dfat.gov.au/people-to-people/australia-awards','',false,true,['fully funded']),
    L('lst_sweden_sample','scholarship','Swedish Institute Scholarships (Sample)','Sweden','Masters','Any','Fully funded','2027-02-20',{cgpa:3.0,level:'Masters',field:'Any',language:'IELTS 6.5',budget:0}, 'Sample. Verify on official SI site.', 'High','https://si.se/en/apply/scholarships/','',false,true,['fully funded']),

    L('lst_canada_uni_fund','scholarship','Lakeview Graduate Entrance Award (Sample)','Canada','Masters','Computer Science','Partial funding','2027-02-01',{cgpa:3.3,level:'Masters',field:'Computer Science',language:'IELTS 6.5',budget:15000}, 'Sample university-funded award.', 'Medium','https://www.educanada.ca/','',false,true,['entrance award']),
    L('lst_nl_holland','scholarship','Holland Scholarship (Sample listing)','Netherlands','Bachelors','Any','Partial funding','2027-05-01',{cgpa:3.0,level:'Bachelors',field:'Any',language:'IELTS 6.0',budget:10000}, 'Sample. Verify on official Study in NL / institution pages.', 'Medium','https://www.studyinnl.org/finances/holland-scholarship','',false,true,['partial']),
    L('lst_turkiye_sample','scholarship','Türkiye Burslari (Sample listing)','Turkey','Masters','Any','Fully funded','2027-02-20',{cgpa:2.8,level:'Masters',field:'Any',language:'English/Turkish',budget:0}, 'Sample. Verify on official Türkiye Scholarships site.', 'High','https://www.turkiyeburslari.gov.tr/','',false,true,['fully funded']),
    L('lst_china_csc','scholarship','Chinese Government Scholarship CSC (Sample)','China','Masters','Any','Fully funded','2027-03-01',{cgpa:2.8,level:'Masters',field:'Any',language:'English/Chinese',budget:0}, 'Sample. Verify on official CSC/embassy pages.', 'High','https://www.campuschina.org/','',false,true,['fully funded']),
    L('lst_malaysia_mis','scholarship','Malaysia International Scholarship MIS (Sample)','Malaysia','Masters','Any','Fully funded','2027-06-30',{cgpa:3.0,level:'Masters',field:'Any',language:'IELTS 6.0',budget:0}, 'Sample. Verify on official MOHE page.', 'Medium','https://educationmalaysia.gov.my/','',false,true,['fully funded']),
    L('lst_romania_sample','scholarship','Romania Government Scholarship (Sample)','Romania','Bachelors','Any','Fully funded','2027-03-15',{cgpa:2.5,level:'Bachelors',field:'Any',language:'English/Romanian',budget:0}, 'Sample. Verify on official MFA site.', 'Medium','https://scholarships.studyinromania.gov.ro/','',false,true,['fully funded']),
    L('lst_brac_sample','scholarship','BRAC University Merit Scholarship (Sample)','Bangladesh','Bachelors','Any','Partial funding','2026-12-10',{cgpa:3.5,level:'Bachelors',field:'Any',language:'English proficiency',budget:2000}, 'Sample local scholarship listing. Verify on official BRACU site.', 'Low','https://www.bracu.ac.bd/','',false,true,['local']),
    L('lst_phd_germany','scholarship','DAAD Research Grants (Sample)','Germany','PhD','Any','Fully funded','2026-11-15',{cgpa:3.2,level:'PhD',field:'Any',language:'IELTS 6.5',budget:0}, 'Sample. Verify on official DAAD site.', 'High','https://www.daad.de/en/','',false,true,['PhD','research']),
    L('lst_uk_great','scholarship','GREAT Scholarships (Sample listing)','UK','Masters','Any','Partial funding','2027-04-15',{cgpa:3.0,level:'Masters',field:'Any',language:'IELTS 6.5',budget:12000}, 'Sample. Verify on official Study UK site.', 'High','https://study-uk.britishcouncil.org/scholarships-funding/great-scholarships','',false,true,['partial']),
    L('lst_usa_need','university','Lakeside College (Sample) — BS Computer Science','USA','Bachelors','Computer Science','Need-based aid','2027-01-10',{cgpa:3.0,level:'Bachelors',field:'Computer Science',language:'IELTS 6.0/TOEFL 70',budget:30000}, 'Sample undergrad listing.', 'Medium','https://educationusa.state.gov/','',false,true,['undergrad']),
    L('lst_canada_college','university','Maple College (Sample) — Diploma/Pathway','Canada','Diploma','Business','Self-funded','2027-06-01',{cgpa:2.5,level:'Diploma',field:'Business',language:'IELTS 6.0',budget:15000}, 'Sample pathway listing.', 'Low','https://www.educanada.ca/','',false,true,['pathway']),
    L('lst_scam_example','scholarship','"Guaranteed Full Scholarship + Visa" (SCAM EXAMPLE)','Unknown','Masters','Any','Fully funded','2026-12-31',{cgpa:0,level:'Masters',field:'Any',language:'None',budget:0}, 'DEMO ONLY: example of a suspicious listing used to teach scam detection. Do not trust.', 'Low','', '',true,true,['demo-scam'])
  ];
}

function L(id,type,title,country,level,field,fundingType,deadline,requirements,description,trustLevel,sourceUrl,lastVerified,asksForFees,isSample,tags){
  return {id,type,title,country,level,field,fundingType,deadline,requirements,description,trustLevel,sourceUrl,lastVerified,asksForFees,isSample,tags};
}

/** Original (schema v1) fixed deadlines per sample listing id. Used by the v2 migration. */
export const SAMPLE_V1_DEADLINES = Object.fromEntries(sampleListingsRaw().map(l => [l.id, l.deadline]));
