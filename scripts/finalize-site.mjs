// Post-build step for the MyST pages (run after `myst build --html`):
// inlines scripts/site-header.js at the very start of <head> in every built page, so the
// light-only theme and the mobile menu are in place before the theme's scripts run.
// Idempotent. Fails the build if a page cannot be patched.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2] || '_build/html';
const MARK = '<!-- zsh-site-header -->';
const script = readFileSync(new URL('./site-header.js', import.meta.url), 'utf8').trim();
if (script.includes('</script')) { console.error('site-header.js must not contain </script'); process.exit(1); }
const snippet = `${MARK}<script>${script}</script>`;

let patched = 0;
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (name !== 'build') walk(p); continue; }
    if (!name.endsWith('.html')) continue;
    const html = readFileSync(p, 'utf8');
    if (html.includes(MARK)) continue;
    const i = html.indexOf('<head>');
    if (i < 0) { console.error(`finalize-site: no <head> in ${p}`); process.exit(1); }
    writeFileSync(p, html.slice(0, i + 6) + snippet + html.slice(i + 6));
    patched++;
  }
})(out);
if (patched === 0) { console.error('finalize-site: no pages patched'); process.exit(1); }
console.log(`finalize-site: header script added to ${patched} pages`);
