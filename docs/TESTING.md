# Testing

## How to run
- Unit tests (pure logic, no browser): `node --test tests/*.test.mjs`
- Manual / browser: `npx serve .` and open the printed address. Demo accounts are in the README.

## Baseline (before any change, 2026-12-07)
- Unit tests: 7 of 7 passed.
- Browser (headless Chromium, `python -m http.server` serving the parent folder so the app ran at the subpath `/scholarpath-main/`; guest, demo applicant and admin; 360 px and 1280 px): garbled text on Home, Login, Register and Privacy and in every page title; console error from the external Google Fonts request; `#/guides/scam` and `#/guides/viva` showed "Guide not found"; 404 page kept the previous page title; Admin overflowed horizontally by 56 px at 360 px; the demo application opened as overdue.

## Audit table
Status: Fixed = changed and re-tested. Open = not fixed (see README Known limitations).

| ID | Severity | Area | Steps to reproduce | Expected | Actual (baseline) | Status |
|---|---|---|---|---|---|---|
| A-01 | Blocker | Encoding | Open Home, Login, Register, Privacy; read page titles | Normal punctuation and icons | `â€”`, `âœ“`, `Ã—` shown; form status icons broken | Fixed |
| A-02 | High | Tracker | Applications, Add application | Form modal with validation | Browser `prompt()`; free-text status; `confirm()` to delete | Fixed |
| A-03 | High | Data | Log in as demo, open Applications | Future deadline | Demo and sample deadlines in the past (overdue) | Fixed (relative dates + v2 migration) |
| A-04 | High | Chat | Ask any question with a server configured | Layer B is used when present | Front-end never called `/api/chat` | Fixed (client, health check, fallback) |
| A-05 | High | Chat | Ask a Layer A question | Honest label | Local answers said "AI-generated" | Fixed |
| A-06 | High | Links | Footer "Spot a fake scholarship", Home "Learn the red flags", footer "Viva" | Guide opens | "Guide not found" | Fixed |
| A-07 | High | Accessibility | Open a dialog, press Tab, press Esc | Focus stays inside; Esc closes; focus returns | No focus trap, no focus return, `aria-label` only | Fixed |
| A-08 | Medium | Storage | Fill or disable localStorage | Clear message, no crash | Silent failure | Fixed |
| A-09 | Medium | Storage | Corrupt `scholarpath_db` | Recover without silent loss | Overwritten with empty database | Fixed (backup copy + notice) |
| A-10 | Medium | Chat | Ask beyond 4 hard-coded phrases | 60+ entries, real actions | 15 entries, 4 phrases | Fixed (70 entries, router) |
| A-11 | Medium | Tests | Run tests | Coverage of chatbot, storage, tracker, escaping | 7 tests, none for those | Fixed (57 tests) |
| A-12 | Medium | Docs | Read PLAN.md | Matches repo | Described files that do not exist | Fixed |
| A-13 | Medium | Routing | Open `#/nope` | Title "Page not found" | Title of previous page | Fixed |
| A-14 | Medium | Layout | Admin at 360 px | No horizontal scroll | 56 px overflow (grid `1fr` min-content) | Fixed |
| A-15 | Medium | Network | Load the site offline or on a locked-down network | No failed requests | External Google Fonts request fails; console error | Fixed (removed) |
| A-16 | Medium | Contrast | Dark mode buttons, step dots, textareas, muted text (light) | At least 4.5:1 | White on teal 1.86:1; light textarea in dark mode; muted 4.25:1 | Fixed (0 findings in the scripted check) |
| A-17 | Medium | Autofill | Open forms with SOP/essay/study plan/health rows | Row turns ready when the document is marked | `personal_essay`, `personal_statement`, `study_plan`, `research_plan`, `health` could never match a checklist item | Fixed |
| A-18 | Medium | Data | Demo application "Form" link | Valid template | `templateId` pointed at a template that does not exist | Fixed |
| A-19 | Medium | Accessibility | Form rows | Labels point at controls | `<label>` with no control; save stars had no pressed state | Fixed |
| A-20 | Medium | UI | Toasts on desktop and mobile | Do not cover the chat button | Bottom-right toast stack overlapped the chat button | Fixed (top) |
| A-21 | Medium | UI | Touch targets | At least 44 px | 40 px icon buttons, small buttons and chips | Fixed |
| A-22 | Medium | Features | Tracker, CV, Admin, cross-links | As in the build brief | No board view, one CV layout, no listing/user/template management, no links between tools | Fixed |
| A-23 | Medium | UX | Dashboard, first login | One clear next action; welcome | Generic text, no onboarding | Fixed |
| A-24 | Low | Repo | Repo root | Only site files | `ScholarPath_Build_Prompt.md` present | Fixed (delete by hand, see delivery notes) |
| A-25 | Low | Code | `ui.js` | No BOM / odd characters | BOM and garbled title string | Fixed |
| A-26 | Medium | Regression (found while fixing) | Onboarding opened, then navigate away | Does not cover other pages | Welcome stayed open over Applications | Fixed |
| A-27 | High | Regression (found while fixing) | Any list refresh | Page re-renders | My bulk edit turned `refresh()` into a self-call (no re-render) | Fixed, caught by browser tests |
| A-28 | Low | Feature | Language toggle | Bangla UI | Not built | Open |
| A-29 | Low | Code | `app.js` size | Split into page modules | Single 2,270-line file | Open (optional, skipped) |

## Automated results (final)
- `node --test tests/*.test.mjs`: **57 of 57 passed**.
- Scripted browser journeys (headless Chromium 1280 x 800): **77 of 77** passed (`e2e`), plus **33 of 33** (`e2e2`: profile wizard, inline fix, filters, admin, back/forward, 768 / 360 px sweeps, two tabs, dark mode, reduced motion, focus ring). These scripts are not part of the repository.
- Route sweep (guest, demo, admin at 360 and 1280 px): 0 console messages, no garbled text, no `NaN`/`undefined`, no horizontal scroll.
- Contrast script (14 routes, light and dark): 0 findings. Not run on the chat panel in every state.

## Manual QA table (section 4 checklist)
Date for all rows: 2026-12-07. Browser: headless Chromium (Playwright). "Not run" means I did not do it.

| Item | Viewport | Result |
|---|---|---|
| Register: validation, duplicate email, weak password | 1280 | Pass |
| Login, logout, session on refresh | 1280 | Pass |
| Deep link while logged out, redirect after login | 1280 | Pass |
| Applicant opens `/admin` | 1280 | Pass (redirected) |
| Unknown route (404) | 1280 | Pass |
| Profile wizard: add/edit/remove items, autosave, refresh | 1280 | Pass (education); other sections use the same handlers, not each exercised |
| Completeness meter, document checklist | 1280 | Pass (checklist rows); meter value not asserted |
| Autofill: all 10 templates open, states, inline fix writes back | 1280 | Pass |
| Autofill transforms (dates, phone, GPA estimate) | unit | Pass |
| Copy summary / print on forms | 1280 | Print styles added; print preview not viewed; clipboard not asserted |
| Discovery: search, filters, sort, empty result, save/unsave, detail | 1280 | Pass |
| "Report listing" from Trust Center, admin resolve | 1280 | Pass |
| Match: no `NaN`/`undefined`; empty profile | 1280, unit | Pass |
| Trust Center: empty, short, very long, scam text | 1280 | Pass |
| Writing assistant: approach type from professor, save/load | 1280 | Pass; the other 4 types in unit use of `generateDraft` only (not clicked) |
| CV: templates, hide, reorder, no tables | 1280 | Pass; print preview not viewed |
| Professors: fit check, shortlist add/edit/delete | 1280 | Pass (add, validation, link); edit modal not clicked |
| Tracker: create, edit, status, delete, conditions, reminders, no-deadline | 1280 | Pass |
| Guides pages | 1280 | Pass (3 opened) |
| Chatbot open/close, history after refresh, clear | 1280, 360 | Pass |
| Admin: stats, charts, listings, users, reports, template edit, reset demo | 1280 | Pass |
| Privacy: export valid JSON with all collections; delete removes everything | 1280 | Pass |
| XSS payloads in tracker title/notes, professor name, report, scam text | 1280 | Pass (no execution). Other free-text fields share the same escaping helper; profile fields not each tested |
| Corrupted JSON, storage blocked, quota exceeded | 1280 | Pass |
| Two tabs open | 1280 | Pass |
| Back / Forward | 1280 | Pass |
| 768 px and 360 px layouts, board scroll | 768, 360 | Pass (no horizontal scroll) |
| Dark mode, reduced motion, focus ring | 1280 | Pass |
| Layer B with a live AI provider | n/a | Not run (unit test with a fake server only) |
| Firefox, Edge, Safari, real phones, screen reader | n/a | Not run |
| Bangla toggle | n/a | Not built |
