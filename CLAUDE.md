# CLAUDE.md — Zhang Soil Hydrology Lab website

Permanent instructions for Claude Code sessions in this repository. Keep this file accurate; update it when the architecture changes.

## Project

- **Repository:** https://github.com/zhang-soil-hydrology-lab/zhang-soil-hydrology-lab.github.io (branch `main`; never push elsewhere, never create another repository)
- **Website:** https://zhang-soil-hydrology-lab.github.io/ (GitHub Pages, deployed by GitHub Actions)
- **Owner:** Xi Zhang (PI). Reply to the owner in the language they write in (often Chinese). Treat their email and personal details as private.
- **Stack:** MyST Markdown (`mystmd`, pinned in `package.json`) with the book-theme for six pages; a self-contained hand-built homepage (Home V3); Node scripts for build, validation and preview. No CMS, no database, no paid services.

## Architecture

```
index.md                     MyST homepage source — REPLACED at build time by Home_V3 (fallback only)
research.md people.md publications.md teaching.md news.md join-us.md   authoritative content of the six pages
myst.yml                     navigation (Home + six pages), logo, favicon, footer part, stylesheet
custom.css                   all styling of the six MyST pages (see "CSS" below)
lab-footer.md                shared footer: four-line address + one "<Page> ↑" back-to-top link per page
Home_V3/web/index.html       the approved homepage: HTML + CSS + JS animation in ONE file
Home_V3/web/home-assets/     Root X logo (root-x.webp), valley.webp illustration, inter.woff2, font license
Home_V3/brand/               original Root X logo PNG (not loaded by the site)
images/                      images for the MyST pages (topics, sponsors, people, teaching, join-us, brand)
scripts/build-site.mjs       full production build (see below)
scripts/finalize-site.mjs    inlines scripts/site-header.js into every built MyST page
scripts/site-header.js       pins light theme; mobile menu toggle (data-zsh-menu on .myst-top-nav)
scripts/sync-home-news.mjs   writes the latest 3 items of news.md into the homepage
scripts/validate-site.mjs    post-build checks (pages, nav, links, assets, news, URLs)
scripts/serve.mjs            static server for _build/html
scripts/seo-data.mjs         titles, descriptions, GA ID, Search Console tag, social image: single source of truth
scripts/seo-postprocess.mjs  adds SEO metadata, JSON-LD, analytics script; writes sitemap.xml and robots.txt
scripts/site-analytics.js    opt-in consent UI, Google tag, custom events (inlined in every page)
scripts/site-seo-guard.js    re-applies approved title/description/canonical (looked up by current URL) after MyST hydration
scripts/publications-data.mjs parses publications.md (ScholarlyArticle JSON-LD, validation)
static/                      files copied to the site root (social image, fonts/inter-lab-*.woff2)
.github/workflows/           deploy.yml (push to main) and build.yml (pull requests)
```

Generated output (`_build/`, `node_modules/`) is never committed and never edited.

### Homepage integration

MyST cannot render Home V3 (it needs its own document, CSS and script). After `myst build --html`, `build-site.mjs` copies `Home_V3/web/` over `_build/html`, so `index.html` becomes Home V3. **Never replace `Home_V3/web/index.html` by pasting it into Markdown.** Subpage links to Home go to `/` or `/index.html` (full page load); the standard `myst start` preview shows the OLD homepage, so preview with `npm run preview`.

Homepage specifics (do not change unless asked): the four animation stages (Rainfall 7 s, Infiltration 9 s, Groundwater 8 s, Ecosystem Feedbacks 16 s), step buttons, pore-view magnifier, pause/resume, reduced-motion support, text alternatives, headlines "Beneath the Surface, Shaping Life Above" / "How soil and hydrologic processes shape terrestrial ecosystems". The Lab News list sits between `<!-- LAB-NEWS:BEGIN -->` and `<!-- LAB-NEWS:END -->`; keep these markers.

### Shared header and footer

- **Header:** one design on all seven pages — Root X logo, "Zhang Soil Hydrology Lab" + "University of Tennessee, Knoxville", navigation Home · Research · People · Publications · Teaching · News · Join Us, teal active underline, no theme toggle, light only. On the homepage it is Home V3's own markup; on the six MyST pages it is the MyST header restyled by the "Header" block of `custom.css` using the same numbers. If the homepage header changes, change that block identically. Check with an automated rectangle comparison across all seven pages.
- **Footer:** `lab-footer.md` (address + one back-to-top link per page). Do not duplicate it per page. Each of the six MyST pages must show exactly one "<Page> ↑" link at the right of the footer (like the homepage's "Home ↑"); it scrolls to the top of the current page. Which link shows is decided by `html[data-zsh-page="<key>"]` (written by `seo-postprocess.mjs`, recomputed from the URL by `site-header.js`), **never by matching nav hrefs** (that broke once when nav hrefs got trailing slashes). `seo-postprocess.mjs` rewrites the link hrefs to `#` and `site-header.js` handles the click (smooth scroll, instant with reduced motion, no navigation). `npm run validate` checks the attribute, the CSS rules and the links.

### News synchronization

`news.md` is the single source for the News page and the homepage. Structure: `## year` → `### Month` → one paragraph per item, newest first (the page uses `zsn-year` / `zsn-month` divs; keep the colon counts). At build time `sync-home-news.mjs` takes the first three paragraphs in file order, drops links and bold, keeps `*italic*` (journal names), formats the date as "Jan 2027", and writes them into the homepage. It exits with an error (failing the build) if parsing fails. Never hand-edit the homepage news list.

### SEO, analytics and privacy

- All metadata comes from `scripts/seo-data.mjs` and is written into the static HTML by `seo-postprocess.mjs` (last build step). Change titles/descriptions there, never in `_build/`. They are browser/search metadata only; do not alter visible headings. MyST pages re-render their own title on hydration, so `site-seo-guard.js` re-applies the approved values; keep both.
- The Search Console tag lives in `Home_V3/web/index.html` (once, in the head; validated). Never remove or modify it.
- GA4 (ID in `seo-data.mjs`) uses the direct Google tag, no Tag Manager, **opt-in only**: nothing loads before the visitor accepts; tracking only on the production hostname; Signals/ads/user IDs off; URLs sent without query or fragment; never send e-mail addresses, names or form content. One `page_view` per visit is sent manually. Custom events and GA4 settings are documented in README ("Analytics, privacy and SEO"). Set `ANALYTICS_ENABLED = false` to disable everything. Do not claim institutional or legal compliance in the privacy notice.
- The footer "Privacy settings" link exists on every page (`lab-footer.md`, Home footer) and opens the consent dialog; the footer link on MyST pages must stay `/index.html#privacy-settings`.
- Never test analytics against the live site; use a localhost copy with a mocked gtag (see README).
- Do not add Google Tag Manager or a second analytics installation. `npm run validate` fails on duplicates, a wrong ID, missing canonical/Open Graph/JSON-LD, a changed Search Console tag or a wrong sitemap.
- Never edit or remove existing `<head>` nodes of MyST pages in `seo-postprocess.mjs` (React hydration error #418); only append nodes or change body markup. After any change to post-processing, load a MyST page in a browser and check the console for errors.
- People is a `CollectionPage` (several people), not a `ProfilePage`. Publications JSON-LD is generated from `publications.md`; keep the entry format so `publications-data.mjs` can parse it. Do not add `citation_*` meta tags to the list page or create per-article pages without approval.
- The homepage hero image keeps `fetchpriority="high"` and is never lazy-loaded; below-the-fold images on MyST pages get `loading="lazy"` at build time.
- **No visible page title on People, Teaching, News and Join Us** (approved design: the nav bar already names the page; each page starts directly with its own content: "Principal Investigator", "Courses at ...", the newest news year, the intro paragraph). Each keeps one semantic `<h1>` from the front-matter title, hidden with the standard screen-reader-only rule in the "ZSH accessibility helpers" block of `custom.css`. That rule must be keyed to the page's own content wrapper (`.zpl-pi`, `.ztc-group`, `.zsn-archive`, `.zsj-join`), never to nav hrefs, and must not hide all h1 elements. Research and Publications keep their visible headings; the homepage keeps its "Lab News" heading. `npm run validate` checks the rule and the h1 presence. After any change to nav links, CSS or SEO post-processing, look at these four pages in a browser.
- **Publications navigation links** (`.zsh-jump`, `.zsh-journal`, in-page `#anchors`) are rendered by MyST as cross-reference hover cards that pop up whole publication lists. `scripts/site-header.js` (section 4) stops pointer/mouse/focus events of exactly these links and of the footer back-to-top links (`.zsh-top`, which MyST also renders as page-preview hover cards) on `window` in the capture phase (React hydrates the whole `document`, so a listener on `document` is too late; React derives "enter" from `pointerout` of the previous element, so `relatedTarget` is checked too). Clicks, CSS hover, keyboard focus and touch are untouched; other popovers are unaffected. Do not replace this with `pointer-events:none`. Check by hovering all seven links for 2 s in a real browser (no `[data-radix-popper-content-wrapper]` in the DOM).
- The PI heading on People reads `Xi Zhang (张曦)`; the `.zpl-pi h3` rule adds Chinese sans-serif fallbacks (Inter has no CJK glyphs). The Chinese name appears nowhere else (SEO, JSON-LD, publications and news keep "Xi Zhang").
- Research and Publications use the theme's page grid; the footer grid must use the same column gap as the article grid (.5rem / .75rem / 1rem at 768 / 1280 / 1536 px, the theme's `subgrid-gap` values), otherwise the footer drifts right of the content at wide screens. Verify with getBoundingClientRect at 1920, 1440, 1280, 1024, 768 and 390 px (content, separator lines, footer text and back-to-top link must share the same edges within 1 px).
- JSON-LD may only contain verified facts (lab, department, university, PI title, official profile, Scholar, X, expertise list). Do not invent awards, funding, ORCID or affiliations.

### CSS (`custom.css`)

Order: design tokens → Header block → page column and footer alignment rules → one marked block per page (`/* BEGIN ZSH vision and publications */`, `Teaching`, `People`, `News`, `Join Us`, plus small `... layout` and spacing blocks). Page styles are scoped by class prefixes (`zsh-`, `ztc-`, `zpl-`, `zsn-`, `zsj-`). Edit the marked block of the page concerned; do not add global rules. Inter is embedded in the file (license `Inter-OFL.txt`). The theme forces `margin-top: 0` on article blocks, so use padding for spacing.

## Commands

```bash
npm install            # once (installs the pinned mystmd)
npm run preview        # build + validate + serve the REAL site at http://localhost:8123/
npm run build          # complete production build -> _build/html
npm run validate       # checks on _build/html
```

Deployment: push to `main` → `.github/workflows/deploy.yml` runs `npm ci`, `npm run build`, `npm run validate`, uploads `_build/html`, deploys to Pages. Pull requests run `build.yml` (no deploy). Pages source must stay "GitHub Actions". Do not add a second deploy workflow. To update mystmd, change the pinned version in `package.json`, run `npm install`, run `npm run preview`, and compare all pages before committing.

## Design requirements (permanent)

- Clean white background; modern sans-serif (Inter); dark navy (`#102e3d`) and teal (`#086b61` / `#11685c`) palette.
- Consistent shared navigation and header; keep the approved **Root X logo** and the approved **homepage animation**.
- Responsive layouts must keep working (check about 1440, 1024, 768, 390 and 320 px; no horizontal overflow).
- No unnecessary cards, shadows or decorative elements. Do not redesign unrelated sections during routine updates.
- Page body width: keep the existing reading columns (about 990 px); do not widen text pages to the homepage width.

## Content rules

**Publications** (`publications.md`)
- Keep the existing groups: 2026–Present, 2021–2025, 2016–2020, 2011–2015 (journal articles), plus book chapters and technical & outreach publications. Newest first.
- Complete author lists, each as `Last, F.` (initials), separated by ` · `; bold only `**Zhang, X.**`.
- Titles in sentence case (keep proper nouns and acronyms such as AI); journal names in `*italics*`.
- Every entry needs a valid DOI or publication link (`[View article](...)`). No duplicate publications; no generated References list (hidden by CSS; do not remove that rule).
- **DOI links:** always write `[View article](https://hdl.handle.net/<DOI>)` (the DOI Foundation's resolver, same target as doi.org). MyST converts `https://doi.org/...` links into citations that need network access at build time and can show another article's link when two entries share first author and year. `npm run validate` fails if `publications.md` contains a doi.org link, a duplicate link, or a link that is not rendered exactly as written.

**Research** (`research.md`)
- Keep the three approved research directions, text left / illustration right, and the funded-project format (bold title; funder · years · `(PI)` or `(Co-PI)`). Always distinguish PI and Co-PI. Keep the sponsor logo row.

**People** (`people.md`)
- Consistent 135 px circular portraits (all seven aligned), academic titles, affiliations and formatting preserved. Never invent personal information. Committee members are text only. PI Experience/Education are always visible (no dropdowns).

**Teaching** (`teaching.md`)
- Group by university with its logo; each course row has code, name, term and its circular illustration; keep the columns aligned.

**News** (`news.md`)
- Reverse chronological, grouped by year then month; italicize journal names; keep the automatic homepage sync; the homepage shows only the latest three items and their text has no links (links stay on the News page).

**Join Us** (`join-us.md`): do not invent vacancies, funding, deadlines or requirements.

## Working rules

- Edit authoritative source files, never `_build/`. Preserve unrelated user changes (check `git status` and `git diff` first).
- Run `npm run preview` (build + validate) before publishing; check internal links and assets; view desktop and mobile.
- Never commit or expose credentials, tokens or private documents. Do not commit downloaded update packages, screenshots or preview folders (see `.gitignore`).
- Only commit, push or deploy when the owner asks. Use descriptive commit messages (end with the Co-Authored-By line when Claude writes the commit). Never force-push or rewrite `main`; keep tags (`v1.0.0`, ...) intact.
- After a push, check the Actions run and the live site, not just the push.
