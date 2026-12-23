// Complete production build of the website (the same command runs locally and in GitHub Actions):
//   1. myst build --html                       -> _build/html   (the six MyST pages + site shell)
//   2. finalize-site.mjs                       -> shared header script inlined in every MyST page
//   3. overlay Home_V3/web onto the output     -> the approved Home V3 document becomes index.html
//   4. sync-home-news.mjs                      -> homepage Lab News = first 3 items of news.md
//   5. static/ (social sharing image)          -> copied to the site root
//   6. seo-postprocess.mjs                      -> titles, descriptions, canonical, Open Graph, JSON-LD, analytics, sitemap.xml, robots.txt
// Usage: node scripts/build-site.mjs        (SITE_URL=https://... to change the production URL)
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const OUT = '_build/html';
const SITE_URL = (process.env.SITE_URL || 'https://zhang-soil-hydrology-lab.github.io').replace(/\/$/, '');

function run(cmd, args) {
  console.log(`\n$ ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' && cmd !== process.execPath });
  if (r.status !== 0) { console.error(`build-site: step failed: ${cmd} ${args.join(' ')}`); process.exit(r.status || 1); }
}
const node = (...args) => run(process.execPath, args);

if (!existsSync('Home_V3/web/index.html')) { console.error('build-site: Home_V3/web/index.html is missing'); process.exit(1); }

rmSync(OUT, { recursive: true, force: true });                 // always build from scratch
run('npx', ['--no-install', 'myst', 'build', '--html']);
node('scripts/finalize-site.mjs', OUT);
cpSync('Home_V3/web', OUT, { recursive: true });                // home document + home-assets/
node('scripts/sync-home-news.mjs', 'news.md', `${OUT}/index.html`, '3');

for (const f of ['sitemap.xml', 'robots.txt']) {
  const p = `${OUT}/${f}`;
  if (!existsSync(p)) { console.warn(`build-site: warning: ${p} not found, URL rewrite skipped`); continue; }
  writeFileSync(p, readFileSync(p, 'utf8').replace(/http:\/\/(?:localhost(?::\d+)?|pre\.render)/g, SITE_URL));
}
if (existsSync('static')) cpSync('static', OUT, { recursive: true });
node('scripts/seo-postprocess.mjs', OUT);
console.log(`\nbuild-site: done -> ${OUT}`);
