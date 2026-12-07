# ScholarPath

ScholarPath is a trust-first web app for study-abroad and scholarship applicants. Build one master profile, preview university forms pre-filled from it, discover opportunities, track applications, and check messages for scam signs.

> Prototype for the Desktop & Web Programming course. Vanilla HTML, CSS and JavaScript (ES modules). Data lives in the visitor's browser (`localStorage`). There is no build step.

## What works

- Home, dark/light mode (follows the system by default), responsive navigation, first-run welcome (3 steps, shown once).
- Register, log in, log out, session persistence, role guards, deep-link redirect after login. Passwords are hashed with PBKDF2 in the browser (prototype-level security).
- Profile wizard (11 sections) with autosave, completeness meter and a document checklist.
- Autofill preview for 10 representative templates: Filled / Check / Missing / Document states (icon + text, never colour alone), readiness %, inline "Fix & save" back to the profile, copy and print.
- Discover: search, filters, sort, listing detail with an explainable rule-based match score, save/unsave, Add to tracker.
- Trust Center: rule-based scam checker and a report form.
- Writing assistant (5 draft types, save/load, word count), links from professors and applications.
- CV builder: 3 templates (simple, professional, academic), show/hide and reorder sections, live preview, plain-text version, print/PDF.
- Professor finder: keyword overlap check, search links, shortlist (add, edit, remove) and a "Write approach letter" button.
- Tracker: add/edit in a validated modal, list and board views, status control on every card, grouped reminders (Overdue / This week / Later), editable offer conditions, linked drafts and professors.
- Admin: stats, 4 SVG charts (each with a table alternative), add/edit/archive listings, deactivate/reactivate users, resolve/dismiss reports, edit template fields, reset demo data.
- Chat assistant (Layer A): 70 knowledge entries, intent router (open pages and forms, start a draft, deadlines, application summary, "what am I missing for ...", match score), field-help search. It reads your profile only if you turn on the setting under **Privacy**.
- Privacy page: export all your data as JSON, delete everything, assistant profile access toggle.

## Run locally (Layer A, no key, no server)

The app needs a web server (ES modules do not load from `file://`).

    npx serve .

Open the address shown (usually http://localhost:3000). Opening `index.html` directly from disk shows a short explanation instead of the app.

## Tests

    node --test tests/*.test.mjs

Pure-logic tests only (no browser): storage migration v1 to v2, escaping, date and reminder logic, autofill for all templates, match scoring, scam checker, CV ordering, admin helpers, chatbot retrieval and intent routing, Layer B fallback. No `package.json` is needed.

## Optional AI server (Layer B)

The site works fully without it. To try an AI-assisted answer for questions the local guides cannot answer:

    cd server
    npm install
    cp .env.example .env     # set OPENAI_API_KEY, keep APP_ORIGIN equal to your site's origin
    npm start

Then set `AI_SERVER_URL` (empty by default) at the top of `js/modules/chatbot.js` to the server address, for example `http://localhost:8787`. The browser calls `GET /api/health` once, and `POST /api/chat` (12 second timeout) only for open questions. If the server is missing, not configured, slow or errors, the assistant silently uses Layer A. Layer B answers are labelled "AI-generated, please verify with official sources". The server has a CORS allowlist, rate limiting, a request size limit, reads the key only from `.env`, and does not log conversations. A static host (GitHub Pages and similar) cannot run it; deploy it separately if you want it.

## Demo accounts (demo only)

- Applicant: `demo@scholarpath.local` / `Demo@12345`
- Admin: `admin@scholarpath.local` / `Admin@12345`

These accounts are for demonstration. On a public deployment do not enter sensitive details (real passport numbers, ID numbers). Use sample values.

## Deploy

The repository root (with `index.html`) is the site. All paths are relative, so it works on a project subpath such as `https://user.github.io/scholarpath/`. No build step, no config files, no rewrites (the router uses `#/` links).

- **GitHub Pages:** push to GitHub, open Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", pick your branch and the `/ (root)` folder, then Save.
- **Netlify:** Add new site, import the repository. Build command: leave empty. Publish directory: `.`
- **Vercel:** Add New Project, import the repository. Framework preset: "Other". Build command: none. Output directory: `.`
- **Cloudflare Pages:** Create a project and connect the repository. Build command: none. Build output directory: `.`

Post-deploy checklist: register a new account; log in (and log in as the demo user); open a form such as Germany; ask the chatbot "how do I spot a fake scholarship"; reload on a deep link such as `#/forms/tpl_uniassist_de`; switch dark mode; check the mobile view (about 360 px wide) including the chat panel.

Limitations: it needs HTTPS or `localhost` (Web Crypto and clipboard). Opening `index.html` from disk (`file://`) does not work because browsers block ES modules there; the page explains this.

## 5-minute demo script

1. Open the site, show Home and the dark/light toggle.
2. Log in as the demo applicant. Dashboard shows the next best action and the welcome.
3. Profile, then Forms: open Germany, point out Filled/Check/Missing/Document, use "Fix & save", copy.
4. Discover: filter, open a listing, read the match explanation, "Add to tracker".
5. Applications: switch to the Board, change a status, add an offer condition. Trust Center: paste a scam message.
6. Professors: add one, "Write approach letter". CV: switch templates, move a section, print preview.
7. Open the chat: ask a question, then "open the Japan form". Turn on assistant profile access under Privacy and ask "what am I missing for Germany".
8. Log in as admin: charts, add a listing, deactivate a user, edit a template field.

## How to add a university template

1. Add an object to `FORM_TEMPLATES` in `js/data/templates.js`: `id`, `name`, `country`, `system`, `sourceUrl`, `sourceDate`, `note`, `sections`.
2. Build fields with `F(id, label, section, type, required, profileKey, transform, help, why, how, sourceUrl)`; use `D(...)` for documents (`docType` must be a document id in the profile checklist, or an alias in `DOC_ALIASES`).
3. `profileKey` must exist in the profile schema (for example `personal.dob`, `education.0.grade`). `node --test tests/*.test.mjs` fails if it does not.
4. Use the real official source URL and the date you checked it. Keep it labelled representative.
5. Transforms: `date_dmy`, `date_mdy`, `date_ymd`, `month_year`, `gpa_german`, `phone_intl`, `full_name`, `country_name`.

## How to add a chatbot knowledge entry

Add `E('k71', 'topic', 'Question?', 'Answer in plain language.', ['tag1', 'tag2'])` to `KNOWLEDGE` in `js/data/knowledge.js`. Use general process knowledge. Do not state specific fees, scores, deadlines or visa rules; say that they vary and point to the official source. Add a test line in `tests/chatbot.test.mjs` if the entry should be the top answer for a question.

## Data and privacy

- Everything is stored in this browser. Clearing site data removes it; export from the Privacy page first.
- Passwords are hashed with PBKDF2 in the browser. This is prototype-level security, not production authentication.
- Never put API keys in front-end code. Layer B reads its key from `server/.env`.
- If browser storage is full or blocked the app shows a message and keeps running (changes are lost when the tab closes if storage is unavailable).

## Known limitations

- Autofill is a preview and checklist; it cannot submit to real portals. Templates are representative; verify on official sites.
- Listings are samples unless they carry a source link and a verification date.
- Match, scam and chat answers are helpers, not decisions.
- The Bangla language toggle is not built. `settings.lang` exists but only English is available.
- `js/app.js` is still one large file (page modules were not split).
- Layer B was tested with a fake server response in unit tests, not against a live AI provider.
- Tested in headless Chromium only. Firefox, Safari, real phones and screen readers were not tested.
