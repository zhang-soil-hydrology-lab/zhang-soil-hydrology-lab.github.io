// Checks the built site in _build/html. Exit code 1 (with a list of problems) if anything is wrong.
// Usage: node scripts/validate-site.mjs [dir]
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';

const OUT = process.argv[2] || '_build/html';
const errors = [];
const err = (m) => errors.push(m);
const read = (p) => readFileSync(join(OUT, p), 'utf8');

const PAGES = { '': 'index.html', research: 'research/index.html', people: 'people/index.html', publications: 'publications/index.html', teaching: 'teaching/index.html', news: 'news/index.html', 'join-us': 'join-us/index.html' };
const NAV = ['Home', 'Research', 'People', 'Publications', 'Teaching', 'News', 'Join Us'];

for (const [name, file] of Object.entries(PAGES)) if (!existsSync(join(OUT, file))) err(`missing page: ${file}`);
if (errors.length) fail();

// resolve a link found in a page to a file inside OUT (null = external / not checkable)
function target(pageFile, href) {
  if (/^(https?:|mailto:|tel:|#|data:|javascript:)/.test(href)) return null;
  const clean = href.split('#')[0].split('?')[0];
  if (!clean) return null;
  const base = clean.startsWith('/') ? clean.slice(1) : posix.join(dirname(pageFile.replace(/\\/g, '/')), clean);
  const cands = [base, `${base}/index.html`, `${base}.html`].map((c) => posix.normalize(c));
  return cands.find((c) => existsSync(join(OUT, c)) && statSync(join(OUT, c)).isFile()) ?? `!${posix.normalize(base)}`;
}
function checkLinks(file, html) {
  for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const t = target(file, m[1]);
    if (t && t.startsWith('!')) err(`${file}: broken link or asset ${m[1]}`);
  }
}

for (const [name, file] of Object.entries(PAGES)) {
  const html = read(file);
  checkLinks(file, html);
  if (name === '') {
    // Home V3
    if (!html.includes('id="home"')) err('index.html is not the Home V3 document');
    if (html.includes('myst-top-nav')) err('index.html still contains the MyST header (old homepage)');
    if (!/<button class="step"/.test(html) || (html.match(/<button class="step"/g) || []).length !== 4) err('homepage: expected 4 animation stage buttons');
    for (const a of ['home-assets/root-x.webp', 'home-assets/valley.webp', 'home-assets/inter.woff2']) if (!existsSync(join(OUT, a))) err(`missing ${a}`);
    const stories = html.match(/<div class="story"><time datetime="\d{4}-\d{2}">/g) || [];
    if (stories.length !== 3) err(`homepage: expected 3 Lab News items, found ${stories.length}`);
    const newsBlock = (html.split('<!-- LAB-NEWS:BEGIN -->')[1] || '').split('<!-- LAB-NEWS:END -->')[0];
    if (/<a[\s>]/.test(newsBlock)) err('homepage news items must not contain links');
    if (!html.includes('href="./news/"')) err('homepage: All news link missing');
  } else {
    if (!html.includes('zsh-site-header')) err(`${file}: shared header script missing`);
    const navs = [...html.matchAll(/class="myst-top-nav-item[^"]*"><a[^>]*>([^<]*)<\/a>/g)].map((m) => m[1]);
    if (navs.join('|') !== NAV.join('|')) err(`${file}: navigation is [${navs.join(', ')}]`);
    if (!html.includes('Zhang Soil Hydrology Lab')) err(`${file}: lab name missing`);
    if (!html.includes('zsh-address')) err(`${file}: shared footer missing`);
  }
}

// news: homepage must show the first three paragraphs of news.md (single source of truth)
const news = readFileSync('news.md', 'utf8');
const firstYear = (news.match(/^## (\d{4})/m) || [])[1];
const homeFirst = (read('index.html').match(/<time datetime="(\d{4})-\d{2}">/) || [])[1];
if (firstYear && homeFirst !== firstYear) err(`homepage newest news year ${homeFirst} != news.md ${firstYear}`);

// publications: every article link in the built page must equal the link written in publications.md
{
  const md = readFileSync('publications.md', 'utf8');
  const wanted = [...md.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => m[1]).filter((u) => /hdl\.handle\.net|doi\.org/.test(u));
  const built = read('publications/index.html');
  if (/href="https:\/\/doi\.org\//.test(md)) err('publications.md: use https://hdl.handle.net/<DOI>, not doi.org (MyST turns doi.org links into citations and can mislink)');
  for (const u of wanted) if (!built.includes(`href="${u}"`)) err(`publications: link not rendered as written: ${u}`);
  const dups = wanted.filter((u, i) => wanted.indexOf(u) !== i);
  if (dups.length) err(`publications.md: duplicate links: ${[...new Set(dups)].join(', ')}`);
}

for (const f of ['sitemap.xml', 'robots.txt']) {
  if (!existsSync(join(OUT, f))) continue;
  const urls = [...read(f).matchAll(/https?:\/\/[^\s<"']+/g)].map((m) => m[0]);
  const bad = urls.filter((u) => !/^(https:\/\/zhang-soil-hydrology-lab\.github\.io|https?:\/\/www\.(sitemaps|robotstxt|w3)\.org)/.test(u) && !/\.w3\.org/.test(u));
  if (bad.length) err(`${f} contains non-production URLs: ${[...new Set(bad)].slice(0, 3).join(', ')}`);
}

// production assets referenced by the CSS/HTML of the MyST pages are checked by checkLinks; check key files
for (const a of ['myst-theme.css', 'favicon.ico']) if (!existsSync(join(OUT, a))) err(`missing ${a}`);

fail();
function fail() {
  if (errors.length) { console.error('validate-site: FAILED\n  - ' + errors.join('\n  - ')); process.exit(1); }
  console.log(`validate-site: OK (${Object.keys(PAGES).length} pages, navigation, links, assets, homepage news, URLs)`);
}
