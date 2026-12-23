// Final build step: SEO metadata, JSON-LD, analytics script and sitemap for all seven built pages.
// Runs after the Home V3 overlay and the Lab News sync (see scripts/build-site.mjs).
// Everything is written into the static HTML, so crawlers see it without running JavaScript.
// Usage: node scripts/seo-postprocess.mjs [outDir]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as S from './seo-data.mjs';

const OUT = process.argv[2] || '_build/html';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const fail = (m) => { console.error(`seo-postprocess: ${m}`); process.exit(1); };

// ---------- analytics script (inlined once per page) ----------
const analytics = readFileSync(new URL('./site-analytics.js', import.meta.url), 'utf8').trim();
if (analytics.includes('</script')) fail('site-analytics.js must not contain </script');
const analyticsTag = `<!-- zsh-site-analytics --><script>${analytics.replace('__GA_ID__', S.GA_ID)}</script>`;

const guardSrc = readFileSync(new URL('./site-seo-guard.js', import.meta.url), 'utf8').trim();
if (guardSrc.includes('</script')) fail('site-seo-guard.js must not contain </script');
const guardTag = (page) => `<!-- zsh-seo-guard --><script>${guardSrc.replace('__SEO__', JSON.stringify({ title: page.title, description: page.description, image: S.url(S.SOCIAL_IMAGE.path) }).replace(/</g, '\\u003c'))}</script>`;

// ---------- JSON-LD ----------
const id = (frag) => `${S.SITE_URL}/#${frag}`;
const labNode = () => ({
  '@type': 'ResearchOrganization', '@id': id('lab'), name: S.SITE_NAME, url: S.url('/'),
  description: S.PAGES[0].description,
  logo: { '@type': 'ImageObject', '@id': id('logo'), url: S.url(S.LOGO_PATH), contentUrl: S.url(S.LOGO_PATH), caption: 'Zhang Soil Hydrology Lab Root X logo' },
  parentOrganization: { '@id': id('department') },
  address: { '@type': 'PostalAddress', addressLocality: 'Knoxville', addressRegion: 'Tennessee', addressCountry: 'US' },
  knowsAbout: S.EXPERTISE,
});
const departmentNodes = () => [
  { '@type': 'Organization', '@id': id('department'), name: S.DEPARTMENT, parentOrganization: { '@id': id('university') } },
  { '@type': 'CollegeOrUniversity', '@id': id('university'), name: S.UNIVERSITY.name, url: S.UNIVERSITY.url },
];
const personNode = () => ({
  '@type': 'Person', '@id': id('xi-zhang'), name: S.PERSON.name, jobTitle: S.PERSON.jobTitle, url: S.PERSON.profile,
  worksFor: { '@id': id('department') }, affiliation: { '@id': id('lab') },
  knowsAbout: S.EXPERTISE, sameAs: [S.PERSON.profile, S.PERSON.scholar, S.PERSON.x],
});

function graph(page) {
  const pageUrl = S.url(page.path);
  const nodes = [];
  if (page.key === 'home') nodes.push({ '@type': 'WebSite', '@id': id('website'), url: S.url('/'), name: S.SITE_NAME, inLanguage: 'en', publisher: { '@id': id('lab') } }, labNode(), ...departmentNodes());
  if (page.key === 'people') nodes.push(labNode(), ...departmentNodes(), personNode());
  const web = { '@type': page.type, '@id': `${pageUrl}#webpage`, url: pageUrl, name: page.title, description: page.description, inLanguage: 'en',
    isPartOf: { '@id': id('website') }, primaryImageOfPage: { '@type': 'ImageObject', url: S.url(S.SOCIAL_IMAGE.path) } };
  if (page.key === 'home') web.about = { '@id': id('lab') };
  if (page.key === 'people') { web.mainEntity = { '@id': id('xi-zhang') }; web.about = { '@id': id('xi-zhang') }; }
  if (page.key !== 'home') {
    web.breadcrumb = { '@id': `${pageUrl}#breadcrumb` };
    nodes.push(web, { '@type': 'BreadcrumbList', '@id': `${pageUrl}#breadcrumb`, itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: S.url('/') },
      { '@type': 'ListItem', position: 2, name: page.label, item: pageUrl }] });
  } else nodes.push(web);
  return { '@context': 'https://schema.org', '@graph': nodes };
}

// ---------- head metadata ----------
function setMeta(head, attr, key, value) {            // update in place if present, else append
  const re = new RegExp(`<meta ${attr}="${key}" content="[^"]*"\\s*/?>`);
  const tag = `<meta ${attr}="${key}" content="${esc(value)}"/>`;
  return re.test(head) ? head.replace(re, tag) : { append: tag, head };
}

function patch(page) {
  const p = join(OUT, page.file);
  if (!existsSync(p)) fail(`missing ${p}`);
  let html = readFileSync(p, 'utf8');
  if (html.includes('<!-- zsh-seo -->')) return;       // idempotent
  const headEnd = html.indexOf('</head>');
  if (headEnd < 0) fail(`${p}: no </head>`);
  let head = html.slice(0, headEnd), rest = html.slice(headEnd);
  const append = [];
  const want = (attr, key, value) => { const r = setMeta(head, attr, key, value); if (typeof r === 'string') head = r; else append.push(r.append); };

  if (!/<title>[^<]*<\/title>/.test(head)) fail(`${p}: no <title>`);
  head = head.replace(/<title>[^<]*<\/title>/, `<title>${esc(page.title)}</title>`);
  want('name', 'description', page.description);
  const pageUrl = S.url(page.path), img = S.url(S.SOCIAL_IMAGE.path);
  append.push(`<link rel="canonical" href="${pageUrl}"/>`);
  want('property', 'og:title', page.title); want('property', 'og:description', page.description);
  want('property', 'og:image', img);
  append.push(
    `<meta property="og:type" content="website"/>`, `<meta property="og:url" content="${pageUrl}"/>`,
    `<meta property="og:site_name" content="${esc(S.SITE_NAME)}"/>`, `<meta property="og:locale" content="en_US"/>`,
    `<meta property="og:image:secure_url" content="${img}"/>`, `<meta property="og:image:type" content="${S.SOCIAL_IMAGE.type}"/>`,
    `<meta property="og:image:width" content="${S.SOCIAL_IMAGE.width}"/>`, `<meta property="og:image:height" content="${S.SOCIAL_IMAGE.height}"/>`,
    `<meta property="og:image:alt" content="${esc(S.SOCIAL_IMAGE.alt)}"/>`,
    `<meta name="twitter:card" content="summary_large_image"/>`, `<meta name="twitter:title" content="${esc(page.title)}"/>`,
    `<meta name="twitter:description" content="${esc(page.description)}"/>`, `<meta name="twitter:image" content="${img}"/>`,
    `<meta name="twitter:image:alt" content="${esc(S.SOCIAL_IMAGE.alt)}"/>`);
  // drop duplicate twitter/og tags that the theme may have added (keep the first og:image only)
  head = head.replace(/<meta (?:name="twitter:[^"]*"|property="og:(?:image:[a-z_]+|type|url|site_name|locale)") content="[^"]*"\s*\/?>/g, '');
  const ld = JSON.stringify(graph(page)).replace(/</g, '\\u003c');
  html = head + '<!-- zsh-seo -->' + append.join('') + `<script type="application/ld+json">${ld}</script>` +
    (page.key === 'home' ? '' : guardTag(page)) + (S.ANALYTICS_ENABLED ? analyticsTag : '') + rest;
  writeFileSync(p, html);
}

// ---------- sitemap ----------
function lastmod(page) {                                // last commit date of the page's source files; omitted if unknown
  try {
    const d = page.sources.map((f) => execFileSync('git', ['log', '-1', '--format=%cs', '--', f], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()).filter(Boolean).sort().pop();
    return /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : null;
  } catch { return null; }
}
function sitemap() {
  const rows = S.PAGES.map((pg) => { const d = lastmod(pg); return `  <url>\n    <loc>${S.url(pg.path)}</loc>${d ? `\n    <lastmod>${d}</lastmod>` : ''}\n  </url>`; });
  const xsl = existsSync(join(OUT, 'sitemap_style.xsl')) ? `<?xml-stylesheet type="text/xsl" href="${S.url('/sitemap_style.xsl')}" ?>\n` : '';
  writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n${xsl}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`);
  writeFileSync(join(OUT, 'robots.txt'), `# https://www.robotstxt.org/robotstxt.html\n\nUser-agent: *\nAllow: /\n\nSitemap: ${S.url('/sitemap.xml')}\n`);
}

for (const pg of S.PAGES) patch(pg);
sitemap();
console.log(`seo-postprocess: metadata, JSON-LD${S.ANALYTICS_ENABLED ? ', analytics' : ''} added to ${S.PAGES.length} pages; sitemap.xml and robots.txt written`);
