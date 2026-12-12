// Sentences that only one player page can have: where the player stands among the players of the same role in his
// league this season, and how his season compares with the last one. Built from the numbers already on the page
// (scripts/derive-players.mjs), shown at the top of the page and used in its description.
//
// Why: measured on the live site (12 December 2026), with names and numbers masked, 94% of the text of a player page
// was the same on every player page. A table of numbers is data, not text: these sentences say what the numbers mean
// for this player, and they exist only when there is something notable to say (no filler sentence for everybody).
//
// Pure functions, no file access: tested by scripts/lib/player-insights.test.mjs.

/** Peer groups smaller than this are not ranked (a "3rd of 5" says nothing). */
const MIN_GROUP = 8;
/** Peers: players with at least this share of the minutes of the most used player of the role in the league. */
const MIN_SHARE = 0.4;
/** Floor of the minutes threshold (start of the season). */
const MIN_FLOOR = 270;
/** A rank is notable within the top max(3, 10%) of the group. */
const TOP_SHARE = 0.1;
/** Sentences of comparison with the previous season need this many minutes in each season. */
const SEASON_MIN = 900;

const per90 = (v, min) => (min > 0 && Number.isFinite(v) ? (v * 90) / min : null);
const n2 = (x) => x.toFixed(2).replace(".", ",");
const n1 = (x) => x.toFixed(1).replace(".", ",");

/** Metrics by role: key, label, value of a player (null = not available), format, higher is better. */
const M = {
  goals: { label: "gol ogni 90'", v: (p) => per90(p.goals, p.min), f: n2 },
  ga: { label: "gol più assist ogni 90'", v: (p) => per90((p.goals ?? 0) + (p.assists ?? 0), p.min), f: n2 },
  assists: { label: "assist ogni 90'", v: (p) => per90(p.assists, p.min), f: n2 },
  shotsOn: { label: "tiri in porta ogni 90'", v: (p) => per90(p.detail?.shotsOn, p.min), f: n2 },
  keyPasses: { label: "passaggi chiave ogni 90'", v: (p) => per90(p.detail?.keyPasses, p.min), f: n2 },
  passes: { label: "passaggi ogni 90'", v: (p) => per90(p.detail?.passes, p.min), f: n1 },
  dribbles: { label: "dribbling riusciti ogni 90'", v: (p) => per90(p.detail?.dribblesOk, p.min), f: n2 },
  tackles: { label: "contrasti ogni 90'", v: (p) => per90(p.detail?.tackles, p.min), f: n2 },
  interceptions: { label: "intercetti ogni 90'", v: (p) => per90(p.detail?.interceptions, p.min), f: n2 },
  duels: {
    label: "duelli vinti",
    v: (p) => (p.detail?.duels >= 30 ? p.detail.duelsWon / p.detail.duels : null),
    f: (x) => `${Math.round(x * 100)}%`,
  },
  saves: { label: "parate ogni 90'", v: (p) => per90(p.detail?.saves, p.min), f: n2 },
  conceded: { label: "gol subiti ogni 90'", v: (p) => per90(p.detail?.conceded, p.min), f: n2, low: true },
  rating: { label: "voto medio", v: (p) => (Number.isFinite(p.rating) && p.rating > 0 ? p.rating : null), f: n2 },
};
const ROLE_METRICS = {
  Attaccante: ["goals", "ga", "shotsOn", "dribbles", "keyPasses", "rating"],
  Centrocampista: ["keyPasses", "assists", "ga", "dribbles", "tackles", "interceptions", "passes", "rating"],
  Difensore: ["tackles", "interceptions", "duels", "passes", "ga", "rating"],
  Portiere: ["saves", "conceded", "rating"],
};
const ROLE_PLURAL = { Attaccante: "attaccanti", Centrocampista: "centrocampisti", Difensore: "difensori", Portiere: "portieri" };

/** Rank of `value` in `values` (1 = best; ties share the better rank). */
function rankOf(value, values, low) {
  return 1 + values.filter((x) => (low ? x < value : x > value)).length;
}

/** "3°" for a rank; "il migliore" style wording is avoided so the sentence reads the same for every rank. */
const ord = (r) => `${r}°`;

function joinIt(parts) {
  return parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

/**
 * players: [{ id, league: { slug, name }, position, min, goals, assists, rating, detail,
 *             prev?: { label, team, min, goals, assists, rating } }]
 * (current season totals with the club, all competitions). Returns Map id → string[] (0 to 2 sentences).
 */
export function playerInsights(players) {
  const out = new Map();
  // peer groups: league × role
  const groups = new Map();
  for (const p of players) {
    if (!p.league || !ROLE_METRICS[p.position] || !(p.min > 0)) continue;
    const k = `${p.league.slug}|${p.position}`;
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  for (const list of groups.values()) {
    const top = Math.max(...list.map((p) => p.min));
    const threshold = Math.max(MIN_FLOOR, Math.round((top * MIN_SHARE) / 10) * 10);
    const peers = list.filter((p) => p.min >= threshold);
    if (peers.length < MIN_GROUP) continue;
    const cut = Math.max(3, Math.ceil(peers.length * TOP_SHARE));
    const role = peers[0].position;
    const columns = ROLE_METRICS[role].map((k) => {
      const m = M[k];
      const values = peers.map((p) => m.v(p)).filter((x) => x != null);
      return { k, m, values };
    });
    for (const p of peers) {
      const notable = [];
      for (const { k, m, values } of columns) {
        const v = m.v(p);
        // a metric counts only where most of the group has it (detail can be missing for some players)
        if (v == null || values.length < MIN_GROUP || values.length < peers.length * 0.7) continue;
        if (!m.low && v <= 0) continue;
        const r = rankOf(v, values, m.low);
        // shared with many (same rating as half the league) is not a distinction: ties count against the cut
        const tied = values.filter((x) => x === v).length;
        if (r + tied - 1 <= cut) notable.push({ k, r, of: values.length, text: `${ord(r)} per ${m.label} (${m.f(v)})` });
      }
      // "gol più assist" repeats "gol" or "assist" when both are notable: keep the better one
      const has = new Set(notable.map((x) => x.k));
      const pick = notable
        .filter((x) => !(x.k === "ga" && (has.has("goals") || has.has("assists"))))
        .sort((a, b) => a.r / a.of - b.r / b.of)
        .slice(0, 3);
      if (pick.length)
        out.set(p.id, [
          `Tra i ${peers.length} ${ROLE_PLURAL[role]} dei club di ${p.league.name} con almeno ${threshold} minuti in stagione è ${joinIt(pick.map((x) => x.text))}.`,
        ]);
    }
  }
  // comparison with the previous season
  for (const p of players) {
    const s = seasonChange(p);
    if (s) out.set(p.id, [...(out.get(p.id) ?? []), s]);
  }
  return out;
}

/** One sentence when the season is clearly different from the previous one (goals+assists per 90 or rating). */
export function seasonChange(p) {
  const q = p.prev;
  if (!q || !(p.min >= SEASON_MIN) || !(q.min >= SEASON_MIN)) return null;
  // the club of last season, in brackets when it is another one (no article to guess: "(Udinese)")
  const where = q.team && q.team !== p.teamName ? ` (${q.team})` : "";
  const now = per90((p.goals ?? 0) + (p.assists ?? 0), p.min);
  const then = per90((q.goals ?? 0) + (q.assists ?? 0), q.min);
  const attacking = p.position === "Attaccante" || p.position === "Centrocampista";
  if (attacking && now != null && then != null && Math.abs(now - then) >= 0.15 && Math.max(now, then) >= 0.3) {
    return `Rispetto al ${q.label}${where} partecipa a ${now > then ? "più" : "meno"} gol: ${n2(now)} tra gol e assist ogni 90' contro ${n2(then)}.`;
  }
  if (Number.isFinite(p.rating) && Number.isFinite(q.rating) && p.rating > 0 && q.rating > 0 && Math.abs(p.rating - q.rating) >= 0.25) {
    return `Il voto medio è ${p.rating > q.rating ? "salito" : "sceso"} rispetto al ${q.label}${where}: ${n2(p.rating)} contro ${n2(q.rating)}.`;
  }
  return null;
}
