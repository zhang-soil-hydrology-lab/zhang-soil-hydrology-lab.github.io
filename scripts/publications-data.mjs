// Parses publications.md (the only place publications are maintained) into records.
// Used by seo-postprocess.mjs (ScholarlyArticle JSON-LD) and validate-site.mjs.
// Only the journal-article group is returned; each entry must follow the documented format:
//   - **Title**  \n  Author · Author · **Zhang, X.**  \n  *Journal* volume, pages · year · [View article](https://hdl.handle.net/<DOI>)
export function parsePublications(md) {
  const text = md.replace(/\r\n/g, '\n');
  const start = text.indexOf('## Peer-Reviewed Journal Articles');
  if (start < 0) throw new Error('publications.md: "## Peer-Reviewed Journal Articles" heading not found');
  const nextH2 = text.indexOf('\n## ', start + 5);
  const section = text.slice(start, nextH2 < 0 ? undefined : nextH2);
  const out = [];
  const re = /^- \*\*(.+?)\*\*[ \t]*\n[ \t]+(.+?)[ \t]*\n[ \t]+(.+?)[ \t]*(?:\n|$)/gm;
  const clean = (t) => t.replace(/\\([\\`*_{}[\]()#+\-.!&])/g, '$1').replace(/\*+/g, '').trim();
  for (const m of section.matchAll(re)) {
    const authors = m[2].split(' · ').map((a) => ({ name: a.replace(/\*\*/g, '').trim(), pi: /\*\*Zhang, X\.\*\*/.test(a) })).filter((a) => a.name);
    const journal = (m[3].match(/^\*([^*]+)\*/) || [])[1];
    const year = (m[3].match(/ · ((?:19|20)\d{2})(?: · |\s*$)/) || [])[1];
    const link = (m[3].match(/\]\((https?:\/\/[^)\s]+)\)/) || [])[1];
    const doi = link && /hdl\.handle\.net\/(10\.[^\s)]+)/.exec(link)?.[1];
    if (!journal || !year || !authors.length) throw new Error(`publications.md: cannot parse entry "${m[1].slice(0, 60)}"`);
    out.push({ title: clean(m[1]), authors, journal: clean(journal), year, url: link || null, doi: doi || null, inPress: /\(In Press\)/i.test(m[3]) });
  }
  return out;
}
export function countJournalBullets(md) {
  const text = md.replace(/\r\n/g, '\n');
  const start = text.indexOf('## Peer-Reviewed Journal Articles');
  const nextH2 = text.indexOf('\n## ', start + 5);
  return (text.slice(start, nextH2 < 0 ? undefined : nextH2).match(/^- \*\*/gm) || []).length;
}
