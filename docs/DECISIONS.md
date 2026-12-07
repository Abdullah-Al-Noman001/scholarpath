# Decisions

## 2026-12-06 — Two-layer architecture (A static + B optional proxy)
- **Decision:** Vanilla HTML/CSS/ES modules + localStorage for core (Layer A). Optional Node/Express proxy for LLM chat (Layer B).
- **Why:** Course requires HTML/CSS/vanilla JS/localStorage; LLM API keys cannot be exposed in browser. Fallback keeps app fully usable with no key/server.
- **Alternatives:** SPA framework (rejected: unnecessary, adds build step) / direct browser LLM call (rejected: leaks key).

## 2026-12-06 — Single storage module
- **Decision:** All persistence goes through `js/storage.js` with try/catch, schemaVersion, migrations, export/delete.
- **Why:** Prevents scattered localStorage bugs; enables future DB swap; supports data portability/privacy.

## 2026-12-06 — Hash router + route guards
- **Decision:** Small custom hash router (`#/path`) with role guards.
- **Why:** Works from file:// or any static server, no server rewrite rules needed.

## 2026-12-06 — Rule-based, explainable scoring (AI optional)
- **Decision:** Match score is deterministic/rule-based with visible weights; LLM may only rephrase explanations.
- **Why:** Reproducible, honest, testable; avoids hallucinated decisions.

## 2026-12-06 — No fake portal submission
- **Decision:** Autofill produces a guided, copy/print-ready form view; no automation against real portals.
- **Why:** Browser cannot safely/legitimately type into third-party sites; honesty over fake "submit".

## 2026-12-06 - M3 Autofill as preview/checklist (no portal submission)
- **Decision:** Implement autofill as a local pre-fill preview with readiness/checklist, copy, and print; do not attempt to submit to third-party university portals.
- **Why:** Browser-only app cannot safely/reliably submit to external portals; honest preview meets the course requirement and avoids fake claims.
- **Implication:** Each template includes source URL/date and representative-field note; users must confirm on official forms.

## 2026-12-06 - Template scope
- **Decision:** Ship 10 representative system-level templates (Common App, UCAS, uni-assist/DE, Canada, Australia, MEXT, CSC, GKS, Studielink, Malaysia) with shared mapping keys.
- **Why:** Covers required countries/systems from the build prompt while keeping mappings maintainable for a solo vanilla-JS project.
- **Implication:** Templates are marked representative and must be verified before real submission.

## 2026-12-07 - Schema v2 with a pure, tested migration
- **Decision:** `SCHEMA_VERSION = 2`. `migrateDB(db, now)` is pure. It refreshes deadlines only for sample listings that are unedited (no `lastVerified`, deadline equals the v1 value) and for the untouched demo application; user records are never changed. Settings gain `onboardingDone`, `trackerView`, `chatConsentProfile`.
- **Why:** The v1 sample deadlines were fixed dates that are now in the past. Never touching user data is a hard rule.
- **New optional fields (backward compatible):** `users[].disabled`, `listings[].archived`, `applications[].isSample`, `settings.cvPrefs`, and template edits stored in the existing `templates` collection (`{ id, templateId, fields }`). Base templates in code are never mutated.

## 2026-12-07 - Storage failure handling
- **Decision:** Writes report `quota` or `unavailable` instead of throwing. If storage is unavailable the app keeps a memory-only database and shows a notice. Unreadable JSON is copied to `scholarpath_db_corrupt_backup` before a fresh database is created. A `storage` event from another tab invalidates the cache and re-renders.

## 2026-12-07 - No new files; no external fonts
- **Decision:** New code went into existing files (the brief allows new files only under `tests/`), so `app.js` grew. The Google Fonts link was removed (it was an external dependency and a failed request offline); the font stacks now fall back to Georgia and the system UI font.
- **Implication:** Typography differs slightly from the original design. Colours and tokens are unchanged apart from a slightly darker muted text colour and dark-mode ink on brand-coloured buttons (both for 4.5:1 contrast).

## 2026-12-07 - Chat assistant reads the profile only with consent
- **Decision:** Answers that need profile data (missing fields, match score) are blocked until `chatConsentProfile` is on, and the bot offers the form page instead (which shows the same checklist). Layer A labels answers "From ScholarPath guides / your applications / your profile"; only Layer B uses the "AI-generated" label. Action buttons carry a path; the bot never says it did something it did not.

## 2026-12-07 - Document types
- **Decision:** Template document types `personal_essay` and `personal_statement` are aliases of the profile's `sop` item. `study_plan`, `research_plan` and `health` were added to the default document checklist, because those template rows could never be marked ready before.
