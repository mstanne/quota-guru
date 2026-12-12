// "Perché questo pronostico": 2-3 short, data-based points next to each prediction.
// Every sentence is built from a value the model or the data snapshot actually has; when a value is missing the
// point is left out. The points describe the inputs (goals, table, form), never injuries or other things the
// model does not know, and never tell the reader to bet.
import { recentForm, standingOf, type Competition, type Match } from "./footballCore";
import type { Prediction } from "./predictionsCore";
import { teamName } from "./teamDisplay.mjs";

const n1 = (x: number) => x.toFixed(1).replace(".", ",");
const n2 = (x: number) => x.toFixed(2).replace(".", ",");

/** "3V 1N 1P (10 punti)" from the last results of a team. */
function formText(c: Competition, teamId: number) {
  const f = recentForm(c, teamId, 5);
  if (f.length < 3) return null;
  const v = f.filter((x) => x.result === "V").length;
  const d = f.filter((x) => x.result === "N").length;
  const l = f.length - v - d;
  const parts = [v && `${v}V`, d && `${d}N`, l && `${l}P`].filter(Boolean).join(" ");
  return { text: `${parts} (${v * 3 + d} punti)`, points: v * 3 + d, games: f.length };
}

export function footballReasons(p: Prediction, c: Competition, m: Match): string[] {
  const home = teamName(m.homeTeam);
  const away = teamName(m.awayTeam);
  const out: string[] = [];

  // 1. expected goals: the core of the Poisson model
  const [xh, xa] = p.xg;
  const gap = xh - xa;
  out.push(
    Math.abs(gap) < 0.25
      ? `Gol attesi quasi alla pari (${home} ${n2(xh)}, ${away} ${n2(xa)}): per il modello è una partita equilibrata.`
      : `Gol attesi: ${home} ${n2(xh)}, ${away} ${n2(xa)}. Il modello vede avanti ${gap > 0 ? home : away}, in base ai gol fatti e subiti di recente.`,
  );

  // 2. the table: attack of the favourite vs defence of the other side (or positions when the pick is a draw)
  const sh = standingOf(c, m.homeTeam.id);
  const sa = standingOf(c, m.awayTeam.id);
  if (sh && sa && sh.playedGames >= 3 && sa.playedGames >= 3) {
    const favHome = p.p[0] >= p.p[2];
    const [fav, other] = favHome ? [sh, sa] : [sa, sh];
    const pg = (x: number, g: number) => n1(x / g);
    if (p.pick === "X" || Math.abs(sh.position - sa.position) <= 2) {
      out.push(
        `In classifica sono vicine: ${home} ${sh.position}ª con ${sh.points} punti, ${away} ${sa.position}ª con ${sa.points}.`,
      );
    } else {
      out.push(
        `${teamName(fav.team)} (${fav.position}ª) segna ${pg(fav.goalsFor, fav.playedGames)} gol a partita in ${c.name}; ${teamName(other.team)} (${other.position}ª) ne subisce ${pg(other.goalsAgainst, other.playedGames)}.`,
      );
    }
  } else {
    // cups and early season: total goals instead of the table
    const total = xh + xa;
    out.push(
      `Totale gol atteso ${n1(total)}: ${p.over["2.5"] >= 0.5 ? "più probabile una partita con almeno 3 gol" : "più probabile una partita con meno di 3 gol"} (Over 2,5 al ${Math.round(p.over["2.5"] * 100)}%).`,
    );
  }

  // 3. recent form in this competition
  const fh = formText(c, m.homeTeam.id);
  const fa = formText(c, m.awayTeam.id);
  if (fh && fa) out.push(`Ultime partite in ${c.name}: ${home} ${fh.text}, ${away} ${fa.text}.`);

  return out.slice(0, 3);
}

/**
 * What sets this match apart from the others of its round, from the model's own numbers: the most (or fewest) goals
 * expected, the clearest favourite, the most balanced match. One sentence or null (nothing stands out, a knockout
 * round, too few predictions). A fact only this page can state, unlike the explanations every match page shares
 * (12 December 2026, see scripts/lib/search-index.mjs).
 */
export function matchStandout(
  p: Prediction,
  c: Competition,
  m: Match,
  predictionOf: (id: number) => Prediction | undefined,
): string | null {
  if (!m.matchday || (m.stage !== "REGULAR_SEASON" && m.stage !== "LEAGUE_STAGE")) return null;
  const round = c.matches
    .filter((x) => x.matchday === m.matchday && x.stage === m.stage && x.status !== "CANCELLED")
    .map((x) => ({ x, q: x.id === m.id ? p : predictionOf(x.id) }))
    .filter((r): r is { x: Match; q: Prediction } => !!r.q);
  if (round.length < 5 || !round.some((r) => r.x.id === m.id)) return null;
  const label = m.stage === "LEAGUE_STAGE" ? `${m.matchday}ª giornata della fase campionato` : `${m.matchday}ª giornata`;
  const pc = (x: number) => `${Math.round(x * 100)}%`;
  /** True when this match alone has the highest value of `f` in the round (a shared first place says nothing). */
  const alone = (f: (q: Prediction) => number) => {
    const mine = f(p);
    return round.every((r) => r.x.id === m.id || f(r.q) < mine - 1e-9);
  };
  const total = (q: Prediction) => q.xg[0] + q.xg[1];
  const avg = round.reduce((n, r) => n + total(r.q), 0) / round.length;
  const fav = (q: Prediction) => Math.max(q.p[0], q.p[2]);
  const gap = (q: Prediction) => -Math.abs(q.p[0] - q.p[2]);
  const home = teamName(m.homeTeam);
  const away = teamName(m.awayTeam);

  if (alone(total) && total(p) - avg >= 0.3)
    return `Per il modello è la partita con più gol attesi della ${label}: ${n2(total(p))}, contro una media di ${n2(avg)}.`;
  if (alone((q) => -total(q)) && avg - total(p) >= 0.3)
    return `Per il modello è la partita con meno gol attesi della ${label}: ${n2(total(p))}, contro una media di ${n2(avg)}.`;
  if (alone(fav) && fav(p) >= 0.55) {
    const who = p.p[0] >= p.p[2] ? home : away;
    return `La favorita più netta della ${label} è ${who}, con il ${pc(fav(p))} di probabilità di vittoria.`;
  }
  if (alone(gap) && -gap(p) <= 0.08)
    return `È la partita più equilibrata della ${label}: ${home} ${pc(p.p[0])}, ${away} ${pc(p.p[2])}, pareggio ${pc(p.p[1])}.`;
  return null;
}

// ---------------------------------------------------------------------------------------------- NBA

export interface NbaReasonInput {
  home: string;
  away: string;
  /** Expected points [home, away] and favourite (0 = home). */
  pts: [number, number];
  fav: 0 | 1;
  /** Second night of a back-to-back [home, away]. */
  b2b: [number, number];
  /** Wins and games among the last games of each team, null if too few. */
  record: [{ won: number; games: number } | null, { won: number; games: number } | null];
}

export function nbaReasons(x: NbaReasonInput): string[] {
  const names = [x.home, x.away];
  const out: string[] = [];
  const margin = Math.abs(x.pts[0] - x.pts[1]);
  out.push(
    margin < 2
      ? `Punteggio atteso quasi pari (${Math.round(x.pts[0])}-${Math.round(x.pts[1])}): il modello non vede una favorita netta.`
      : `Punteggio atteso ${Math.round(x.pts[0])}-${Math.round(x.pts[1])}: ${names[x.fav]} avanti di ${n1(margin)} punti, in base a punti segnati e concessi di recente.`,
  );
  const [rh, ra] = x.record;
  if (rh && ra)
    out.push(
      `Bilancio nelle ultime partite: ${x.home} ${rh.won}-${rh.games - rh.won}, ${x.away} ${ra.won}-${ra.games - ra.won}.`,
    );
  const tired = names.filter((_, i) => x.b2b[i]);
  if (tired.length)
    out.push(
      `${tired.join(" e ")} ${tired.length > 1 ? "giocano" : "gioca"} la seconda partita in due giorni: il modello toglie qualche punto.`,
    );
  else out.push(`${x.home} gioca in casa: il modello aggiunge il fattore campo medio della NBA.`);
  return out.slice(0, 3);
}
