// NBA "Perché questo pronostico" points: joins the prediction with the recent results in the snapshot.
import { nbaGames, nbaRecentRecord, type BasketGame } from "./basket";
import { basketPredictionFor, type BasketPrediction } from "./basketPredict";
import { nbaReasons } from "./predictionReasons";
import { romeDay } from "./footballCore";

export function nbaReasonsFor(g: BasketGame, p: BasketPrediction): string[] {
  const standout = nbaStandout(g, p);
  return [
    ...(standout ? [standout] : []),
    ...nbaReasons({
      home: g.home.shortName ?? g.home.name,
      away: g.away.shortName ?? g.away.name,
      pts: p.pts,
      fav: p.fav,
      b2b: p.b2b,
      record: [nbaRecentRecord(g.home.id, g.utcDate), nbaRecentRecord(g.away.id, g.utcDate)],
    }),
  ];
}

/** The American evening of a game (games start between 18:00 and 05:00 Italian time): its day 12 hours earlier. */
const nightOf = (iso: string) => romeDay(new Date(Date.parse(iso) - 12 * 3600e3).toISOString());

/**
 * What sets this game apart from the others of the same NBA night, from the model's numbers: most or fewest points
 * expected, clearest favourite, most balanced game. One sentence or null. A fact only this page can state
 * (12 December 2026, see scripts/lib/search-index.mjs).
 */
export function nbaStandout(g: BasketGame, p: BasketPrediction, games: BasketGame[] = nbaGames, predictionOf = basketPredictionFor): string | null {
  const night = nightOf(g.utcDate);
  const list = games
    .filter((x) => nightOf(x.utcDate) === night)
    .map((x) => ({ x, q: x.id === g.id ? p : predictionOf(x.id) }))
    .filter((r): r is { x: BasketGame; q: BasketPrediction } => !!r.q);
  if (list.length < 4 || !list.some((r) => r.x.id === g.id)) return null;
  const alone = (f: (q: BasketPrediction) => number) => list.every((r) => r.x.id === g.id || f(r.q) < f(p) - 1e-9);
  const avg = list.reduce((n, r) => n + r.q.total, 0) / list.length;
  const of = `delle ${list.length} partite NBA della stessa notte`;
  const pc = (x: number) => `${Math.round(x * 100)}%`;
  const names = [g.home.shortName ?? g.home.name, g.away.shortName ?? g.away.name];
  if (alone((q) => q.total) && p.total - avg >= 6)
    return `È la partita con più punti attesi ${of}: ${Math.round(p.total)}, contro una media di ${Math.round(avg)}.`;
  if (alone((q) => -q.total) && avg - p.total >= 6)
    return `È la partita con meno punti attesi ${of}: ${Math.round(p.total)}, contro una media di ${Math.round(avg)}.`;
  if (alone((q) => Math.max(...q.p)) && Math.max(...p.p) >= 0.7)
    return `Tra le favorite ${of} la più netta è ${names[p.fav]}, con il ${pc(p.p[p.fav])} di probabilità di vittoria.`;
  if (alone((q) => -Math.abs(q.p[0] - q.p[1])) && Math.abs(p.p[0] - p.p[1]) <= 0.08)
    return `È la partita più equilibrata ${of}: ${names[0]} ${pc(p.p[0])}, ${names[1]} ${pc(p.p[1])}.`;
  return null;
}
