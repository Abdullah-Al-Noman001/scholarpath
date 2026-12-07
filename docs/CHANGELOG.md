# Changelog

## [Fix and polish] 2026-12-07
**F1 Critical fixes**
- Fixed double-encoded UTF-8 (`â€”`, `âœ“`, ...) in `app.js`, `ui.js`, `autofill.js`, `templates.js`, `index.html`, README, tests; removed BOMs. Page titles were garbled too.
- Replaced `prompt()` / `confirm()` in the tracker with a validated add/edit modal and the shared confirm dialog; status is a select.
- Sample and demo deadlines are generated relative to today; schema v2 migration refreshes only untouched samples.
- Storage: quota/unavailable handling, corrupt-data backup, in-memory fallback, multi-tab refresh, complete export and delete.
- Chat labels are honest (guides / applications / profile; "AI-generated" only for Layer B). Layer B client wired with health check, 12 s timeout and silent fallback.
- Fixed dead links (`#/guides/scam`, `#/guides/viva`); added the "Spot a fake scholarship" guide. 404 page now sets its title.
**F2 UI/UX and accessibility**
- Accessible modals (focus trap, Esc, focus return, labelled); chat panel traps focus and closes on Esc; chat is full-screen on phones.
- Icons on all status badges; inline field errors; empty states with next steps; toasts moved off the chat button; 44 px touch targets.
- Contrast fixes in both themes (muted text, dark-mode buttons, textareas, step dots). Fixed 360 px overflow on Admin.
- Dashboard next best action from real data; first-run welcome; print styles for forms and CV.
**F3 Features**
- Tracker: board view, per-card status control, grouped reminders, editable conditions, linked drafts/professors, Add to tracker from a listing.
- CV builder: 3 templates, show/hide and reorder, live preview, tips.
- Admin: 4 SVG charts with tables, add/edit/archive listings, deactivate users, template field editor.
- Professors: edit, validation, "Write approach letter"; writing page prefill and link to application.
**F4 Chatbot**
- 70 knowledge entries; BM25-style retrieval with stemming, synonyms and a threshold; field-help search; intent router; consent toggle; page-aware chips; typing indicator and retry.
**F5 Tests, docs, deploy**
- Tests grew from 7 to 57. README, PLAN, DECISIONS, DESIGN, TESTING updated. Head metadata, favicon, noscript, `file://` message, no external requests.
- Data fix: template document types that could never be marked ready now map to the checklist; demo application pointed at a template id that did not exist.

---

## [M8] Polish & QA — 2026-12-06
- Added automated tests for match and scam checker (`tests/match.test.mjs`, `tests/trust.test.mjs`); `node --test` passes (7 tests total across files present).
- Verified `prefers-reduced-motion` handling in `css/base.css`; added demo script to README; tightened test notes.
- Remaining stretch goals (full a11y audit details, Bangla toggle) documented as future work if time permits.

## [M7] Chatbot (Layer A) — 2026-12-06
- Added knowledge base (`js/data/knowledge.js`) and chatbot module (`js/modules/chatbot.js`) with keyword retrieval + simple actions.
- Added floating chat widget UI (all pages), suggestion chips, clear chat, session stored in localStorage.
- Layer B: server proxy skeleton already present; not wired from UI in this milestone (fallback-only UX noted).

## [M6] Tracker & Admin — 2026-12-06
- Added tracker (`js/modules/tracker.js`): applications CRUD, deadline reminders list, conditional offer checklist (add/toggle/remove).
- Added admin helpers (`js/modules/admin.js`) and admin panel page: stats, users list, reports queue (resolve/dismiss), listing trust/last-verified editor.
- Wired routes `#/applications`, `#/applications/:id`, `#/admin` and handlers in `js/app.js`; styles added in `css/pages.css`.

## [M5] Writing, CV, Professors, Guides — 2026-12-06
- Added guides data + pages (`js/data/guides.js`, routes `#/guides`, `#/guides/:slug`).
- Added writing assistant (`js/modules/writing.js`) with 5 draft types, profile-aware generation, save/load drafts (localStorage).
- Added CV builder (`js/modules/cv.js`) generating plain text CV from profile, copy + print.
- Added professor finder (`js/modules/professors.js`): keyword overlap fit checker, search helper links, shortlist saved to localStorage.
- Wired routes/pages and handlers in `js/app.js`.

## [M4] Discovery, Match & Trust — 2026-12-06
- Added discovery page (`js/modules/discovery.js`) with search/filter/sort (country, level, field, funding, trust, deadline/match/title), listing cards, and save/bookmark (localStorage).
- Added explainable rule-based match scoring (`js/modules/match.js`) with met/missing/unknown + tips, shown on listing details (weights documented in code).
- Added listing details route (`#/listing/:id`) with overview, match panel, and official link.
- Added Trust Center (`js/modules/trust.js`): scam checker (rule-based red flags) and report form saved to localStorage reports queue.
- Updated routing/app to wire Discover, Listing, Trust pages and handlers.

## [M2] Auth & Profile — 2026-12-06
- Added full profile wizard (`js/modules/profile.js`) with 11 sections: personal, contact, passport, family, education, test scores, experience, referees, goals/statements, funding/preferences, document checklist.
- Progressive UI: stepper, skip-for-now, next/back, autosave (debounced save on input/change), save indicator.
- Profile completeness meter with per-section checks and “what this unlocks / next step” guidance.
- Repeatable entries for education, tests, experience, referees; document checklist statuses saved.
- Dashboard now shows real profile completeness %; profile route wired into router/app.

## [M1] Foundation — 2026-12-06
- Created project structure (`css/`, `js/`, `js/modules/`, `js/data/templates/`, `server/`, `tests/`, `docs/`).
- Added docs: `PLAN.md`, `DECISIONS.md`, `CHANGELOG.md`, `TESTING.md`, `DESIGN.md`, `README.md`.
- Implemented design system (tokens/base/components/pages), hash router with role guards, `storage.js` (schema/migration/export/delete), PBKDF2 auth (register/login/logout/session), and seeded demo accounts/data.
- Built working pages: Home, Login, Register, Dashboard (auth), Privacy (export/delete), and role-gated placeholders for Profile/Discover/Guides/Applications/Trust/Admin.
- Added optional Layer B server skeleton (`server/server.js`, `.env.example`) with CORS/rate limit/size limit; front-end fallback remains Layer A.

## [M3] Autofill engine - 2026-12-06
- Added 10 representative, source-linked university/system templates (js/data/templates.js): Common App (US), UCAS (UK), uni-assist/Germany, Canada, Australia, Japan MEXT, China CSC, Korea GKS, Netherlands Studielink, Malaysia.
- Implemented autofill engine (js/modules/autofill.js): profile-to-field mapping, transforms (date DMY/MDY/YMD/month-year, phone country-code check, Bavarian GPA estimate), status model (filled/converted/missing/document), readiness %, missing report.
- Added Forms pages: template list + detail view with status colors, why/how guidance, missing checklist, inline fix-and-save to master profile, copy value/summary, print/save PDF.
- Added navigation/dashboard entry points to Forms.
- Added automated tests for transforms/status/readiness (tests/autofill.test.mjs, node --test).
