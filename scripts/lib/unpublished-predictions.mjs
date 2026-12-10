// Finished match pages kept in the SEO archive (scripts/prerender.mjs) that still show a prediction never published
// before kick-off: until 27 October 2026 the site had no archive of published predictions, and the match pages of
// finished matches showed a recalculation made afterwards as "il pronostico prima della partita". Those pages now
// show no prediction at all (same rule as CalcioMatchPage and BasketGamePage); the stored HTML of the ones no longer
// in the data is cleaned here when it is published again.
import fs from "node:fs";
import path from "node:path";

/** Ids, paths and first kick-off of the published predictions (archive of scripts/archive-predictions.mjs). */
export function readPublished(archiveDir) {
  const sports = {};
  for (const sport of ["calcio", "nba"]) {
    const dir = path.join(archiveDir, sport);
    const s = { ids: new Set(), paths: new Set(), first: null };
    let files = [];
    try {
      files = fs.readdirSync(dir).filter((f) => /^\d{4}-\d{2}\.json$/.test(f));
    } catch {
      // no archive (local build without the private data): nothing is cleaned
    }
    for (const f of files) {
      let month;
      try {
        month = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      } catch {
        continue;
      }
      for (const [id, e] of Object.entries(month ?? {})) {
        s.ids.add(String(id));
        if (e?.path) s.paths.add(e.path);
        const day = (e?.kickoff ?? "").slice(0, 10);
        if (day && (!s.first || day < s.first)) s.first = day;
      }
    }
    sports[sport] = s;
  }
  return sports;
}

/** true: the stored page of `meta` is a finished match from before the archive with no published prediction. */
export function needsCleaning(meta, published) {
  const p = meta?.path ?? "";
  const sport = p.startsWith("/calcio/") ? "calcio" : p.startsWith("/basket/nba/") ? "nba" : null;
  const day = p.match(/-(\d{4}-\d{2}-\d{2})$/)?.[1];
  const s = sport && published[sport];
  if (!s?.first || !day || day >= s.first) return false;
  const id = meta.key?.match(/^(?:calcio|nba):(\d+)$/)?.[1];
  return !(id && s.ids.has(id)) && !s.paths.has(p);
}

/** Removes the <section> whose aria-labelledby is `id` (nested sections included). */
function removeSection(html, id) {
  const open = html.search(new RegExp(`<section[^>]*aria-labelledby="${id}"`));
  if (open < 0) return html;
  const tag = /<(\/?)section\b[^>]*>/g;
  tag.lastIndex = open;
  let depth = 0;
  for (let m; (m = tag.exec(html)); ) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(0, open) + html.slice(tag.lastIndex);
  }
  return html;
}

/** Stored page and metadata without the prediction (summary box, panel, qualification chances, nav link, card). */
export function cleanStoredPage(html, meta) {
  let out = html;
  for (const id of ["in-breve", "pronostico", "passaggio-turno"]) out = removeSection(out, id);
  // link to the removed panel in the section menu
  out = out.replace(/<a href="#pronostico"[^>]*>[\s\S]*?<\/a>/g, "");
  // summary under the score: the result only
  out = out.replace(
    /(<p data-summary=""[^>]*>[^<]*?\)\.)\s*Prima (?:del calcio d(?:&#x27;|')inizio|della palla a due)[^<]*(<\/p>)/,
    "$1$2",
  );
  const nba = meta.path.startsWith("/basket/");
  // NBA lists of the same day: their ✓/✗ badges called "pubblicato" a recalculated estimate (BasketGameRow, fixed)
  if (nba) out = out.replaceAll("Pronostico pubblicato: ", "Pronostico ricalcolato: ");
  const fix = (s) => s?.replace(": risultato e pronostico (", nba ? ": risultato e statistiche (" : ": risultato e tabellino (");
  out = out.replace(/(<h1[^>]*>)([^<]*)(<\/h1>)/, (all, a, text, b) => a + fix(text) + b);
  const { card, ...rest } = meta;
  const cleanMeta = rest.article ? { ...rest, article: { ...rest.article, headline: fix(rest.article.headline) } } : rest;
  return { html: out, meta: cleanMeta };
}
