/**
 * match.js - rule-based, explainable matching (no fake scores).
 */
import { getCurrentUser } from '../auth.js';
import { storage } from '../storage.js';

export const MATCH_WEIGHTS = {
  level: 20,
  field: 25,
  cgpa: 20,
  language: 15,
  budget: 10,
  deadline: 10
};

function num(x) {
  const n = parseFloat(String(x ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

function hasText(v) { return String(v ?? '').trim().length > 0; }

function normalize(s) { return String(s ?? '').trim().toLowerCase(); }

export function scoreListing(listing, profile) {
  const reasons = { met: [], missing: [], unknown: [], tips: [] };
  let earned = 0;
  let total = 0;

  const req = listing.requirements || {};
  const pref = profile?.preferences || {};
  const edu0 = Array.isArray(profile?.education) && profile.education.length ? profile.education[0] : null;
  const tests = Array.isArray(profile?.tests) ? profile.tests : [];
  const funding = profile?.funding || {};

  // Level
  total += MATCH_WEIGHTS.level;
  const wantedLevels = Array.isArray(pref.levels) ? pref.levels.map(normalize) : [];
  if (req.level && hasText(req.level)) {
    const rl = normalize(req.level);
    if (wantedLevels.length) {
      if (wantedLevels.some(l => rl.includes(l) || l.includes(rl))) { earned += MATCH_WEIGHTS.level; reasons.met.push(`Degree level matches your preference (${listing.level}).`); }
      else { reasons.missing.push(`Degree level is ${listing.level}; your preferences include ${pref.levels.join(', ')}.`); reasons.tips.push('Update your preferred degree levels in Profile if this level is right for you.'); }
    } else {
      reasons.unknown.push('You have no preferred degree levels set in Profile.');
      reasons.tips.push('Set your preferred degree levels in Profile to improve match accuracy.');
    }
  } else {
    reasons.unknown.push('Listing does not specify a degree level requirement.');
  }

  // Field
  total += MATCH_WEIGHTS.field;
  const wantedFields = Array.isArray(pref.fields) ? pref.fields.map(normalize) : [];
  const wantedInterests = Array.isArray(pref.interests) ? pref.interests.map(normalize) : [];
  if (req.field && hasText(req.field) && normalize(req.field) !== 'any') {
    const rf = normalize(req.field);
    const pool = [...wantedFields, ...wantedInterests];
    if (pool.length) {
      const ok = pool.some(f => rf.includes(f) || f.includes(rf));
      if (ok) { earned += MATCH_WEIGHTS.field; reasons.met.push(`Field relates to your profile/interests (${req.field}).`); }
      else { reasons.missing.push(`Field is ${req.field}; your listed fields/interests do not clearly match.`); reasons.tips.push('Add related fields/interests to your Profile, or look for programs that fit your background.'); }
    } else {
      reasons.unknown.push('You have no preferred fields/interests set in Profile.');
      reasons.tips.push('Add preferred fields/interests in Profile to improve match accuracy.');
    }
  } else {
    reasons.met.push('Field requirement is open/any (or not specified).');
    earned += MATCH_WEIGHTS.field;
  }

  // CGPA
  total += MATCH_WEIGHTS.cgpa;
  if (req.cgpa && num(req.cgpa) !== null) {
    const needCgpa = num(req.cgpa);
    const yourCgpa = edu0 ? num(edu0.grade) : null;
    if (yourCgpa !== null) {
      if (yourCgpa >= needCgpa) { earned += MATCH_WEIGHTS.cgpa; reasons.met.push(`Your CGPA (${edu0.grade}) meets the listed minimum (${needCgpa}).`); }
      else { reasons.missing.push(`Your CGPA (${edu0.grade}) is below the listed minimum (${needCgpa}).`); reasons.tips.push('Check if the listing uses a different scale, or look for alternatives that fit your current CGPA.'); }
    } else {
      reasons.unknown.push(`Listing lists CGPA ${needCgpa}+; you have not added a grade in your Education section.`);
      reasons.tips.push('Add your education grade/CGPA in Profile.');
    }
  } else {
    reasons.met.push('No CGPA minimum listed (or not specified).');
    earned += MATCH_WEIGHTS.cgpa;
  }

  // Language
  total += MATCH_WEIGHTS.language;
  if (req.language && hasText(req.language)) {
    const langReq = normalize(req.language);
    const ielts = tests.find(t => normalize(t.type).includes('ielts'));
    const toefl = tests.find(t => normalize(t.type).includes('toefl'));
    const duolingo = tests.find(t => normalize(t.type).includes('duolingo'));
    let yourScore = null; let yourType = '';
    if (langReq.includes('ielts') && ielts) { yourScore = num(ielts.score); yourType = 'IELTS'; }
    else if (langReq.includes('toefl') && toefl) { yourScore = num(toefl.score); yourType = 'TOEFL'; }
    else if (langReq.includes('duolingo') && duolingo) { yourScore = num(duolingo.score); yourType = 'Duolingo'; }
    else if (ielts) { yourScore = num(ielts.score); yourType = 'IELTS'; }
    else if (toefl) { yourScore = num(toefl.score); yourType = 'TOEFL'; }

    const reqNum = num(req.language);
    if (yourScore !== null && reqNum !== null) {
      if (yourScore >= reqNum) { earned += MATCH_WEIGHTS.language; reasons.met.push(`${yourType} score (${yourScore}) meets the listed requirement (${req.language}).`); }
      else { reasons.missing.push(`${yourType} score (${yourScore}) is below the listed requirement (${req.language}).`); reasons.tips.push(`Consider retaking the test or looking for listings with lower ${yourType} requirements.`); }
    } else if (yourScore !== null && reqNum === null) {
      earned += MATCH_WEIGHTS.language * 0.5;
      reasons.unknown.push(`You have ${yourType} ${yourScore}, but the requirement is written as "${req.language}" (not a simple number). Check the official page.`);
      reasons.tips.push('Verify the exact language requirement on the official website.');
    } else {
      reasons.missing.push(`Listing mentions language requirement (${req.language}); you have no test score added.`);
      reasons.tips.push('Add your IELTS/TOEFL/Duolingo score in Profile, or check if English-medium education is accepted.');
    }
  } else {
    reasons.met.push('No language requirement listed (or not specified).');
    earned += MATCH_WEIGHTS.language;
  }

  // Budget (simple)
  total += MATCH_WEIGHTS.budget;
  if (req.budget && num(req.budget) !== null) {
    const reqBudget = num(req.budget);
    const yourBudget = funding.budget ? num(funding.budget) : null;
    if (yourBudget !== null) {
      if (yourBudget >= reqBudget || reqBudget === 0) { earned += MATCH_WEIGHTS.budget; reasons.met.push(`Your budget/plan (${funding.budget}) seems compatible (listed budget/fees context: ${reqBudget}).`); }
      else { reasons.missing.push(`Listed budget context is ${reqBudget}; your budget is set to ${funding.budget}.`); reasons.tips.push('Review tuition, living costs, and scholarship options carefully.'); }
    } else {
      reasons.unknown.push('Listing includes budget info; you have not set a budget in Profile.');
      reasons.tips.push('Set an approximate budget in Profile (Funding section).');
    }
  } else {
    reasons.met.push('No specific budget number listed.');
    earned += MATCH_WEIGHTS.budget;
  }

  // Deadline
  total += MATCH_WEIGHTS.deadline;
  if (listing.deadline) {
    const d = new Date(listing.deadline);
    const days = Math.ceil((d - new Date()) / 86400000);
    if (Number.isNaN(days)) { reasons.unknown.push('Deadline date is not clear.'); }
    else if (days < 0) { reasons.missing.push('Deadline has passed.'); reasons.tips.push('Look for other intakes or next-year deadlines.'); }
    else if (days <= 30) { earned += MATCH_WEIGHTS.deadline * 0.5; reasons.unknown.push(`Deadline is in ${days} days. You may need to act quickly.`); reasons.tips.push('Gather documents now and check the official deadline.'); }
    else { earned += MATCH_WEIGHTS.deadline; reasons.met.push(`Deadline is in ${days} days (you have time to prepare).`); }
  } else {
    reasons.unknown.push('No deadline listed.');
  }

  const percent = total ? Math.round((earned / total) * 100) : 0;
  return { percent, reasons, weights: MATCH_WEIGHTS };
}

export function getListingMatch(listing) {
  const user = getCurrentUser();
  if (!user) return null;
  const profile = storage.getProfileByUser(user.id);
  if (!profile) return null;
  return scoreListing(listing, profile);
}
