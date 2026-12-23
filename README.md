# Zhang Soil Hydrology Lab website

Website of the Zhang Soil Hydrology Lab, Department of Biosystems Engineering and Soil Science, University of Tennessee, Knoxville.

- **Website:** https://zhang-soil-hydrology-lab.github.io/
- **Repository:** https://github.com/zhang-soil-hydrology-lab/zhang-soil-hydrology-lab.github.io
- **Stack:** [MyST Markdown](https://mystmd.org/) (book-theme) for six pages, plus a hand-built homepage (Home V3), deployed to GitHub Pages by GitHub Actions on every push to `main`.

## Quick start

Routine maintenance takes three steps: **edit the text, preview locally, push**.

1. Edit only the source file listed for your task in the table below. Never edit the generated output in `_build/`.
2. Run `npm run preview` in the project directory and check http://localhost:8123/ (the complete website, including the new homepage).
3. When satisfied, commit and push to `main` (Claude Code can also do this: "Commit and push my changes"). GitHub Actions builds, validates and publishes the site automatically; the website updates after about 2-3 minutes.

| Task | File to edit |
|---|---|
| Add a news item | `news.md` (newest first; the homepage shows the latest three automatically) |
| Add a publication | `publications.md` |
| Add or edit a lab member | `people.md` + `images/people/` |
| Add a funded project | `research.md` |
| Edit teaching information | `teaching.md` |
| Edit recruitment information | `join-us.md` |
| Edit homepage text or animation | `Home_V3/web/index.html` |
| Replace an image or logo | Replace the file with the same name in `images/` (homepage files are in `Home_V3/web/home-assets/`) |

If a deployment fails, open the repository's **Actions** page, open the failed run and read the error message in the red step; you can also paste the error into Claude Code. To return to an earlier version, see "Recover a previous version" below.

## Requirements

- [Node.js](https://nodejs.org/) 24 (any version 20+ works) with npm
- Git
- No Python, database or paid service is needed. MyST itself is installed by `npm install` (pinned in `package.json`).

## Install and preview

```bash
git clone https://github.com/zhang-soil-hydrology-lab/zhang-soil-hydrology-lab.github.io.git
cd zhang-soil-hydrology-lab.github.io
npm install
```

| Command | What it does |
|---|---|
| `npm run preview` | Builds the complete site, validates it, and serves it at http://localhost:8123/ (this is exactly what gets published) |
| `npm run build` | Complete production build into `_build/html` |
| `npm run validate` | Checks the built site (pages, navigation, links, assets, homepage news, URLs) |
| `npm run serve` | Serves an existing `_build/html` at http://localhost:8123/ |

`npx myst start` also works for quick edits to the six MyST pages, but it shows the old MyST homepage and not the shared-header script; always check with `npm run preview` before publishing.

## Repository layout

| Path | Purpose |
|---|---|
| `index.md` | Source of the MyST homepage. It is **replaced at build time** by `Home_V3/web/index.html`; keep it as a fallback only |
| `research.md`, `people.md`, `publications.md`, `teaching.md`, `news.md`, `join-us.md` | The six MyST pages (the authoritative content) |
| `myst.yml` | MyST configuration: navigation, logo, favicon, footer part, stylesheet |
| `custom.css` | All site styling for the six MyST pages (header, footer and one marked block per page) |
| `lab-footer.md` | Shared footer (address and "page ↑" link), used by all MyST pages |
| `Home_V3/web/` | The approved homepage: `index.html` (HTML, CSS and JavaScript animation in one file) and `home-assets/` (logo, illustration, font) |
| `Home_V3/brand/` | Original high-resolution Root X logo (not loaded by the site) |
| `images/` | Research, sponsor, people, teaching, join-us and brand images used by the MyST pages |
| `scripts/` | Build, validation and preview scripts (see below) |
| `.github/workflows/` | `deploy.yml` (push to `main`: build, validate, deploy) and `build.yml` (pull requests: build and validate only) |
| `Inter-OFL.txt`, `Home_V3/web/home-assets/Inter-OFL.txt` | License of the Inter font (embedded in `custom.css` and the homepage) |

### How the site is built

`npm run build` (`scripts/build-site.mjs`) runs:

1. `myst build --html` → `_build/html` (six pages + old homepage).
2. `scripts/finalize-site.mjs` inlines `scripts/site-header.js` into every MyST page. The script pins the light theme and drives the mobile menu.
3. `Home_V3/web/` is copied over `_build/html`, so the Home V3 document becomes `index.html`.
4. `scripts/sync-home-news.mjs` writes the first three items of `news.md` into the homepage "Lab News" (between the `LAB-NEWS` comments in `Home_V3/web/index.html`). Links are removed, italics kept. The build fails if `news.md` cannot be parsed.
5. `localhost` addresses in `sitemap.xml` and `robots.txt` become `https://zhang-soil-hydrology-lab.github.io`.

The shared header on the six pages is the MyST header restyled by the "Header" block of `custom.css` so that it matches the homepage header (logo, name, navigation, mobile menu). If the homepage header changes, change that block too.

## Updating the pages

All edits are in Markdown; keep the existing structure and copy a neighbouring entry.

- **Add a news item** (`news.md`): add one paragraph under the right year (`## 2027`) and month (`### March`), newest first. To start a new month or year, copy a whole `::::{div}` block (keep the colon counts). Write journal names as `[*Journal*](url)`. The homepage picks up the first three paragraphs automatically; no other file needs to change.
- **Add a publication** (`publications.md`): copy a neighbouring bullet into the right year group. Format: bold title in sentence case, authors as `Last, F.` separated by ` · ` with `**Zhang, X.**` in bold, then `*Journal* volume(issue), pages · year · [View article](link)`. Write the link as `https://hdl.handle.net/<DOI>` (same target as doi.org; plain `doi.org` links make MyST create citations that need the network and can mislink; the validation step rejects them). Do not add the same DOI twice.
- **Add a lab member** (`people.md`): copy a `zpl-person` block into the right section, add a square photo to `images/people/` and reference it. Committee members are text only.
- **Add a funded project** (`research.md`): copy a project (bold title, then funder · years · `(PI)` or `(Co-PI)` on the next line) in the Funded Projects list. Sponsor logos are in `images/sponsors/`.
- **Update teaching** (`teaching.md`): copy a `ztc-row` inside the right university group. Course illustrations are CSS windows on `images/teaching/teaching-icons.webp`.
- **Replace an image or logo**: overwrite the file in `images/` with the same name and a similar size, or update the reference. The homepage logo and illustration are in `Home_V3/web/home-assets/`.

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: checkout → `npm ci` → `npm run build` → `npm run validate` → upload `_build/html` → deploy to GitHub Pages. Pull requests run `build.yml` (same build and validation, no deploy). GitHub Pages must be set to **Source: GitHub Actions** (Settings → Pages).

### Troubleshooting a failed deployment

1. Open the repository's **Actions** tab and the failed run.
2. The failing step tells the cause: `Build site` (MyST or `news.md` problem), `Validate site` (missing page, asset or broken link; the message lists them), or `Deploy` (Pages settings).
3. Reproduce locally with `npm run preview`; fix the source file; commit and push.

### Recover a previous version

Stable releases are tagged (`v1.0.0`, ...).

```bash
git log --oneline             # find the good commit
git revert <bad-commit>       # safest: new commit that undoes it, then push
git checkout v1.0.0           # or just look at a tagged version
```

Do not force-push `main`.

## License and attribution

The site started from a MyST website template by Qiusheng Wu (MIT License, see `LICENSE`); that license and notice must be kept. The Inter typeface is licensed under the SIL Open Font License (`Inter-OFL.txt`). University and sponsor marks, and the Google Scholar and X icons, belong to their respective owners. See `CONDUCT.md` for the code of conduct.
