// Football types and pure helpers (URLs, formatting, standings maths).
// No data import here, so components that only format matches do not pull the full snapshot into their JS chunk.

import { isOverdue } from "./eventTiming.mjs";
import { sportsEvent, videoObject, type EventVenue } from "./schema";
import { pickHit, pickLabel, pickProbability, type Prediction } from "./predictionsCore";
import type { OgCard } from "../routes";
import type { FootballDetails } from "./matchDetails";
import { playerName } from "./playerNames.mjs";
import { isCalendarSeason, isInfoLeague } from "./competitionKinds";
import { dateFormat } from "./intl";
import { teamName } from "./teamDisplay.mjs";

export interface Team {
  id: number;
  name: string;
  shortName: string;
  tla: string;
  /** Club logo from the API-Football CDN (null if not available). */
  crest?: string | null;
}
export interface Score {
  home: number | null;
  away: number | null;
}
export type MatchStatus =
  | "SCHEDULED"
  | "TIMED"
  | "IN_PLAY"
  | "PAUSED"
  | "FINISHED"
  | "SUSPENDED"
  | "POSTPONED"
  | "CANCELLED"
  | "AWARDED"
  /** Set by the site, not by the API: past its expected end but not yet marked as finished by the source. */
  | "RESULT_PENDING";
export interface Match {
  id: number;
  /** API-Football fixture id (live data service, scripts/fetch-football.mjs). */
  apiId?: number;
  utcDate: string;
  status: MatchStatus;
  matchday: number | null;
  stage: string | null;
  group: string | null;
  homeTeam: Team;
  awayTeam: Team;
  score: {
    winner: "HOME_TEAM" | "AWAY_TEAM" | "DRAW" | null;
    fullTime: Score;
    halfTime: Score;
    /** Only for matches that did not end after 90 minutes. */
    duration?: "EXTRA_TIME" | "PENALTY_SHOOTOUT";
    regularTime?: Score | null;
    extraTime?: Score | null;
    penalties?: Score | null;
  };
  referee: string | null;
  /** Minute of play at the last update, for matches under way (IN_PLAY): 67, or 45 with `elapsedExtra` 2. */
  elapsed?: number;
  elapsedExtra?: number;
  /** Goals and cards: from the match details (scripts/fetch-match-details.mjs). */
  goals?: MatchGoal[];
  cards?: MatchCard[];
  /** Official line-ups (about an hour before kick-off), then events and statistics while the match is played
   *  (scripts/fetch-live-scores.mjs, every 15 minutes). Same format as the full details. */
  live?: Omit<FootballDetails, "fixture">;
  /** Injured and suspended players of the matches of the next days (scripts/fetch-football.mjs). */
  injuries?: { home: Unavailable[]; away: Unavailable[] };
}
export interface Unavailable {
  /** API-Football id (player page); missing in data saved before it was kept */
  id?: number | null;
  name: string;
  /** true = in doubt, false = out */
  doubtful: boolean;
  /** In Italian: "squalifica", "infortunio al ginocchio", … */
  reason: string;
}
export interface MatchGoal {
  minute: number;
  injuryTime: number | null;
  type: "REGULAR" | "OWN" | "PENALTY";
  /** Team credited with the goal. */
  team: number;
  scorer: string | null;
  assist: string | null;
  /** API-Football ids (player pages), when the data has them */
  scorerId?: number | null;
  assistId?: number | null;
}
export interface MatchCard {
  minute: number;
  team: number;
  player: string | null;
  playerId?: number | null;
  card: "YELLOW" | "YELLOW_RED" | "RED";
}
export interface StandingRow {
  position: number;
  team: Team;
  playedGames: number;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
}
export interface Competition {
  code: string;
  slug: string;
  name: string;
  area: string | null;
  season: { startDate: string; endDate: string; currentMatchday: number | null } | null;
  matches: Match[];
  standings: { stage: string; group: string | null; table: StandingRow[] }[];
  /** Competition of national teams (separate prediction model and track record). */
  national?: boolean;
  /** National cup or super cup (scripts/lib/leagues.mjs): knockout rounds, chance of going through. */
  cup?: "national" | "super";
  /** Lower division shown only for information: standings, clubs and matches, no predictions. */
  info?: boolean;
  /** Top scorers, assists and cards of the season (API-Football, refreshed daily). */
  leaders?: Leaders;
}
export interface LeaderRow {
  id: number | null;
  name: string;
  first: string | null;
  last: string | null;
  nationality: string | null;
  team: { id: number; shortName: string; crest: string | null } | null;
  apps: number;
  min: number;
  goals: number;
  assists: number;
  pen: number;
  yellow: number;
  red: number;
}
export interface Leaders {
  updatedAt: string;
  scorers: LeaderRow[];
  assists: LeaderRow[];
  yellow: LeaderRow[];
  red: LeaderRow[];
}
export interface HeadToHead {
  numberOfMatches: number;
  totalGoals: number;
  matches: {
    id: number;
    utcDate: string;
    competition: string;
    homeTeam: Team;
    awayTeam: Team;
    score: { fullTime: Score };
  }[];
}

// ---------- URLs ----------
export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " e ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const TZ = "Europe/Rome";
/** Calendar day of the match in Italian time, e.g. "2026-10-18". */
export const romeDay = (iso: string) => dateFormat("sv-SE", { timeZone: TZ }).format(new Date(iso));

/** Stable slug per match, e.g. "inter-juventus-2026-10-18" (the dated page: permanent archive of one match).
 *  Built from the source's short names and never changed, so published URLs keep working. */
export function matchSlug(m: Match) {
  return `${slugify(m.homeTeam.shortName)}-${slugify(m.awayTeam.shortName)}-${romeDay(m.utcDate)}`;
}

/**
 * One slug per club for the evergreen URLs, written the way Italians search for it ("pronostico siviglia
 * barcellona", not "sevilla-fc-barca"). Every club not listed uses its short name. Add a line when a new club's
 * short name makes a poor slug; never change a line already published (it would change live URLs).
 */
export const TEAM_SLUGS: Record<string, string> = {
  // Serie A
  "Como 1907": "como",
  "Venezia FC": "venezia",
  // LaLiga
  "Barça": "barcellona",
  Atleti: "atletico-madrid",
  Athletic: "athletic-bilbao",
  "Sevilla FC": "siviglia",
  Celta: "celta-vigo",
  Santander: "racing-santander",
  // Bundesliga
  Bayern: "bayern-monaco",
  Dortmund: "borussia-dortmund",
  "M'gladbach": "borussia-monchengladbach",
  "1. FC Köln": "colonia",
  Bremen: "werder-brema",
  Frankfurt: "eintracht-francoforte",
  HSV: "amburgo",
  Mainz: "magonza",
  "SC Paderborn": "paderborn",
  // Premier League e Championship
  "Man City": "manchester-city",
  "Man United": "manchester-united",
  "Brighton Hove": "brighton",
  Nottingham: "nottingham-forest",
  Newcastle: "newcastle",
  "Preston NE": "preston",
  "Sheffield Utd": "sheffield-united",
  QPR: "queens-park-rangers",
  // Ligue 1
  PSG: "psg",
  "Olympique Lyon": "lione",
  Marseille: "marsiglia",
  Nice: "nizza",
  "RC Lens": "lens",
  "Stade Rennais": "rennes",
  "Angers SCO": "angers",
  // Portogallo e Olanda
  "SL Benfica": "benfica",
  "Sporting CP": "sporting-lisbona",
  "CD Nacional": "nacional",
  "Acad. Viseu": "academico-viseu",
  "Vitória SC": "vitoria-guimaraes",
  AZ: "az-alkmaar",
  // coppe europee
  Shaktar: "shakhtar-donetsk",
  "Sl. Bratislava": "slovan-bratislava",
  "PAE AEK": "aek-atene",
  "Slavia Praha": "slavia-praga",
  "Sabah FK": "sabah",
  // Brasileirão
  Mineiro: "atletico-mineiro",
  Paranaense: "athletico-paranaense",
};
/** Slug of a club in the evergreen URLs (see TEAM_SLUGS). */
export const teamSlug = (t: Pick<Team, "shortName">) => TEAM_SLUGS[t.shortName] ?? slugify(t.shortName);

/** Slug of a fixture without the date, home team first, e.g. "inter-juventus" (the evergreen event page). */
export function pairSlug(m: Pick<Match, "homeTeam" | "awayTeam">) {
  return `${teamSlug(m.homeTeam)}-${teamSlug(m.awayTeam)}`;
}
/** Minimal competition info needed to build URLs and labels. */
export type CompetitionRef = Pick<Competition, "code" | "slug" | "name">;

// URL schema (README, "Schema degli URL"):
//   /pronostici/<lega>                         hub of a competition (calendar, predictions)
//   /pronostici/<lega>/giornata-<n>            one round (league phase of the cups: fase-campionato-giornata-<n>)
//   /pronostici/<lega>/<casa>-<trasferta>      evergreen event page: always the next meeting of that fixture
//   /calcio/<lega>/<casa>-<trasferta>-<data>   one match, kept forever as the archive of its prediction
//   /calcio/<lega>/classifica, /risultati      standings and results stay under /calcio
//   /calcio/<lega>                             hub of a lower division shown only for information (no predictions)
export const PRONOSTICI = "/pronostici";
export const competitionPath = (c: Pick<CompetitionRef, "slug">) =>
  isInfoLeague(c.slug) ? `/calcio/${c.slug}` : `${PRONOSTICI}/${c.slug}`;
export const standingsPath = (c: CompetitionRef) => `/calcio/${c.slug}/classifica`;
/** Top scorers, assists and cards of a competition (src/components/stats/LeadersPage.tsx). */
export const leadersPath = (c: Pick<CompetitionRef, "slug">) => `/calcio/${c.slug}/marcatori`;
/** Corners and cards of every team of a competition (src/components/stats/CornersCardsPage.tsx). */
export const cornersCardsPath = (c: Pick<CompetitionRef, "slug">) => `/calcio/${c.slug}/statistiche-corner-cartellini`;
/** Under/Over and Goal statistics of every team of a competition (src/components/stats/GoalStatsPage.tsx). */
export const goalStatsPath = (c: Pick<CompetitionRef, "slug">) => `/calcio/${c.slug}/statistiche-under-over`;
/** "2026/27", or "2026" for calendar-year seasons (Brazil, and national-team competitions within one year). */
export function seasonName(c: Pick<Competition, "code" | "season"> & { national?: boolean }) {
  const y = Number(c.season?.startDate?.slice(0, 4));
  if (!y) return "";
  if (c.national) {
    const end = Number(c.season?.endDate?.slice(0, 4)) || y;
    return end === y ? String(y) : `${y}/${String(end).slice(2)}`;
  }
  return isCalendarSeason(c.code) ? String(y) : `${y}/${String(y + 1).slice(2)}`;
}
export const matchPath = (c: CompetitionRef, m: Match) => `/calcio/${c.slug}/${matchSlug(m)}`;
export const eventPath = (c: Pick<CompetitionRef, "slug">, m: Pick<Match, "homeTeam" | "awayTeam">) =>
  `${PRONOSTICI}/${c.slug}/${pairSlug(m)}`;

/** Slug of a round page: "giornata-12", or "fase-campionato-giornata-3" for the league phase of the cups. */
export const matchdaySlug = (d: { n: number; stage?: string | null }) =>
  d.stage === "LEAGUE_STAGE" ? `fase-campionato-giornata-${d.n}` : `giornata-${d.n}`;
/** Round number from a round slug, null if the slug is not a round. */
export function parseMatchdaySlug(slug?: string): { n: number; leaguePhase: boolean } | null {
  const m = slug?.match(/^(fase-campionato-)?giornata-(\d{1,3})$/);
  return m ? { n: Number(m[2]), leaguePhase: !!m[1] } : null;
}

// ---------- evergreen event pages ----------
// A fixture (home team, away team, competition) has one evergreen URL. It shows the next meeting that is not
// finished; once every meeting in the data is finished the page "rests" (last result, history, reverse fixture)
// and the dated page of the match becomes the canonical one.
const isClosed = (m: Pick<Match, "status">) =>
  m.status === "FINISHED" || m.status === "AWARDED" || m.status === "CANCELLED";

const pairCache = new WeakMap<Competition, Map<string, Match[]>>();
/** Meetings of one fixture in a competition (cancelled ones excluded), oldest first. */
export function pairMatches(c: Competition, slug: string): Match[] {
  let byPair = pairCache.get(c);
  if (!byPair) {
    byPair = new Map();
    for (const m of [...c.matches].sort((a, b) => a.utcDate.localeCompare(b.utcDate))) {
      if (m.status === "CANCELLED") continue;
      const k = pairSlug(m);
      byPair.set(k, [...(byPair.get(k) ?? []), m]);
    }
    pairCache.set(c, byPair);
  }
  return byPair.get(slug) ?? [];
}
/** The meeting the evergreen page shows: the first one not finished, undefined when the page is resting. */
export const nextOfPair = (list: Match[]) => list.find((m) => !isClosed(m));

/** True when `m` is the meeting shown by its evergreen page (its canonical URL is then the evergreen one). */
export function isOnEventPage(c: CompetitionRef | Competition, m: Match) {
  if (isClosed(m)) return false;
  if (isInfoLeague(c.slug)) return false; // lower divisions (no predictions) have no evergreen event pages
  // without the whole competition (home page extract) the first open meeting in sight is assumed to be the next
  if (!("matches" in c)) return true;
  return nextOfPair(pairMatches(c, pairSlug(m)))?.id === m.id;
}
/** Where a link to a match points: the evergreen page while it shows the match, else the dated archive page. */
export const matchHref = (c: CompetitionRef | Competition, m: Match) =>
  isOnEventPage(c, m) ? eventPath(c, m) : matchPath(c, m);
/** Canonical path of a dated match page. */
export const matchCanonical = matchHref;

// ---------- status & formatting ----------
export const isFinished = (m: Match) => m.status === "FINISHED" || m.status === "AWARDED";
export const isUpcoming = (m: Match) => m.status === "SCHEDULED" || m.status === "TIMED";
export const isLive = (m: Match) => m.status === "IN_PLAY" || m.status === "PAUSED";
/** Played (by the clock) but the source has not published the final result yet. */
/** Round page, e.g. /pronostici/serie-a/giornata-12 (league phases only, see src/lib/matchdays.ts). */
export const matchdayPath = (c: Pick<CompetitionRef, "slug">, d: { n: number; stage?: string | null }) =>
  `${PRONOSTICI}/${c.slug}/${matchdaySlug(d)}`;
/** Stages whose matchdays get their own page. */
export const isMatchdayStage = (m: Pick<Match, "stage" | "matchday">) =>
  !!m.matchday && (m.stage === "REGULAR_SEASON" || m.stage === "LEAGUE_STAGE");
export const isResultPending = (m: Match) => m.status === "RESULT_PENDING";

/**
 * Reference time of this build (vite.config.ts), the same for pre-rendered pages and the browser: compiled into the
 * pre-render, read from <meta name="qg-build-time"> of the page in the browser (so the code does not change at every
 * build), the current time elsewhere.
 */
export const referenceTime = (() => {
  if (typeof __BUILD_TIME__ === "string") return Date.parse(__BUILD_TIME__);
  if (typeof document !== "undefined") {
    const t = Date.parse(document.querySelector<HTMLMetaElement>('meta[name="qg-build-time"]')?.content ?? "");
    if (Number.isFinite(t)) return t;
  }
  return Date.now();
})();

/**
 * The source is not live and sometimes leaves a match "scheduled" or "in play" long after it ended.
 * Past its expected end (src/lib/eventTiming.mjs) such a match becomes RESULT_PENDING: it leaves
 * "Prossime", is listed with the results and shows "Risultato in arrivo" instead of a time or "In corso".
 */
export function settleMatch<M extends Pick<Match, "status" | "utcDate">>(m: M, refMs = referenceTime): M {
  const open = m.status === "SCHEDULED" || m.status === "TIMED" || m.status === "IN_PLAY" || m.status === "PAUSED";
  return open && isOverdue(m.utcDate, "football", refMs) ? { ...m, status: "RESULT_PENDING" } : m;
}

const STATUS_LABEL: Record<MatchStatus, string> = {
  SCHEDULED: "Da programmare",
  TIMED: "In programma",
  IN_PLAY: "In corso",
  PAUSED: "Intervallo",
  FINISHED: "Finita",
  SUSPENDED: "Sospesa",
  POSTPONED: "Rinviata",
  CANCELLED: "Annullata",
  AWARDED: "A tavolino",
  RESULT_PENDING: "Risultato in arrivo",
};
export const statusLabel = (m: Match) => STATUS_LABEL[m.status] ?? m.status;
/** "67'" or "45+2'" for a match under way with a known minute (at the last update), else null. */
export const liveMinute = (m: Match) =>
  m.status === "IN_PLAY" && m.elapsed != null ? `${m.elapsed}${m.elapsedExtra ? `+${m.elapsedExtra}` : ""}'` : null;

export const formatTime = (iso: string) =>
  dateFormat("it-IT", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
export const formatDay = (iso: string) =>
  dateFormat("it-IT", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(
    new Date(iso),
  );
/** "17 ottobre" (page titles). */
export const formatDayMonth = (iso: string) =>
  dateFormat("it-IT", { timeZone: TZ, day: "numeric", month: "long" }).format(new Date(iso));
/** "17 ottobre 2026" (headings of match pages). */
export const formatLongDate = (iso: string) =>
  dateFormat("it-IT", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
export const formatShortDate = (iso: string) =>
  dateFormat("it-IT", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(
    new Date(iso),
  );
export const formatUpdated = (iso: string) =>
  dateFormat("it-IT", {
    timeZone: TZ,
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

export function roundLabel(m: Match) {
  if (m.stage === "REGULAR_SEASON" && m.matchday) return `${m.matchday}ª giornata`;
  if (m.stage === "LEAGUE_STAGE" && m.matchday) return `Fase campionato · ${m.matchday}ª giornata`;
  const stages: Record<string, string> = {
    PLAYOFFS: "Playoff",
    QUALIFICATION: "Turni preliminari",
    ROUND_1: "Primo turno",
    ROUND_2: "Secondo turno",
    ROUND_3: "Terzo turno",
    ROUND_4: "Quarto turno",
    LAST_512: "Primo turno",
    LAST_256: "Turno eliminatorio",
    LAST_128: "Sessantaquattresimi di finale",
    LAST_64: "Trentaduesimi di finale",
    LAST_32: "Sedicesimi di finale",
    LAST_16: "Ottavi di finale",
    QUARTER_FINALS: "Quarti di finale",
    SEMI_FINALS: "Semifinali",
    FINAL: "Finale",
    GROUP_STAGE: "Fase a gironi",
  };
  return (m.stage && stages[m.stage]) || (m.matchday ? `${m.matchday}ª giornata` : "");
}

// ---------- standings helpers ----------
export const mainTable = (c: Competition) => c.standings[0]?.table ?? [];
/** Every row of every group (competitions in groups: Nations League, qualifiers of the national teams). */
export const allTableRows = (c: Competition) => c.standings.flatMap((g) => g.table);
/** The table (the group, when there are groups) a team is in. */
export const tableOf = (c: Competition, teamId: number) =>
  c.standings.find((g) => g.table.some((r) => r.team.id === teamId))?.table ?? [];
export const standingOf = (c: Competition, teamId: number) => allTableRows(c).find((r) => r.team.id === teamId);

/** Last results (most recent first) of a team in the snapshot: "V" | "N" | "P". */
export function recentForm(c: Competition, teamId: number, limit = 5) {
  return c.matches
    .filter((m) => isFinished(m) && (m.homeTeam.id === teamId || m.awayTeam.id === teamId))
    .sort((a, b) => b.utcDate.localeCompare(a.utcDate))
    .slice(0, limit)
    .map((m) => {
      if (m.score.winner === "DRAW") return { result: "N" as const, match: m };
      const home = m.homeTeam.id === teamId;
      const won = (m.score.winner === "HOME_TEAM") === home;
      return { result: (won ? "V" : "P") as "V" | "P", match: m };
    });
}

// ---------- SEO metadata for generated pages ----------
export function competitionMeta(c: Competition) {
  if (c.info)
    return {
      path: competitionPath(c),
      title: `${c.name} ${seasonName(c)}: classifica, calendario e risultati`.replace("  ", " "),
      description: `Classifica, calendario, orari e risultati di ${c.name}${c.area ? ` (${c.area})` : ""}, aggiornati durante le partite, con le squadre e i marcatori. Campionato seguito per informazione: niente pronostici.`,
    };
  return {
    path: competitionPath(c),
    title: `Pronostici ${c.name}: calendario e risultati`,
    description: `Pronostici con le probabilità 1X2, calendario, orari e risultati delle partite di ${c.name}${c.area ? ` (${c.area})` : ""}, con risultati e classifica aggiornati durante le partite.`,
  };
}
/** `league`: Under/Over counts of the whole season (src/lib/goalStats.mjs), for the description. */
export function goalStatsMeta(c: Competition, league?: { n: number; gf: number; over: number[]; btts: number }) {
  const season = seasonName(c);
  const pc = (k: number) => (league?.n ? Math.round((k / league.n) * 100) : 0);
  return {
    path: goalStatsPath(c),
    title: `Statistiche Under/Over ${c.name}${season ? ` ${season}` : ""}: Over 2,5 e Goal squadra per squadra`,
    description: league?.n
      ? `Percentuali Over 1,5, Over 2,5, Over 3,5 e Goal/No Goal di ogni squadra di ${c.name}, in casa e in trasferta. Finora il ${pc(league.over[1])}% delle partite è finito Over 2,5 e nel ${pc(league.btts)}% hanno segnato entrambe le squadre (${league.n} partite).`
      : `Percentuali Over 1,5, Over 2,5, Over 3,5 e Goal/No Goal di ogni squadra di ${c.name}, in casa e in trasferta.`,
  };
}
export function leadersMeta(c: Competition) {
  const season = seasonName(c);
  const top = c.leaders?.scorers?.[0];
  const topName = top ? playerName(top) : null;
  return {
    path: leadersPath(c),
    title: `Classifica marcatori ${c.name}${season ? ` ${season}` : ""}: gol, assist e cartellini`,
    description:
      `Classifica marcatori di ${c.name}${season ? ` ${season}` : ""} aggiornata ogni giorno` +
      (top && topName ? `: in testa ${topName} (${top.team ? teamName(top.team) : ""}) con ${top.goals} gol.` : ".") +
      " Classifiche assist, ammonizioni ed espulsioni, con presenze e minuti giocati.",
  };
}
/** `league`: totals of the season (corners, cards over `n` matches), for the description. */
export function cornersCardsMeta(c: Competition, league?: { n: number; cf: number; ca: number; yf: number; ya: number; rf: number; ra: number }) {
  const season = seasonName(c);
  const d = (v: number) => v.toFixed(1).replace(".", ",");
  return {
    path: cornersCardsPath(c),
    title: `Statistiche corner e cartellini ${c.name}${season ? ` ${season}` : ""}: medie squadra per squadra`,
    description: league?.n
      ? `Calci d'angolo e cartellini di ogni squadra di ${c.name}: medie a partita, fatti e subiti, e quante partite superano le soglie più comuni. In media ${d((league.cf + league.ca) / league.n)} corner e ${d((league.yf + league.ya + league.rf + league.ra) / league.n)} cartellini a partita (${league.n} partite).`
      : `Calci d'angolo e cartellini di ogni squadra di ${c.name}: medie a partita, fatti e subiti, e quante partite superano le soglie più comuni.`,
  };
}
/** One-sentence state of a league table ("Dopo 9 giornate guida l'Inter con 22 punti, 2 in più della Lazio"),
 * used in the description and at the top of the standings page. Null for multi-group tables or before kick-off. */
export function standingsSummary(c: Competition) {
  if (c.standings.length !== 1) return null;
  const t = mainTable(c);
  const [a, b] = t;
  const played = Math.max(0, ...t.map((r) => r.playedGames));
  if (!a || !b || played === 0) return null;
  const gap = a.points - b.points;
  const lead =
    gap === 0
      ? `${teamName(a.team)} e ${teamName(b.team)} sono in testa a pari punti (${a.points})`
      : `${teamName(a.team)} è prima con ${a.points} punti, ${gap} in più di ${teamName(b.team)}`;
  return { played, leader: a, second: b, text: `Dopo ${played} ${played === 1 ? "giornata" : "giornate"}, ${lead}` };
}

/** `outlook`: sentence of the end-of-season projection (src/lib/seasonOutlook.ts outlookSentence), when there is one. */
export function standingsMeta(c: Competition, outlook: string | null = null) {
  const season = seasonName(c);
  const sum = standingsSummary(c);
  return {
    path: standingsPath(c),
    title: `Classifica ${c.name}${season ? ` ${season}` : ""} aggiornata oggi: punti e ${outlook ? "proiezione" : "forma"}`,
    description: sum
      ? outlook
        ? `Classifica ${c.name} aggiornata dopo ogni partita. ${sum.text}. ${outlook}. ${
            ["CL", "EL", "ECL"].includes(c.code) ? "Probabilità di ottavi, playoff, quarti e finale." : "Punti attesi a fine stagione, forma e prossima giornata."
          }`
        : `Classifica ${c.name} aggiornata dopo ogni partita. ${sum.text}. Forma delle ultime 5, gol fatti e subiti, risultati dell'ultima giornata e partite della prossima.`
      : `Classifica aggiornata di ${c.name}, rivista dopo ogni partita mentre si gioca: punti, forma delle ultime 5, vittorie, pareggi, sconfitte e differenza reti.`,
  };
}
/** Social image of a match page (src/routes.ts OgCard); null without a prediction to show. */
export function footballCard(c: CompetitionRef, m: Match, p: Prediction | undefined): OgCard | null {
  if (!p) return null;
  const home = teamName(m.homeTeam);
  const away = teamName(m.awayTeam);
  const ft = m.score.fullTime;
  const done = isFinished(m) && ft.home !== null && ft.away !== null;
  const round = roundLabel(m);
  const day = formatDay(m.utcDate);
  return {
    competition: round ? `${c.name} · ${round}` : c.name,
    when: `${day.charAt(0).toUpperCase()}${day.slice(1)} · ${formatTime(m.utcDate)}`,
    home,
    away,
    probs: [
      { label: `1 · ${home}`, p: p.p[0] },
      { label: "X · Pareggio", p: p.p[1] },
      { label: `2 · ${away}`, p: p.p[2] },
    ],
    pick: { label: pickLabel(p, home, away), p: pickProbability(p) },
    result: done ? { home: ft.home!, away: ft.away!, hit: pickHit(p, ft.home!, ft.away!) } : null,
  };
}

/** Visible H1 of a match page: "Pronostico Juventus – Inter (22 novembre 2026)" / "Juventus – Inter 2-1: …". */
/** `predictions`: false for the lower divisions shown only for information (no prediction on their pages).
 *  `published`: false for a finished match with no prediction published before kick-off (none is shown). */
export function matchHeadline(m: Match, predictions = true, published = true) {
  const teams = `${teamName(m.homeTeam)} – ${teamName(m.awayTeam)}`;
  const date = formatLongDate(m.utcDate);
  if (!predictions || (isFinished(m) && !published))
    return isFinished(m)
      ? `${teams} ${m.score.fullTime.home}-${m.score.fullTime.away}: risultato e tabellino (${date})`
      : `${teams}: orario, classifica e precedenti (${date})`;
  return isFinished(m)
    ? `${teams} ${m.score.fullTime.home}-${m.score.fullTime.away}: risultato e pronostico (${date})`
    : `Pronostico ${teams} (${date})`;
}

/** `predicted`: the model has a prediction for this match (title and description mention it only then). */
/** What a finished match page shows besides the score, in the order used by titles and descriptions. */
function finishedContents(m: Match, details?: FootballDetails | null, video?: unknown) {
  const out: string[] = [];
  if (video) out.push("highlights");
  if (details?.lineups?.home && details?.lineups?.away) out.push("formazioni");
  if (m.goals?.length || details?.timeline?.some((e) => e.type === "goal")) out.push("marcatori");
  if (details && Object.keys(details.stats?.home ?? {}).length) out.push("statistiche");
  return out;
}
/** Official line-ups published (quick updates) / injured or suspended players known, for titles and descriptions. */
const hasLineups = (m: Match) => !!(m.live?.lineups?.home && m.live?.lineups?.away);
const hasInjuries = (m: Match) => (m.injuries?.home.length ?? 0) + (m.injuries?.away.length ?? 0) > 0;

const listIt = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;

export function matchMeta(
  c: Competition,
  m: Match,
  predicted = false,
  video?: { video: string; title: string; published: string },
  venue?: EventVenue | null,
  details?: FootballDetails | null,
  /** the page shows a prediction (published before kick-off once the match has started): headline wording */
  shown = predicted,
) {
  const teams = `${teamName(m.homeTeam)} – ${teamName(m.awayTeam)}`;
  const when = `${formatDay(m.utcDate)} ore ${formatTime(m.utcDate)}`;
  const path = matchPath(c, m);
  // while the evergreen page shows this match, it is the canonical URL (the dated page is its future archive)
  const canonical = matchCanonical(c, m);
  const ft = m.score.fullTime;
  const contents = isFinished(m) ? finishedContents(m, details, video) : [];
  const description = isFinished(m)
    ? `Risultato finale di ${teams} (${c.name}), giocata ${when}${contents.length ? `: ${listIt(contents)}` : ""}.`
    : isLive(m)
      ? `${teams} (${c.name}) è in corso: punteggio aggiornato durante la partita ogni 15 minuti circa (non in tempo reale), classifica, forma recente e precedenti.`
      : isResultPending(m)
      ? `${teams} (${c.name}), giocata ${when}: risultato in arrivo. Classifica, forma recente e precedenti delle due squadre.`
      : `${teams}, ${c.name}: si gioca ${when}. ${hasLineups(m) ? "Formazioni ufficiali, " : ""}${
          hasLineups(m) ? (predicted ? "pronostico con le probabilità 1X2, classifica" : "classifica") : predicted ? "Pronostico con le probabilità 1X2, classifica" : "Classifica"
        }${hasInjuries(m) ? ", indisponibili" : ""}, forma recente e precedenti delle due squadre.`;
  return {
    path,
    key: `calcio:${m.id}`,
    ...(canonical !== path ? { canonical } : {}),
    title: isFinished(m)
      ? // one extra at most (highlights first), so the title stays near the ~60 characters Google shows
        `${teams} ${ft.home}-${ft.away}: ${listIt(["risultato", ...contents.slice(0, 1)])} · ${c.name}`
      : isLive(m)
        ? `${teams} ${ft.home ?? 0}-${ft.away ?? 0} in corso: risultato ${c.name}`
        : hasLineups(m)
          ? `${teams} (${formatDayMonth(m.utcDate)}): formazioni ufficiali e ${predicted ? "pronostico" : "precedenti"}`
          : `${teams} (${formatDayMonth(m.utcDate)}): ${predicted ? "pronostico, orario e precedenti" : "orario, classifica e precedenti"}`,
    description,
    archive: isFinished(m),
    ...(canonical === path ? { article: { headline: matchHeadline(m, !c.info, shown), section: c.name } } : {}),
    // lower divisions (information only, no prediction) and cup matches the model cannot predict (clubs of leagues it
    // does not follow): reachable, but kept out of the index and of the sitemap
    ...(c.info || (c.cup && !predicted) ? { index: false } : {}),
    // the event is described once, on its canonical page
    jsonLd: canonical !== path ? [] : footballEventLd(c, m, path, description, video, venue),
  };
}

function footballEventLd(
  c: Competition,
  m: Match,
  path: string,
  description: string,
  video?: { video: string; title: string; published: string },
  venue?: EventVenue | null,
) {
  const teams = `${teamName(m.homeTeam)} – ${teamName(m.awayTeam)}`;
  return [
    sportsEvent({
      path,
      name: `${teams} (${c.name})`,
      description,
      startDate: m.utcDate,
      durationMinutes: 115,
      sport: "Calcio",
      venue,
      league: c.name,
      home: { name: m.homeTeam.name, logo: m.homeTeam.crest },
      away: { name: m.awayTeam.name, logo: m.awayTeam.crest },
      status: m.status === "POSTPONED" ? "postponed" : m.status === "CANCELLED" ? "cancelled" : "scheduled",
    }),
    ...(video ? [videoObject(video, `Gli highlights ufficiali di ${teams} (${c.name}).`)] : []),
  ];
}

/**
 * Evergreen event page /pronostici/<lega>/<casa>-<trasferta>. With a meeting still to play it describes that
 * meeting (title aimed at "pronostico <casa> <trasferta>"); resting, it presents the last result and the history.
 * Resting pages are archived by the pre-render, so the URL survives when the fixture leaves the data.
 */
export function eventMeta(
  c: Competition,
  slug: string,
  predicted: (id: number) => boolean = () => false,
  venue?: EventVenue | null,
) {
  const list = pairMatches(c, slug);
  const last = list[list.length - 1];
  if (!last) return null;
  const next = nextOfPair(list);
  const teams = `${teamName(last.homeTeam)} – ${teamName(last.awayTeam)}`;
  const path = eventPath(c, last);
  const key = `pronostici:${c.slug}:${last.homeTeam.id}-${last.awayTeam.id}`;
  if (next) {
    const when = `${formatDay(next.utcDate)} ore ${formatTime(next.utcDate)}`;
    const p = predicted(next.id);
    const live = isLive(next);
    const nft = next.score.fullTime;
    const description = live
      ? `${teams} (${c.name}) è in corso: punteggio aggiornato durante la partita ogni 15 minuti circa (non in tempo reale)${p ? ", il pronostico pubblicato prima del calcio d'inizio" : ""}, classifica e precedenti.`
      : isResultPending(next)
        ? `${teams} (${c.name}), giocata ${when}: risultato in arrivo. Il pronostico pubblicato prima della partita, classifica e precedenti.`
        : `Pronostico ${teams} (${c.name}), ${formatDayMonth(next.utcDate)} ore ${formatTime(next.utcDate)}: ${
            hasLineups(next) ? "formazioni, " : ""
          }${p ? "probabilità 1X2, Under/Over e Goal" : "orario"}${
            hasInjuries(next) ? ", indisponibili" : ""
          }, classifica, forma e precedenti.`;
    return {
      path,
      key,
      event: true,
      article: { headline: matchHeadline(next), section: c.name },
      title: live
        ? `${teams} ${nft.home ?? 0}-${nft.away ?? 0} in corso: risultato e pronostico · ${c.name}`
        : hasLineups(next)
          ? `Pronostico ${teams}: formazioni e probabilità · ${c.name}`
          : // short (search results cut at ~60 characters): teams, date and competition say it all
            `Pronostico ${teams} (${formatDayMonth(next.utcDate)}) · ${c.name}`,
      description,
      archive: false,
      jsonLd: footballEventLd(c, next, path, description, undefined, venue),
    };
  }
  const ft = last.score.fullTime;
  return {
    path,
    key,
    event: true,
    title: `${teams} (${c.name}): ultimo risultato e precedenti`,
    description: `${teams} in ${c.name}: l'ultima sfida è finita ${ft.home}-${ft.away} (${formatShortDate(last.utcDate)}). Il risultato, i precedenti tra le due squadre e la prossima sfida appena sarà in calendario.`,
    archive: true,
  };
}
