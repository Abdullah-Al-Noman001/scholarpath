/** Test helper: an in-memory localStorage so storage-backed modules can run in Node. */
export function installLocalStorage({ failWrites = null } = {}) {
  const map = new Map();
  const ls = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      if (failWrites) { const e = new Error('full'); e.name = failWrites; throw e; }
      map.set(k, String(v));
    },
    removeItem: (k) => { map.delete(k); },
    clear: () => map.clear()
  };
  globalThis.localStorage = ls;
  return { ls, map };
}

/** A minimal complete profile with every section filled. */
export function fullProfile() {
  return {
    userId: 'u1',
    personal: { givenName: 'Amina', middleName: 'Binte', familyName: 'Rahman', dob: '2003-05-14', gender: 'Female', nationality: 'Bangladeshi', countryOfBirth: 'Bangladesh' },
    contact: { email: 'a@example.com', phone: '+8801712345678', address: 'House 1', city: 'Dhaka', country: 'Bangladesh' },
    passport: { number: 'A1234567', issueDate: '2020-01-01', expiryDate: '2030-01-01', issueCountry: 'Bangladesh' },
    family: { fatherName: 'F', motherName: 'M', sponsorName: 'F', sponsorRelation: 'Father' },
    education: [{ id: 'e1', institution: 'Uni', degree: 'BSc', major: 'CS', startDate: '2021-01', endDate: '2025-01', grade: '3.65', scale: '4.00', status: 'Completed' }],
    tests: [{ id: 't1', type: 'IELTS', score: '6.5', date: '2025-10-10' }],
    experience: [{ id: 'x1', type: 'Internship', title: 'Dev', organization: 'Org', startDate: '2024-06', endDate: '2024-09', description: 'Built things.' }],
    referees: [{ id: 'r1', name: 'Dr. R', email: 'r@example.com', title: 'Prof', institution: 'Uni', relationship: 'Supervisor' }],
    statements: { about: 'About me', goals: 'My goals' },
    funding: { source: 'Family', budget: '15000', needsScholarship: true },
    preferences: { countries: ['Germany'], levels: ['Masters'], fields: ['Computer Science'], interests: ['machine learning'] },
    documents: ['passport', 'transcript', 'certificate', 'cv', 'sop', 'lor', 'english', 'photo', 'portfolio', 'study_plan', 'research_plan', 'health'].map(id => ({ id, label: id, status: 'have' }))
  };
}
