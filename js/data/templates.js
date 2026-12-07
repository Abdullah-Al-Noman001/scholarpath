export const FORM_TEMPLATES = [
  {
    id: 'tpl_commonapp_usa',
    name: 'USA - Common App style (first-year)',
    country: 'USA',
    system: 'Common App (representative)',
    sourceUrl: 'https://www.commonapp.org/apply/first-year-students',
    sourceDate: '2026-12-06',
    note: 'Representative fields based on Common App first-year sections. Verify current fields on commonapp.org.',
    sections: [
      { id:'profile', title:'Profile', fields:[
        F('ca_first','First/given name','profile','text',true,'personal.givenName',null,'Your legal first name as on passport.','Universities use it to match your documents.','Copy from passport.','https://www.commonapp.org/'),
        F('ca_middle','Middle name','profile','text',false,'personal.middleName',null,'Middle name if you have one.','Helps match official records.','Copy from passport.','https://www.commonapp.org/'),
        F('ca_last','Last/family name','profile','text',true,'personal.familyName',null,'Your legal family name/surname.','Used on all official records.','Copy from passport.','https://www.commonapp.org/'),
        F('ca_dob','Date of birth','profile','date',true,'personal.dob','date_mdy','Your birth date.','Confirms identity and eligibility.','Use passport/birth certificate.','https://www.commonapp.org/'),
        F('ca_email','Email address','profile','email',true,'contact.email',null,'Email you check often.','Universities send decisions and updates here.','Use a professional email you control.','https://www.commonapp.org/'),
        F('ca_phone','Phone number','profile','tel',true,'contact.phone','phone_intl','Phone with country code.','For urgent contact.','Include country code, e.g. +8801...','https://www.commonapp.org/'),
        F('ca_address','Permanent address','profile','text',true,'contact.address',null,'Where you live permanently.','For official correspondence.','Use your current permanent address.','https://www.commonapp.org/'),
        F('ca_city','City','profile','text',true,'contact.city',null,'City/town of your address.','Part of official address.','Match your documents.','https://www.commonapp.org/'),
        F('ca_country','Country','profile','text',true,'contact.country','country_name','Country of residence/address.','Used for residency and mailing.','Use full country name.','https://www.commonapp.org/'),
      ]},
      { id:'academics', title:'Academics', fields:[
        F('ca_school','Current/most recent school','academics','text',true,'education.0.institution',null,'Name of your school/university.','Shows your academic background.','Use official institution name.','https://www.commonapp.org/'),
        F('ca_degree','Degree/diploma','academics','text',true,'education.0.degree',null,'Degree you received or are pursuing.','Confirms level of study.','Copy from certificate/transcript.','https://www.commonapp.org/'),
        F('ca_major','Major/field of study','academics','text',false,'education.0.major',null,'Your main subject.','Helps evaluate fit.','Use your official major name.','https://www.commonapp.org/'),
        F('ca_gpa','GPA / Grade','academics','text',true,'education.0.grade',null,'Your GPA or grade.','Key academic eligibility factor.','Copy from transcript; include scale if asked.','https://www.commonapp.org/'),
        F('ca_scale','GPA scale','academics','text',true,'education.0.scale',null,'Maximum GPA scale (e.g. 4.00).','Gives context to your GPA.','Check transcript/grading policy.','https://www.commonapp.org/'),
        F('ca_grad','Graduation date','academics','text',false,'education.0.endDate','month_year','When you graduated/will graduate.','Shows timeline.','Use month and year.','https://www.commonapp.org/'),
      ]},
      { id:'tests', title:'Testing', fields:[
        F('ca_ielts','IELTS / English test score','tests','text',false,'tests.0.score',null,'Your English proficiency score.','Shows you can study in English.','Upload official score report when available.','https://www.commonapp.org/'),
        F('ca_testdate','Test date','tests','date',false,'tests.0.date','date_mdy','When you took the test.','Scores expire after some years.','Use score report date.','https://www.commonapp.org/'),
      ]},
      { id:'documents', title:'Documents (no autofill)', fields:[
        D('ca_sop','Personal essay / SOP','documents',true,'personal_essay','Your main application essay.','Shows your story and motivation.','Draft in Writing Assistant, then paste into Common App.'),
        D('ca_lor','Counselor/teacher recommendations','documents',true,'lor','Letters from recommenders.','Supports your academic/personal qualities.','Ask referees early; share deadlines and resume.'),
        D('ca_transcript','Transcript','documents',true,'transcript','Official academic transcript.','Verifies your grades.','Request from your institution registrar.'),
      ]}
    ]
  },
  {
    id: 'tpl_ucas_uk',
    name: 'UK - UCAS Undergraduate (representative)',
    country: 'UK',
    system: 'UCAS',
    sourceUrl: 'https://www.ucas.com/undergraduate/applying-university/filling-your-ucas-undergraduate-application',
    sourceDate: '2026-12-06',
    note: 'Representative fields based on UCAS undergraduate application sections. Verify on ucas.com.',
    sections: [
      { id:'personal', title:'Personal details', fields:[
        F('uc_first','First name','personal','text',true,'personal.givenName',null,'Legal first name.','Identity matching.','From passport.','https://www.ucas.com/'),
        F('uc_last','Last name','personal','text',true,'personal.familyName',null,'Legal last name.','Identity matching.','From passport.','https://www.ucas.com/'),
        F('uc_dob','Date of birth','personal','date',true,'personal.dob','date_dmy','Birth date (DD/MM/YYYY).','Identity and eligibility.','From passport.','https://www.ucas.com/'),
        F('uc_nationality','Nationality','personal','text',true,'personal.nationality',null,'Your nationality.','Used for fee status/visa context.','From passport.','https://www.ucas.com/'),
        F('uc_email','Email','personal','email',true,'contact.email',null,'Contact email.','UCAS and universities contact you here.','Use an email you control.','https://www.ucas.com/'),
        F('uc_phone','Mobile number','personal','tel',false,'contact.phone','phone_intl','Phone number.','Contact if needed.','Include country code.','https://www.ucas.com/'),
        F('uc_passport','Passport number','personal','text',false,'passport.number',null,'Passport number (if available).','Identity/visa processing.','From passport.','https://www.ucas.com/'),
      ]},
      { id:'education', title:'Education', fields:[
        F('uc_inst','Institution name','education','text',true,'education.0.institution',null,'Where you studied.','Academic history.','Official institution name.','https://www.ucas.com/'),
        F('uc_qual','Qualification','education','text',true,'education.0.degree',null,'Qualification name.','Shows level achieved.','e.g. Bachelor of Science.','https://www.ucas.com/'),
        F('uc_subject','Subject','education','text',true,'education.0.major',null,'Main subject.','Academic fit.','Major/subject name.','https://www.ucas.com/'),
        F('uc_grade','Grade/result','education','text',true,'education.0.grade',null,'Your result.','Entry requirement check.','Transcript/certificate.','https://www.ucas.com/'),
        F('uc_end','End date','education','text',false,'education.0.endDate','month_year','Completion date.','Timeline.','Month/year.','https://www.ucas.com/'),
      ]},
      { id:'reference', title:'Reference & documents', fields:[
        F('uc_refname','Referee name','reference','text',false,'referees.0.name',null,'Your referee.','UCAS requires a reference.','Ask a teacher/adviser.','https://www.ucas.com/'),
        F('uc_refemail','Referee email','reference','email',false,'referees.0.email',null,'Referee contact email.','UCAS contacts referee.','Confirm correct email.','https://www.ucas.com/'),
        D('uc_ps','Personal statement','documents',true,'personal_statement','Your personal statement.','Core part of UCAS application.','Write in your own words; use Writing Assistant for a draft.'),
        D('uc_transcript','Transcript/certificates','documents',true,'transcript','Proof of qualifications.','Evidence for grades.','Get official copies.'),
      ]}
    ]
  },
  {
    id: 'tpl_uniassist_de',
    name: 'Germany - uni-assist / University application (representative)',
    country: 'Germany',
    system: 'uni-assist / direct',
    sourceUrl: 'https://www.uni-assist.de/en/how-to-apply/plan-your-application/',
    sourceDate: '2026-12-06',
    note: 'Representative fields for German university applications via uni-assist or direct portals. Requirements vary by program; verify on uni-assist.de and the university page.',
    sections: [
      { id:'personal', title:'Personal data', fields:[
        F('de_first','First name(s)','personal','text',true,'personal.givenName',null,'Given names as in passport.','Identity matching.','Passport.','https://www.uni-assist.de/'),
        F('de_last','Last name','personal','text',true,'personal.familyName',null,'Family name as in passport.','Identity matching.','Passport.','https://www.uni-assist.de/'),
        F('de_dob','Date of birth','personal','date',true,'personal.dob','date_dmy','Birth date (DD.MM.YYYY common in Germany).','Identity.','Passport/birth certificate.','https://www.uni-assist.de/'),
        F('de_pob','Place/country of birth','personal','text',true,'personal.countryOfBirth',null,'Country of birth.','Official records.','Passport.','https://www.uni-assist.de/'),
        F('de_nationality','Nationality','personal','text',true,'personal.nationality',null,'Nationality.','Visa/admission rules.','Passport.','https://www.uni-assist.de/'),
        F('de_email','Email','personal','email',true,'contact.email',null,'Email address.','Application communication.','Use reliable email.','https://www.uni-assist.de/'),
      ]},
      { id:'education', title:'Education', fields:[
        F('de_uni','University/Institution','education','text',true,'education.0.institution',null,'Previous institution.','Academic eligibility.','Official name.','https://www.uni-assist.de/'),
        F('de_degree','Degree','education','text',true,'education.0.degree',null,'Degree obtained/pursuing.','Program eligibility.','Certificate/transcript.','https://www.uni-assist.de/'),
        F('de_field','Field of study','education','text',true,'education.0.major',null,'Major/field.','Subject fit.','Transcript.','https://www.uni-assist.de/'),
        F('de_cgpa','CGPA/grade','education','text',true,'education.0.grade',null,'Your grade.','Admission requirement.','Transcript.','https://www.uni-assist.de/'),
        F('de_scale','Grading scale','education','text',true,'education.0.scale',null,'Max scale (e.g. 4.0).','Needed for grade conversion.','Transcript/grading policy.','https://www.uni-assist.de/'),
        F('de_german_grade','Estimated German grade (Bavarian formula)','education','text',false,'education.0.grade','gpa_german','Approx conversion; NOT official.','Some programs ask for German grade.','Use official conversion if university provides it.','https://www.uni-assist.de/'),
      ]},
      { id:'language', title:'Language & documents', fields:[
        F('de_english','English score (IELTS/TOEFL)','language','text',false,'tests.0.score',null,'Proof of English.','Program language requirement.','Official test report.','https://www.uni-assist.de/'),
        D('de_cv','CV (tabular)','documents',true,'cv','CV, often tabular for Germany.','Shows academic/professional path.','Use CV builder; export PDF.'),
        D('de_motivation','Letter of motivation','documents',true,'sop','Motivation/SOP.','Explains fit and goals.','Draft in Writing Assistant.'),
        D('de_transcript','Certified transcript & certificates','documents',true,'transcript','Certified copies may be required.','Verifies education.','Check uni-assist certification rules.'),
      ]}
    ]
  },
  {
    id: 'tpl_canada_uni',
    name: 'Canada - University application (representative)',
    country: 'Canada',
    system: 'University portal (representative)',
    sourceUrl: 'https://www.educanada.ca/start-commencez/apply-postuler.aspx?lang=eng',
    sourceDate: '2026-12-06',
    note: 'Representative Canadian university application fields. Each province/university portal differs; verify on the official university site.',
    sections: [
      { id:'personal', title:'Personal information', fields:[
        F('ca2_first','Given name','personal','text',true,'personal.givenName',null,'Legal given name.','Identity.','Passport.','https://www.educanada.ca/'),
        F('ca2_last','Family name','personal','text',true,'personal.familyName',null,'Legal family name.','Identity.','Passport.','https://www.educanada.ca/'),
        F('ca2_dob','Date of birth','personal','date',true,'personal.dob','date_ymd','Birth date.','Identity.','Passport.','https://www.educanada.ca/'),
        F('ca2_country','Country of citizenship','personal','text',true,'personal.nationality','country_name','Citizenship.','Admissions/permit context.','Passport.','https://www.educanada.ca/'),
        F('ca2_email','Email','personal','email',true,'contact.email',null,'Contact email.','Official communication.','Reliable email.','https://www.educanada.ca/'),
        F('ca2_phone','Phone','personal','tel',false,'contact.phone','phone_intl','Phone number.','Contact.','Include country code.','https://www.educanada.ca/'),
      ]},
      { id:'academics', title:'Academic history', fields:[
        F('ca2_inst','Institution','academics','text',true,'education.0.institution',null,'Previous institution.','Academic background.','Transcript.','https://www.educanada.ca/'),
        F('ca2_degree','Degree/diploma','academics','text',true,'education.0.degree',null,'Credential name.','Eligibility.','Certificate.','https://www.educanada.ca/'),
        F('ca2_gpa','GPA','academics','text',true,'education.0.grade',null,'Academic average.','Admission decision.','Transcript.','https://www.educanada.ca/'),
        F('ca2_lang','English test score','academics','text',false,'tests.0.score',null,'IELTS/TOEFL etc.','Language requirement.','Official score.','https://www.educanada.ca/'),
      ]},
      { id:'docs', title:'Supporting documents', fields:[
        D('ca2_sop','Statement of purpose','documents',true,'sop','Your study plan/goals.','Program fit.','Draft in Writing Assistant.'),
        D('ca2_lor','References','documents',true,'lor','Academic/professional references.','Supports application.','Contact referees early.'),
        D('ca2_transcript','Official transcripts','documents',true,'transcript','Official records.','Verifies grades.','Request from registrar.'),
      ]}
    ]
  },
  {
    id: 'tpl_australia_uni',
    name: 'Australia - University application (representative)',
    country: 'Australia',
    system: 'University portal (representative)',
    sourceUrl: 'https://www.studyaustralia.gov.au/en/how-to-apply',
    sourceDate: '2026-12-06',
    note: 'Representative Australian university application fields. Verify on the university/agent portal and studyinaustralia.gov.au.',
    sections: [
      { id:'personal', title:'Personal details', fields:[
        F('au_first','Given names','personal','text',true,'personal.givenName',null,'Given names.','Identity.','Passport.','https://www.studyaustralia.gov.au/'),
        F('au_last','Family name','personal','text',true,'personal.familyName',null,'Family name.','Identity.','Passport.','https://www.studyaustralia.gov.au/'),
        F('au_dob','Date of birth','personal','date',true,'personal.dob','date_dmy','Birth date.','Identity.','Passport.','https://www.studyaustralia.gov.au/'),
        F('au_nation','Citizenship','personal','text',true,'personal.nationality',null,'Citizenship.','Visa/admission.','Passport.','https://www.studyaustralia.gov.au/'),
        F('au_passport','Passport number','personal','text',false,'passport.number',null,'Passport number.','Identity/visa.','Passport.','https://www.studyaustralia.gov.au/'),
        F('au_email','Email','personal','email',true,'contact.email',null,'Email.','Communication.','Reliable email.','https://www.studyaustralia.gov.au/'),
      ]},
      { id:'academics', title:'Academic qualifications', fields:[
        F('au_inst','Institution','academics','text',true,'education.0.institution',null,'Institution name.','Academic history.','Transcript.','https://www.studyaustralia.gov.au/'),
        F('au_qual','Qualification','academics','text',true,'education.0.degree',null,'Degree/qualification.','Eligibility.','Certificate.','https://www.studyaustralia.gov.au/'),
        F('au_grade','Grade/GPA','academics','text',true,'education.0.grade',null,'Result.','Entry requirements.','Transcript.','https://www.studyaustralia.gov.au/'),
        F('au_english','English test','academics','text',false,'tests.0.score',null,'IELTS/PTE/TOEFL.','English requirement.','Official score.','https://www.studyaustralia.gov.au/'),
      ]},
      { id:'docs', title:'Documents', fields:[
        D('au_sop','Statement of purpose / GTE statement context','documents',false,'sop','Study intentions.','Some programs/visa steps need it.','Be honest and specific.'),
        D('au_transcript','Certified transcripts','documents',true,'transcript','Academic records.','Verification.','Certified copies.'),
        D('au_cv','CV','documents',false,'cv','Resume/CV.','Shows experience.','Use CV builder.'),
      ]}
    ]
  },
  {
    id: 'tpl_mext_japan',
    name: 'Japan - MEXT Scholarship application (representative)',
    country: 'Japan',
    system: 'MEXT',
    sourceUrl: 'https://www.studyinjapan.go.jp/en/planning/scholarship/application/',
    sourceDate: '2026-12-06',
    note: 'Representative MEXT application fields. Forms vary by embassy/university route and year; always use the official form from your embassy.',
    sections: [
      { id:'personal', title:'Personal information', fields:[
        F('mx_name','Name (as in passport)','personal','text',true,'personal.fullName','full_name','Full legal name.','Identity.','Passport.','https://www.studyinjapan.go.jp/'),
        F('mx_dob','Date of birth','personal','date',true,'personal.dob','date_ymd','Birth date.','Eligibility.','Passport.','https://www.studyinjapan.go.jp/'),
        F('mx_nationality','Nationality','personal','text',true,'personal.nationality',null,'Nationality.','MEXT eligibility.','Passport.','https://www.studyinjapan.go.jp/'),
        F('mx_address','Present address','personal','text',true,'contact.address',null,'Current address.','Contact.','Current residence.','https://www.studyinjapan.go.jp/'),
        F('mx_email','Email','personal','email',true,'contact.email',null,'Email.','Contact.','Reliable email.','https://www.studyinjapan.go.jp/'),
      ]},
      { id:'academics', title:'Academic record', fields:[
        F('mx_inst','University attended','academics','text',true,'education.0.institution',null,'Institution.','Academic eligibility.','Transcript.','https://www.studyinjapan.go.jp/'),
        F('mx_degree','Degree','academics','text',true,'education.0.degree',null,'Degree.','Eligibility.','Certificate.','https://www.studyinjapan.go.jp/'),
        F('mx_field','Major field','academics','text',true,'education.0.major',null,'Field of study.','Program fit.','Transcript.','https://www.studyinjapan.go.jp/'),
        F('mx_gpa','Grade/GPA','academics','text',true,'education.0.grade',null,'Academic grade.','Screening.','Transcript.','https://www.studyinjapan.go.jp/'),
      ]},
      { id:'docs', title:'Documents', fields:[
        D('mx_research','Field of study / research plan','documents',true,'research_plan','Your research/study plan.','Core MEXT document.','Write clearly; align with target lab/program.'),
        D('mx_lor','Recommendation letter','documents',true,'lor','Recommendation from employer/professor.','Required by MEXT.','Use official format when provided.'),
        D('mx_health','Health certificate','documents',true,'health','Medical form.','Required by MEXT.','Use official MEXT form.'),
      ]}
    ]
  },
  {
    id: 'tpl_csc_china',
    name: 'China - CSC Scholarship application (representative)',
    country: 'China',
    system: 'CSC / Campus China',
    sourceUrl: 'https://www.campuschina.org/',
    sourceDate: '2026-12-06',
    note: 'Representative CSC/Chinese university scholarship fields. Verify on campuschina.org and the university portal.',
    sections: [
      { id:'personal', title:'Personal info', fields:[
        F('csc_given','Given name','personal','text',true,'personal.givenName',null,'Given name.','Identity.','Passport.','https://www.campuschina.org/'),
        F('csc_family','Family name','personal','text',true,'personal.familyName',null,'Family name.','Identity.','Passport.','https://www.campuschina.org/'),
        F('csc_dob','Date of birth','personal','date',true,'personal.dob','date_ymd','Birth date.','Eligibility.','Passport.','https://www.campuschina.org/'),
        F('csc_nationality','Nationality','personal','text',true,'personal.nationality',null,'Nationality.','Eligibility.','Passport.','https://www.campuschina.org/'),
        F('csc_passport','Passport number','personal','text',true,'passport.number',null,'Passport number.','Identity.','Passport.','https://www.campuschina.org/'),
        F('csc_email','Email','personal','email',true,'contact.email',null,'Email.','Contact.','Reliable email.','https://www.campuschina.org/'),
      ]},
      { id:'academics', title:'Education & background', fields:[
        F('csc_inst','Highest education institution','academics','text',true,'education.0.institution',null,'Institution.','Eligibility.','Transcript.','https://www.campuschina.org/'),
        F('csc_degree','Highest degree','academics','text',true,'education.0.degree',null,'Degree.','Eligibility.','Certificate.','https://www.campuschina.org/'),
        F('csc_major','Major','academics','text',true,'education.0.major',null,'Major.','Program fit.','Transcript.','https://www.campuschina.org/'),
      ]},
      { id:'docs', title:'Documents', fields:[
        D('csc_plan','Study plan / research proposal','documents',true,'study_plan','Study/research plan.','Key selection document.','Be specific and realistic.'),
        D('csc_lor','Two recommendation letters','documents',true,'lor','Recommendation letters.','Academic support.','From professors/associate professors.'),
        D('csc_physical','Foreigner physical examination form','documents',true,'health','Medical exam form.','Required.','Use official form.'),
      ]}
    ]
  },
  {
    id: 'tpl_gks_korea',
    name: 'South Korea - GKS Scholarship application (representative)',
    country: 'South Korea',
    system: 'GKS (Global Korea Scholarship)',
    sourceUrl: 'https://www.studyinkorea.go.kr/',
    sourceDate: '2026-12-06',
    note: 'Representative GKS application fields. Use the official GKS application guidelines and forms for the current year.',
    sections: [
      { id:'personal', title:'Personal information', fields:[
        F('gk_name','Name','personal','text',true,'personal.fullName','full_name','Full name.','Identity.','Passport.','https://www.studyinkorea.go.kr/'),
        F('gk_dob','Date of birth','personal','date',true,'personal.dob','date_ymd','Birth date.','Eligibility.','Passport.','https://www.studyinkorea.go.kr/'),
        F('gk_nationality','Nationality','personal','text',true,'personal.nationality',null,'Nationality.','GKS eligibility.','Passport.','https://www.studyinkorea.go.kr/'),
        F('gk_email','Email','personal','email',true,'contact.email',null,'Email.','Contact.','Reliable email.','https://www.studyinkorea.go.kr/'),
        F('gk_phone','Phone','personal','tel',false,'contact.phone','phone_intl','Phone.','Contact.','Include country code.','https://www.studyinkorea.go.kr/'),
      ]},
      { id:'academics', title:'Academic background', fields:[
        F('gk_inst','Institution','academics','text',true,'education.0.institution',null,'Previous institution.','Eligibility.','Transcript.','https://www.studyinkorea.go.kr/'),
        F('gk_degree','Degree','academics','text',true,'education.0.degree',null,'Degree.','Eligibility.','Certificate.','https://www.studyinkorea.go.kr/'),
        F('gk_gpa','GPA/score','academics','text',true,'education.0.grade',null,'Grade.','Eligibility screening.','Transcript.','https://www.studyinkorea.go.kr/'),
        F('gk_english','English/Korean score','academics','text',false,'tests.0.score',null,'Language score.','Program requirement.','Official score.','https://www.studyinkorea.go.kr/'),
      ]},
      { id:'docs', title:'Documents', fields:[
        D('gk_plan','Study plan / personal statement','documents',true,'sop','Study plan and self-introduction.','Core selection item.','Follow official GKS format.'),
        D('gk_lor','Recommendation letter','documents',true,'lor','Recommender letter.','Support.','Use official recommender form.'),
        D('gk_medical','Medical assessment','documents',true,'health','Health form.','Required.','Official form.'),
      ]}
    ]
  },
  {
    id: 'tpl_studielink_nl',
    name: 'Netherlands - Studielink/University application (representative)',
    country: 'Netherlands',
    system: 'Studielink (representative)',
    sourceUrl: 'https://www.studielink.nl/',
    sourceDate: '2026-12-06',
    note: 'Representative Studielink/Dutch university application fields. Verify current steps on studielink.nl and the university.',
    sections: [
      { id:'personal', title:'Personal details', fields:[
        F('nl_given','Given names','personal','text',true,'personal.givenName',null,'Given names.','Identity.','Passport.','https://www.studielink.nl/'),
        F('nl_family','Family name','personal','text',true,'personal.familyName',null,'Family name.','Identity.','Passport.','https://www.studielink.nl/'),
        F('nl_dob','Date of birth','personal','date',true,'personal.dob','date_dmy','Birth date.','Identity.','Passport.','https://www.studielink.nl/'),
        F('nl_nationality','Nationality','personal','text',true,'personal.nationality',null,'Nationality.','Enrollment/visa.','Passport.','https://www.studielink.nl/'),
        F('nl_email','Email address','personal','email',true,'contact.email',null,'Email.','Studielink communication.','Reliable email.','https://www.studielink.nl/'),
      ]},
      { id:'education', title:'Previous education', fields:[
        F('nl_inst','Institution','education','text',true,'education.0.institution',null,'Previous institution.','Admission.','Transcript.','https://www.studielink.nl/'),
        F('nl_degree','Diploma/degree','education','text',true,'education.0.degree',null,'Diploma.','Eligibility.','Certificate.','https://www.studielink.nl/'),
        F('nl_gpa','Grade','education','text',true,'education.0.grade',null,'Grade/GPA.','Admission.','Transcript.','https://www.studielink.nl/'),
        F('nl_english','English proficiency','education','text',false,'tests.0.score',null,'IELTS/TOEFL.','Language requirement.','Official score.','https://www.studielink.nl/'),
      ]},
      { id:'docs', title:'Documents', fields:[
        D('nl_motivation','Motivation letter','documents',false,'sop','Motivation letter.','Program selection.','Tailor to program.'),
        D('nl_transcript','Transcript','documents',true,'transcript','Academic transcript.','Verification.','Official copy.'),
        D('nl_cv','CV','documents',false,'cv','CV.','Background.','Use CV builder.'),
      ]}
    ]
  },
  {
    id: 'tpl_malaysia_uni',
    name: 'Malaysia - University/EMGS application (representative)',
    country: 'Malaysia',
    system: 'University + EMGS (representative)',
    sourceUrl: 'https://educationmalaysia.gov.my/',
    sourceDate: '2026-12-06',
    note: 'Representative Malaysian international student application fields. Verify with the university and Education Malaysia/EMGS.',
    sections: [
      { id:'personal', title:'Personal details', fields:[
        F('my_given','Given name','personal','text',true,'personal.givenName',null,'Given name.','Identity.','Passport.','https://educationmalaysia.gov.my/'),
        F('my_family','Family name','personal','text',true,'personal.familyName',null,'Family name.','Identity.','Passport.','https://educationmalaysia.gov.my/'),
        F('my_dob','Date of birth','personal','date',true,'personal.dob','date_dmy','Birth date.','Identity.','Passport.','https://educationmalaysia.gov.my/'),
        F('my_nationality','Nationality','personal','text',true,'personal.nationality',null,'Nationality.','Visa.','Passport.','https://educationmalaysia.gov.my/'),
        F('my_passport','Passport number','personal','text',true,'passport.number',null,'Passport no.','Visa processing.','Passport.','https://educationmalaysia.gov.my/'),
        F('my_email','Email','personal','email',true,'contact.email',null,'Email.','Communication.','Reliable email.','https://educationmalaysia.gov.my/'),
      ]},
      { id:'academics', title:'Academic details', fields:[
        F('my_inst','Institution','academics','text',true,'education.0.institution',null,'Previous institution.','Admission.','Transcript.','https://educationmalaysia.gov.my/'),
        F('my_qual','Qualification','academics','text',true,'education.0.degree',null,'Qualification.','Eligibility.','Certificate.','https://educationmalaysia.gov.my/'),
        F('my_grade','CGPA/Grade','academics','text',true,'education.0.grade',null,'Grade.','Admission.','Transcript.','https://educationmalaysia.gov.my/'),
        F('my_english','English proficiency','academics','text',false,'tests.0.score',null,'IELTS/TOEFL etc.','Language requirement.','Official score.','https://educationmalaysia.gov.my/'),
      ]},
      { id:'docs', title:'Documents', fields:[
        D('my_transcript','Academic transcript & certificate','documents',true,'transcript','Academic records.','Verification.','Certified copies.'),
        D('my_photo','Passport-size photo','documents',true,'photo','Photo.','Application/visa.','Recent photo.'),
        D('my_health','Health declaration/medical','documents',false,'health','Medical info.','Visa/EMGS may require.','Follow official instructions.'),
      ]}
    ]
  }
];

function F(id,label,section,type,required,profileKey,transform,help,why,how,sourceUrl){
  return { id,label,section,type,required,profileKey,transform,help,why,how,sourceUrl, kind:'field' };
}
function D(id,label,section,required,docType,help,why,how){
  return { id,label,section,type:'document',required,profileKey:null,transform:null,help,why,how,docType, kind:'document' };
}
