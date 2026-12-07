# Plan (matches the repository)

## Structure
    index.html                 shell, head metadata, chat widget markup
    css/                       tokens.css, base.css, components.css, pages.css
    js/app.js                  boot, routes, page rendering and event handlers
    js/router.js, ui.js        hash router; escaping, modals, toasts, dates, icons
    js/storage.js              the only localStorage access; schema v2 + migrations
    js/auth.js, auth_password.js
    js/modules/                profile, autofill, discovery, match, trust, writing, cv,
                               professors, tracker, admin, chatbot
    js/data/                   demo (seed), templates (10), guides, knowledge (70 entries)
    server/                    optional Layer B proxy (Node, not part of the static site)
    tests/                     *.test.mjs (node --test) and helpers.mjs

## Milestones (what actually happened)
- M1-M8 (2026-12-06): foundation, auth/profile, autofill, discovery/match/trust, writing/CV/professors/guides, tracker/admin, chatbot, first QA pass.
- Fix and polish (2026-12-07): F0 browser audit, F1 critical fixes, F2 UI/UX and accessibility, F3 missing features, F4 chatbot, F5 tests/docs/deploy. See `CHANGELOG.md` and `TESTING.md`.

## Not done
- Bangla toggle (stretch). Splitting `app.js` into page modules (F6, optional).
- Out of scope here: programme comparison, readiness score, budget planner, funding-gap calculator, calendar view, document vault, journey roadmap, country/visa guides, interview simulator, research opportunity finder.
