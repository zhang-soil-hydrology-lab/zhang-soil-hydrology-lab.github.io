// Build-time sync of the homepage "Lab News" with the News page.
//
// Source of truth: news.md (year "## 2027" > month "### January" > one paragraph per item,
// newest first). The first N items in file order are written into the generated homepage,
// between the LAB-NEWS markers, in the homepage's own markup. Links and bold are dropped
// (the homepage items are plain text), italics (journal names) are kept.
//
// Usage: node scripts/sync-home-news.mjs <news.md> <built index.html> [count=3]
// Any problem exits non-zero so the build fails instead of showing stale news.
import { readFileSync, writeFileSync } from 'node:fs';

const [newsPath, htmlPath, countArg] = process.argv.slice(2);
const COUNT = Number(countArg || 3);
const fail = (msg) => { console.error(`sync-home-news: ERROR: ${msg}`); process.exit(1); };
if (!newsPath || !htmlPath) fail('usage: sync-home-news.mjs <news.md> <index.html> [count]');

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function parseNews(text) {
  const items = [];
  let year = null, month = null, para = [];
  const flush = () => {
    if (para.length) {
      if (!year || !month) fail('news paragraph found outside a year/month heading');
      items.push({ year, month, text: para.join(' ').trim() });
    }
    para = [];
  };
  let inFront = false;
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && line.trim() === '---') { inFront = true; continue; }
    if (inFront) { if (line.trim() === '---') inFront = false; continue; }
    let m;
    if ((m = line.match(/^##\s+(\d{4})\s*$/))) { flush(); year = Number(m[1]); month = null; continue; }
    if ((m = line.match(/^###\s+(\w+)\s*$/))) {
      flush();
      const idx = MONTHS.indexOf(m[1]);
      if (idx < 0) fail(`unknown month heading "${m[1]}"`);
      month = idx + 1; continue;
    }
    // fence lines (:::), directive options (:class: x), blank lines and other headings end a paragraph
    if (/^\s*:{3,}/.test(line) || /^\s*:[\w-]+:/.test(line) || /^\s*$/.test(line) || /^\s*#/.test(line)) { flush(); continue; }
    if (month) para.push(line.trim());
  }
  flush();
  return items;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Markdown inline -> homepage HTML: keep *italic*, drop links and **bold**.
function inline(md) {
  let s = md;
  s = s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');      // links -> visible text
  s = s.replace(/\*\*([^*]+)\*\*/g, '$1');              // bold -> plain
  const parts = s.split(/(\*[^*]+\*)/g);
  return parts.map((p) => (/^\*[^*]+\*$/.test(p) ? `<i>${esc(p.slice(1, -1))}</i>` : esc(p))).join('');
}

const items = parseNews(readFileSync(newsPath, 'utf8'));
if (items.length < COUNT) fail(`found ${items.length} news items in ${newsPath}, need ${COUNT}`);

const stories = items.slice(0, COUNT).map(({ year, month, text }) => {
  const body = inline(text);
  if (!body.trim()) fail('empty news item');
  const mm = String(month).padStart(2, '0');
  return `<div class="story"><time datetime="${year}-${mm}">${MONTHS[month - 1].slice(0, 3)} ${year}</time><span>${body}</span></div>`;
});

const html = readFileSync(htmlPath, 'utf8');
const BEGIN = '<!-- LAB-NEWS:BEGIN -->', END = '<!-- LAB-NEWS:END -->';
const a = html.indexOf(BEGIN), b = html.indexOf(END);
if (a < 0 || b < a) fail(`LAB-NEWS markers not found in ${htmlPath}`);
writeFileSync(htmlPath, html.slice(0, a + BEGIN.length) + '\n' + stories.join('\n') + '\n' + html.slice(b));
console.log(`sync-home-news: wrote ${COUNT} items from ${newsPath}`);
stories.forEach((s) => console.log('  ' + s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()));
