/**
 * professors.js - shortlist + keyword overlap helper (no invented professors).
 */
import { getCurrentUser } from '../auth.js';
import { storage } from '../storage.js';

function normalizeWords(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2);
}

export function computeKeywordFit(userInterestsText, professorKeywordsText) {
  const u = new Set(normalizeWords(userInterestsText));
  const p = new Set(normalizeWords(professorKeywordsText));
  if (!u.size || !p.size) return { score: 0, shared: [], missing: [] };
  const shared = [...p].filter(w => u.has(w));
  const missing = [...u].filter(w => !p.has(w)).slice(0, 8);
  const score = Math.round((shared.length / Math.max(p.size, 1)) * 100);
  return { score: Math.min(100, score), shared: shared.slice(0, 12), missing };
}

export function getProfessors() {
  const user = getCurrentUser();
  if (!user) return [];
  return storage.getAll('professors').filter(x => x.userId === user.id);
}

export function saveProfessor(prof) {
  const user = getCurrentUser();
  if (!user) return null;
  const record = { ...prof, userId: user.id, updatedAt: storage.nowISO() };
  if (prof.id) {
    const existing = storage.getById('professors', prof.id);
    if (existing && existing.userId === user.id) return storage.update('professors', prof.id, record);
  }
  record.id = record.id || storage.uid('prf');
  record.createdAt = storage.nowISO();
  return storage.insert('professors', record);
}

export function deleteProfessor(id) {
  const user = getCurrentUser();
  if (!user) return false;
  const existing = storage.getById('professors', id);
  if (!existing || existing.userId !== user.id) return false;
  return storage.remove('professors', id);
}

export function buildSearchLinks(query, country) {
  const q = encodeURIComponent((query || '').trim());
  const c = encodeURIComponent((country || '').trim());
  const links = [];
  if (q) {
    links.push({ label: 'Google Scholar', url: `https://scholar.google.com/scholar?q=${q}` });
    links.push({ label: 'Google (university department)', url: `https://www.google.com/search?q=${q}+${c}+university+professor+department` });
    links.push({ label: 'Google (funded positions)', url: `https://www.google.com/search?q=${q}+${c}+PhD+funded+position+professor` });
  }
  return links;
}