// Checks the built site in _build/html. Exit code 1 (with a list of problems) if anything is wrong.
// Usage: node scripts/validate-site.mjs [dir]
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import * as S from './seo-data.mjs';
import { parsePublications, countJournalBullets } from './publications-data.mjs';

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
    if (html.includes('class="myst-top-nav')) err('index.html still contains the MyST header (old homepage)');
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

// ---------- SEO, social sharing, structured data and analytics (see scripts/seo-data.mjs) ----------
{
  const count = (h, re) => (h.match(re) || []).length;
  const attr = (h, re) => (h.match(re) || [])[1];
  const titles = new Set(), descs = new Set(), canon = new Set();
  const jpegSize = (file) => {                       // width/height of a baseline or progressive JPEG
    const b = readFileSync(file); let i = 2;
    while (i < b.length) { if (b[i] !== 0xff) return null; const m = b[i + 1], len = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
      i += 2 + len; }
    return null;
  };
  const img = join(OUT, S.SOCIAL_IMAGE.path);
  if (!existsSync(img)) err(`social sharing image missing: ${S.SOCIAL_IMAGE.path}`);
  else { const d = jpegSize(img); if (!d || d.w !== S.SOCIAL_IMAGE.width || d.h !== S.SOCIAL_IMAGE.height) err(`social image must be ${S.SOCIAL_IMAGE.width}x${S.SOCIAL_IMAGE.height}, found ${d && d.w}x${d && d.h}`); }
  if (!existsSync(join(OUT, S.LOGO_PATH))) err(`logo missing: ${S.LOGO_PATH}`);

  for (const pg of S.PAGES) {
    const html = read(pg.file), head = html.split('</head>')[0], f = pg.file, url = S.url(pg.path);
    if (count(head, /<title>/g) !== 1 || attr(head, /<title>([^<]*)<\/title>/) !== pg.title.replace(/&/g, '&amp;')) err(`${f}: <title> must be exactly "${pg.title}"`);
    if (count(head, /<meta name="description"/g) !== 1 || !head.includes(`<meta name="description" content="${pg.description}"`)) err(`${f}: meta description missing, duplicated or different`);
    titles.add(pg.title); descs.add(pg.description);
    const cl = head.match(/<link rel="canonical" href="([^"]+)"/g) || [];
    if (cl.length !== 1 || !cl[0].includes(`href="${url}"`)) err(`${f}: expected exactly one canonical ${url}`); canon.add(url);
    if (!/<html lang="en"/.test(html)) err(`${f}: <html lang="en"> missing`);
    if (!/<meta name="viewport"/.test(head)) err(`${f}: viewport meta missing`);
    if (/noindex|nofollow/i.test(head.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, ''))) err(`${f}: contains a noindex/nofollow directive`);
    if (count(html, /<h1[ >]/g) < 1) err(`${f}: no <h1>`);
    for (const [k, v] of [['og:title', pg.title], ['og:description', pg.description], ['og:type', 'website'], ['og:url', url], ['og:site_name', S.SITE_NAME],
      ['og:image', S.url(S.SOCIAL_IMAGE.path)], ['og:image:alt', S.SOCIAL_IMAGE.alt], ['og:image:width', String(S.SOCIAL_IMAGE.width)], ['og:image:height', String(S.SOCIAL_IMAGE.height)]]) {
      const m = head.match(new RegExp(`<meta property="${k}" content="([^"]*)"`, 'g')) || [];
      if (m.length !== 1 || !m[0].includes(`content="${v.replace(/&/g, '&amp;')}"`)) err(`${f}: ${k} must appear once with the approved value`);
    }
    for (const [k, v] of [['twitter:card', 'summary_large_image'], ['twitter:title', pg.title], ['twitter:description', pg.description], ['twitter:image', S.url(S.SOCIAL_IMAGE.path)]]) {
      const m = head.match(new RegExp(`<meta name="${k}" content="([^"]*)"`, 'g')) || [];
      if (m.length !== 1 || !m[0].includes(`content="${v.replace(/&/g, '&amp;')}"`)) err(`${f}: ${k} must appear once with the approved value`);
    }
    if (/localhost|pre\.render|127\.0\.0\.1/.test(head.replace(/<script[\s\S]*?<\/script>/g, ''))) err(`${f}: head metadata contains a local or placeholder URL`);
    // JSON-LD
    const lds = [...head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    if (lds.length !== 1) err(`${f}: expected one JSON-LD block, found ${lds.length}`);
    else try {
      const g = JSON.parse(lds[0][1])['@graph'], ids = g.map((n) => n['@id']);
      if (new Set(ids).size !== ids.length) err(`${f}: duplicate @id in JSON-LD`);
      if (!g.some((n) => n['@type'] === pg.type && n.url === url)) err(`${f}: JSON-LD ${pg.type} for ${url} missing`);
      if (!JSON.stringify(g).includes(S.SITE_URL)) err(`${f}: JSON-LD has no absolute ids`);
      if (pg.key === 'home' && !['WebSite', 'ResearchOrganization'].every((t) => g.some((n) => n['@type'] === t))) err('home: JSON-LD needs WebSite and ResearchOrganization');
      if (pg.key === 'people' && !g.some((n) => n['@type'] === 'Person' && n.name === S.PERSON.name)) err('people: JSON-LD Person missing');
      if (pg.key !== 'home' && !g.some((n) => n['@type'] === 'BreadcrumbList')) err(`${f}: BreadcrumbList missing`);
    } catch (e) { err(`${f}: JSON-LD is not valid JSON (${e.message})`); }
    // Search Console verification: exactly once, on the homepage only
    const gsc = count(html, /<meta name="google-site-verification"/g);
    if (pg.key === 'home') { if (gsc !== 1 || !head.includes(S.GSC_TAG)) err('home: the Google Search Console verification tag must be present exactly once, unchanged'); }
    else if (gsc !== 0) err(`${f}: unexpected Search Console tag`);
    // analytics: exactly one inline installation of the configured measurement ID; no static tag-manager loaders
    const inst = count(html, /<!-- zsh-site-analytics -->/g);
    if (S.ANALYTICS_ENABLED && inst !== 1) err(`${f}: expected exactly one analytics installation, found ${inst}`);
    if (!S.ANALYTICS_ENABLED && inst !== 0) err(`${f}: analytics must be absent when ANALYTICS_ENABLED is false`);
    if (inst) { const ids = new Set(html.match(/G-[A-Z0-9]{6,}/g) || []); if (ids.size !== 1 || !ids.has(S.GA_ID)) err(`${f}: measurement ID must be only ${S.GA_ID}`); }
    if (/GTM-[A-Z0-9]+|<script[^>]+googletagmanager\.com/.test(html)) err(`${f}: static Google Tag Manager/gtag script found (the consent script must be the only loader)`);
    if (/gtag\(['"]config['"]/.test(html.replace(/<script>[\s\S]*?zsh-site-analytics[\s\S]*?<\/script>/, '')) && count(html, /gtag\('config'/g) > 1) err(`${f}: more than one gtag config`);
  }
  if (titles.size !== S.PAGES.length) err('page titles are not unique');
  if (descs.size !== S.PAGES.length) err('page descriptions are not unique');
  if (canon.size !== S.PAGES.length) err('canonical URLs are not unique');

  // sitemap: exactly the seven canonical URLs
  const sm = read('sitemap.xml'), locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (locs.join('|') !== S.PAGES.map((p) => S.url(p.path)).join('|')) err(`sitemap.xml must list exactly the seven canonical URLs (found: ${locs.join(', ')})`);
  for (const m of sm.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)) if (!/^\d{4}-\d{2}-\d{2}$/.test(m[1])) err(`sitemap.xml: invalid lastmod ${m[1]}`);
  const rb = read('robots.txt');
  if (!new RegExp(`^Sitemap: ${S.url('/sitemap.xml').replace(/[.]/g, '\\.')}\\s*$`, 'm').test(rb)) err('robots.txt: Sitemap line missing or wrong');
  if (/^Disallow:\s*\/\s*$/m.test(rb) || !/^Allow: \/\s*$/m.test(rb)) err('robots.txt must allow crawling of the site');
}


// ---------- Phase 2: metadata quality, images, internal links, publications structured data ----------
{
  const strip = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
  const decode = (t) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, ' ');
  for (const pg of S.PAGES) {
    if (pg.title.length > 65) err(`${pg.file}: title is ${pg.title.length} characters (limit 65)`);
    if (pg.description.length < 70 || pg.description.length > 165) err(`${pg.file}: description is ${pg.description.length} characters (70-165)`);
    const html = read(pg.file), body = html.split('</head>')[1] || '';
    for (const m of body.matchAll(/<img\b[^>]*>/g)) {
      if (!/\balt="/.test(m[0])) err(`${pg.file}: image without alt attribute: ${(m[0].match(/src="([^"]*)"/) || [])[1]}`);
      if (/\balt="[^"]{140,}"/.test(m[0])) err(`${pg.file}: alt text longer than 140 characters`);
    }
    if (pg.key !== 'home') {
      for (const m of body.matchAll(/href="(\/(?:index\.html|research|people|publications|teaching|news|join-us))(?:#[^"]*)?"/g)) err(`${pg.file}: internal link ${m[1]} should point to the canonical URL (trailing slash / site root)`);
      if (!html.includes('<!-- zsh-seo-guard -->')) err(`${pg.file}: metadata guard missing`);
    } else {
      if (!/<img class="layer"[^>]*fetchpriority="high"/.test(html)) err('home: hero image must keep fetchpriority="high" (it is the largest contentful paint element)');
      if (/<img class="layer"[^>]*loading="lazy"/.test(html)) err('home: hero image must not be lazy-loaded');
    }
  }
  for (const f of ['fonts/inter-lab-normal.woff2', 'fonts/inter-lab-italic.woff2', 'home-assets/valley-1400.webp']) if (!existsSync(join(OUT, f))) err(`missing ${f}`);

  // every journal article of publications.md is crawlable HTML text and in the structured data
  const md = readFileSync('publications.md', 'utf8'), recs = parsePublications(md);
  if (recs.length !== countJournalBullets(md)) err(`publications.md: parsed ${recs.length} journal articles but found ${countJournalBullets(md)} entries`);
  const pubHtml = read('publications/index.html'), text = decode(strip(pubHtml));
  const ld = JSON.parse(pubHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const list = ld.find((n) => n['@type'] === 'ItemList');
  if (!list || list.itemListElement.length !== recs.length) err(`publications: JSON-LD must list ${recs.length} ScholarlyArticle items`);
  const seen = new Set();
  for (const r of recs) {
    const key = r.title.toLowerCase(); if (seen.has(key)) err(`publications.md: duplicate title "${r.title}"`); seen.add(key);
    if (!text.includes(r.title.replace(/\s+/g, ' '))) err(`publications: title not present as text in the page: "${r.title.slice(0, 70)}"`);
    if (r.doi && !pubHtml.includes(`href="${r.url}"`)) err(`publications: link missing for ${r.doi}`);
  }
}


// Redundant visible page headings (People, Teaching, News, Join Us) must stay visually hidden; the stylesheet rule must not depend on nav hrefs.
{
  const cssHref = (read('people/index.html').match(/(\/(?:build|_public)\/custom-[0-9a-f]+\.css)/) || [])[1];
  const css = cssHref ? readFileSync(join(OUT, cssHref.slice(1)), 'utf8') : '';
  if (!/\.myst-fm-block[^{]*\{[^}]*clip:\s*rect\(0/.test(css) || !css.includes('.zsn-archive')) err('custom.css: the visually-hidden rule for the People/Teaching/News/Join Us page headings is missing');
  for (const f of ['people', 'teaching', 'news', 'join-us']) if (!/<h1\b/.test(read(f + '/index.html'))) err(`${f}: semantic h1 missing (it must stay in the document, visually hidden)`);
}

// Footer back-to-top links: one per page, shown from html[data-zsh-page] (not from nav hrefs), each a same-page anchor.
{
  const labels = { research: 'Research', people: 'People', publications: 'Publications', teaching: 'Teaching', news: 'News', 'join-us': 'Join Us' };
  const cssHref = (read('people/index.html').match(/(\/(?:build|_public)\/custom-[0-9a-f]+\.css)/) || [])[1];
  const css = cssHref ? readFileSync(join(OUT, cssHref.slice(1)), 'utf8') : '';
  for (const [key, label] of Object.entries(labels)) {
    const html = read(`${key}/index.html`);
    if (!html.includes(`<html lang="en" data-zsh-page="${key}"`)) err(`${key}: <html data-zsh-page="${key}"> missing (footer back-to-top link)`);
    if (!css.includes(`html[data-zsh-page="${key}"] .zsh-address .zsh-top-${key}`)) err(`custom.css: rule showing the ${label} back-to-top link is missing`);
    const m = html.match(new RegExp(`class="zsh-top-${key}"[\\s\\S]*?<a [^>]*href="([^"]*)"[^>]*>${label} ↑`));
    if (!m) err(`${key}: footer link "${label} ↑" missing`); else if (m[1] !== '#') err(`${key}: footer link "${label} ↑" must be a same-page anchor (href="#"), found ${m[1]}`);
  }
  for (const g of ['.5rem', '.75rem', '1rem']) if (!css.includes(`footer.article-grid { column-gap: ${g}; }`)) err(`custom.css: footer column-gap ${g} (must mirror the theme's article grid gap so the footer aligns with Research/Publications content) is missing`);
  if (/body:has\(\.myst-top-nav-item[^{]*zsh-top/.test(css)) err('custom.css: footer back-to-top visibility must not depend on navigation hrefs');
}

// Publications navigation links must not open MyST cross-reference hover previews (guard in site-header.js); PI Chinese name.
{
  const pub = read('publications/index.html');
  if (!/zsh-journal, \.zsh-top\) a/.test(pub)) err('hover-preview guard must also cover footer back-to-top links (.zsh-top)');
  if (!pub.includes("t.closest(JUMP)") && !pub.includes('inJump(e.target)')) err('publications: hover-preview guard for .zsh-jump/.zsh-journal links (site-header.js) missing');
  if (!read('people/index.html').includes('Xi Zhang (张曦)')) err('people: PI heading "Xi Zhang (张曦)" missing');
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
