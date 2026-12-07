/**
 * discovery.js - listings search, filter, sort, cards.
 */
import { storage } from '../storage.js';
import { escapeHTML, formatDate } from '../ui.js';
import { getListingMatch } from './match.js';

export function getAllListings(includeArchived = false) {
  const all = storage.getAll('listings') || [];
  return includeArchived ? all : all.filter(l => !l.archived);
}

export function getSavedListingIds(userId) {
  if (!userId) return new Set();
  const row = storage.getAll('savedListings').find(s => s.userId === userId);
  return new Set((row && row.listingIds) || []);
}

export function toggleSavedListing(userId, listingId) {
  if (!userId) return null;
  const all = storage.getAll('savedListings');
  const idx = all.findIndex(s => s.userId === userId);
  let ids = idx >= 0 ? new Set(all[idx].listingIds || []) : new Set();
  if (ids.has(listingId)) ids.delete(listingId);
  else ids.add(listingId);
  const arr = Array.from(ids);
  if (idx >= 0) storage.update('savedListings', all[idx].id, { listingIds: arr });
  else storage.insert('savedListings', { userId, listingIds: arr });
  return ids;
}

export function filterListings(listings, filters) {
  const q = (filters.q || '').trim().toLowerCase();
  const country = (filters.country || '').trim();
  const level = (filters.level || '').trim();
  const field = (filters.field || '').trim();
  const funding = (filters.funding || '').trim();
  const trust = (filters.trust || '').trim();
  return listings.filter(l => {
    if (country && l.country !== country) return false;
    if (level && l.level !== level) return false;
    if (field && l.field !== field) return false;
    if (funding && l.fundingType !== funding) return false;
    if (trust && l.trustLevel !== trust) return false;
    if (q) {
      const hay = [l.title, l.country, l.field, l.level, l.fundingType, (l.tags||[]).join(' ')].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function sortListings(listings, sortBy) {
  const arr = [...listings];
  if (sortBy === 'deadline') {
    arr.sort((a,b) => {
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return new Date(a.deadline) - new Date(b.deadline);
    });
  } else if (sortBy === 'match') {
    arr.sort((a,b) => (getListingMatch(b)?.percent || -1) - (getListingMatch(a)?.percent || -1));
  } else {
    // default: title
    arr.sort((a,b) => String(a.title).localeCompare(String(b.title)));
  }
  return arr;
}

export function listingCardHTML(l, savedSet) {
  const m = getListingMatch(l);
  const matchBadge = m ? `<span class="badge ${m.percent>=70?'badge-success':m.percent>=40?'badge-warn':'badge-soft'}">${m.percent}% match</span>` : '';
  const trustClass = l.trustLevel === 'High' ? 'badge-success' : l.trustLevel === 'Medium' ? 'badge-warn' : 'badge-muted';
  const isSaved = savedSet && savedSet.has(l.id);
  const deadline = l.deadline ? escapeHTML(formatDate(l.deadline)) : 'Not stated';
  const sampleTag = l.isSample ? '<span class="badge badge-muted">Sample</span>' : '';
  return `
    <div class="card listing-card">
      <div class="listing-card-top">
        <div class="row gap-3 wrap">
          <span class="badge ${trustClass}">${escapeHTML(l.trustLevel || 'Unverified')}</span>
          ${sampleTag}
          ${matchBadge}
        </div>
        <button class="icon-btn btn-save-listing" data-listing-id="${escapeHTML(l.id)}" aria-label="${isSaved ? 'Remove bookmark' : 'Save listing'}: ${escapeHTML(l.title)}" aria-pressed="${isSaved ? 'true' : 'false'}" title="${isSaved ? 'Saved' : 'Save'}">
          ${isSaved ? '★' : '☆'}
        </button>
      </div>
      <p class="eyebrow mt-3">${escapeHTML(l.country)} · ${escapeHTML(l.level)}</p>
      <h3 class="listing-title">${escapeHTML(l.title)}</h3>
      <p class="muted small mt-3">${escapeHTML(l.description || '')}</p>
      <div class="listing-meta mt-4">
        <span><strong>Field:</strong> ${escapeHTML(l.field || 'Any')}</span>
        <span><strong>Funding:</strong> ${escapeHTML(l.fundingType || 'Not stated')}</span>
        <span><strong>Deadline:</strong> ${deadline}</span>
      </div>
      <div class="listing-actions mt-4">
        <a class="btn btn-secondary btn-sm" href="#/listing/${encodeURIComponent(l.id)}">View details</a>
        ${l.sourceUrl ? `<a class="btn btn-ghost btn-sm" href="${escapeHTML(l.sourceUrl)}" target="_blank" rel="noopener noreferrer">Official site</a>` : ''}
      </div>
    </div>`;
}
