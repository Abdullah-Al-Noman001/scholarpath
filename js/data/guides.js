export const GUIDES = [
  {
    id: 'how-to-read-forms',
    title: 'How to read any application form',
    summary: 'A glossary and checklist to decode common fields without stress.',
    tags: ['forms', 'glossary'],
    content: [
      { h: 'Start with the instructions', p: 'Read the top notes first. They tell you what format, documents, and deadlines matter.' },
      { h: 'Glossary (plain meaning)', list: [
        'Transcript: official record of your courses and grades from your school/university.',
        'Certified copy: an official copy stamped/signed by your institution (rules vary).',
        'Referee: a person who writes a recommendation letter for you.',
        'SOP (Statement of Purpose): essay about your goals and fit for the program.',
        'CGPA scale: the maximum GPA (e.g., 4.00). Always include the scale when asked.',
        'APS: academic evaluation sometimes required for Germany (program-specific).',
        'CAS: Confirmation of Acceptance for Studies (UK student visa document).',
        'I-20: US document issued by a school after you are admitted (for visa).'
      ]},
      { h: 'Do this every time', list: [
        'Keep a copy of your passport, transcript, and test scores in one folder.',
        'Write dates in the format the form asks (DD/MM/YYYY vs MM/DD/YYYY).',
        'If something is not applicable, write “Not applicable” unless the form says otherwise.'
      ]}
    ]
  },
  {
    id: 'scam',
    title: 'Spot a fake scholarship or agent',
    summary: 'Common red flags, what to check, and what to do if you are unsure.',
    tags: ['scam', 'safety'],
    content: [
      { h: 'Red flags', list: [
        'Guaranteed admission, visa or scholarship. Nobody outside the decision-maker can promise this.',
        'A request to pay into a personal bank account or mobile wallet.',
        'Pressure to act today, or a message saying you won something you never applied for.',
        'Only a free email address or a chat number as contact, and no official website you can check yourself.',
        'A promise that you need no documents or no English test.'
      ]},
      { h: 'How to check', list: [
        'Find the programme on the official university or funder website by searching for it yourself, not through a link in the message.',
        'Compare the email domain and contact details with the official site.',
        'Ask for written details and keep copies of every message.',
        'Pay fees only through the official portal named on the official website.',
        'Use the Trust Center checker on a pasted message. It is a rule-based helper, not proof.'
      ]},
      { h: 'If you already paid or shared documents', list: [
        'Stop further payments and keep receipts and chats.',
        'Contact your bank or wallet provider about the payment.',
        'Report it to the platform where you saw the offer and to your local authorities.',
        'Change passwords if you shared any, and be careful with calls asking for more documents.'
      ]}
    ]
  },
  {
    id: 'viva-interview',
    title: 'Viva and interview guideline',
    summary: 'Before, during, after: what to expect and how to practice.',
    tags: ['interview', 'viva'],
    content: [
      { h: 'Before', list: [
        'Know your application: why this program, why this country, your goals.',
        'Review your CV and SOP. Be ready to explain any part clearly.',
        'Prepare examples (projects, work, research) with numbers if possible.',
        'Test your internet, camera, and quiet space for online interviews.'
      ]},
      { h: 'During', list: [
        'Answer clearly and honestly. It is okay to say “I am not sure, but here is how I would think about it.”',
        'Use simple structure: point, example, result.',
        'Ask one thoughtful question at the end if given the chance.'
      ]},
      { h: 'After', list: [
        'Write notes of what was asked. Improve weak answers.',
        'Send a short thank-you email if appropriate.'
      ]},
      { h: 'Common questions', list: [
        'Why do you want this program/university?',
        'Why this country?',
        'Tell me about a challenge you faced and what you did.',
        'What are your career goals (2–5 years)?',
        'Do you have funding/scholarship plans?'
      ]}
    ]
  },
  {
    id: 'offer-letter',
    title: 'Conditional vs unconditional offer letters',
    summary: 'What each means, what to do next, and scam warnings.',
    tags: ['offers', 'visa'],
    content: [
      { h: 'Unconditional offer', p: 'Means you have met all conditions. You can usually proceed to accept and then apply for visa (steps vary by country).' },
      { h: 'Conditional offer', p: 'Means you must still meet conditions (e.g., final transcript, English test score, documents). Read the conditions carefully.' },
      { h: 'Checklist for conditions', list: [
        'List each condition in your own words.',
        'Note the deadline for each condition.',
        'Collect proof documents (official).',
        'Email the admissions office politely if anything is unclear.'
      ]},
      { h: 'How to ask to convert conditions', list: [
        'Write a short, polite email: your name, application ID, program.',
        'Attach evidence (test score report, final transcript).',
        'Ask clearly: “Could you please confirm if my documents satisfy the condition?”'
      ]},
      { h: 'Scam warnings', list: [
        'Real universities do not ask you to pay fees to personal bank accounts or mobile wallets.',
        'Be careful of “guaranteed visa” promises.',
        'Always verify the offer by contacting the university using official contact details from their website.'
      ]}
    ]
  },
  {
    id: 'why-scholarship',
    title: 'Why would they give me a scholarship?',
    summary: 'What committees often look for (in simple terms).',
    tags: ['scholarship'],
    content: [
      { h: 'Common signals', list: [
        'Clear goals and a realistic plan.',
        'Academic readiness (grades, relevant coursework).',
        'Impact: community work, leadership, projects, or research.',
        'Fit: why this program/country helps your goals.',
        'Need (for some scholarships): financial context explained honestly.'
      ]},
      { h: 'How to strengthen your application', list: [
        'Use specific examples (what you did, what changed).',
        'Ask referees early and share your CV/SOP draft.',
        'Proofread carefully. Simple and honest is better than complicated.'
      ]}
    ]
  },
  {
    id: 'approach-professor',
    title: 'Approach letter: how to email a professor',
    summary: 'A short, respectful email structure that gets read.',
    tags: ['professor', 'email'],
    content: [
      { h: 'Subject line', p: 'Example: “Prospective master’s student interested in [research area]”' },
      { h: 'Email structure', list: [
        'Greeting: Dear Prof. [Last name],',
        '1–2 sentences: who you are and what you are applying for.',
        '2–4 sentences: why their work interests you (mention a paper/topic).',
        '1–2 sentences: your relevant background (projects, skills).',
        'Closing: ask if they are taking students / if you can share your CV.',
        'Sign off with your full name and country.'
      ]},
      { h: 'Do not', list: [
        'Send generic mass emails with no reference to their work.',
        'Ask “Will you give me a scholarship?” as the first message.',
        'Write very long emails. Keep it short.'
      ]}
    ]
  }
];

export function getGuides() { return GUIDES; }
export function getGuideById(id) { return GUIDES.find(g => g.id === id) || null; }
