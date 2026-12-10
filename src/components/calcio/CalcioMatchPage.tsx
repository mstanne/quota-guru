import { Fragment } from "react";
import { useParams } from "react-router";
import { Link } from "../../lib/links";
import { ArrowLeft, BarChart3, CalendarDays, Film, History, Info, ListOrdered, TrendingUp, Users } from "lucide-react";
import { GoalStatsNote, MatchGoalComparison } from "../stats/GoalStats";
import { FootballQuickSummary } from "../predictions/QuickSummary";
import {
  competitionPath,
  formatDay,
  formatShortDate,
  formatTime,
  isFinished,
  isLive,
  isUpcoming,
  isResultPending,
  mainTable,
  tableOf,
  recentForm,
  roundLabel,
  standingOf,
  standingsPath,
  statusLabel,
  type Competition,
  type Match,
  type StandingRow,
  matchMeta,
} from "../../lib/footballCore";
import { useCompetitionData, type CompetitionData } from "../../lib/footballData";
import { PRONOSTICI, eventPath, goalStatsPath, matchHeadline, matchPath, nextOfPair, pairMatches, pairSlug } from "../../lib/footballCore";
import { highlightFor } from "../../lib/highlights";
import { footballReasons } from "../../lib/predictionReasons";
import { matchdaysOf } from "../../lib/matchdaysCore";
import { isMatchdayStage, matchdayPath } from "../../lib/footballCore";
import { usePageMeta } from "../../lib/pageMeta";
import { footballEditorial } from "../../lib/editorial";
import { MatchEditorial } from "../editorial/MatchEditorial";
import { extendPreview } from "../../lib/editorial/extraTexts";
import { MatchSummary, footballSummary } from "../editorial/MatchSummary";
import { PredictionPanel } from "../predictions/PredictionUi";
import { footballSlip } from "../predictions/SlipPicks";
import { MatchList } from "./MatchList";
import { SectionNav } from "../layout/SectionNav";
import { QualifyChance } from "./QualifyChance";
import { SiteOffers } from "../SiteOffers";
import { TeamBadge } from "./MatchRow";
import { FootballBoxScore } from "./FootballBoxScore";
import { TeamName } from "../teams/TeamLink";
import { hasResults, resultsPath } from "../../lib/results";
import { FootballMatchDetails } from "./FootballMatchDetails";
import { MatchUnavailable } from "./MatchUnavailable";
import { LiveMatch, FINAL, PLAYING, liveStarted, liveStatusText, liveTime, useLiveData } from "./LiveMatch";
import { FormBadges } from "./FormBadges";
import { footballDetailsFor } from "../../lib/footballDetails";
import { HighlightVideo } from "../media/HighlightVideo";
import { SofascoreLive } from "../media/SofascoreLive";
import { sofascoreEventFor } from "../../lib/sofascore";
import { MatchOddsSlot } from "../odds/MatchOddsSlot";
import { DataUpdatedNote } from "./DataUpdatedNote";
import { matchBroadcast } from "../../lib/tvSchedule";
import { BroadcastRow } from "../media/BroadcastInfo";
import { ArchivedOrNotFound } from "../../lib/archive";
import { TelegramBanner } from "../TelegramBanner";
import { FantaCard } from "../fantacalcio/FantaLinks";
import { SummaryVideo } from "../media/SummaryVideo";
import { matchVideo } from "../../data/matchVideos";
import { track } from "../../lib/analytics";
import { teamName } from "../../lib/teamDisplay.mjs";

const card = "rounded-xl border border-slate-800 bg-slate-900 p-5";

function SectionTitle({ icon: Icon, children }: { icon: typeof Info; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-white text-xl mb-4">
      <Icon className="w-5 h-5 text-slate-300" aria-hidden="true" />
      {children}
    </h2>
  );
}

/** The prediction video of the match (top matches only, scripts/guide-videos/match_videos.py), when there is one. */
function MatchPredictionVideo({ id, label }: { id: number; label: string }) {
  const video = matchVideo(id);
  if (!video) return null;
  const at = new Date(video.generated).toLocaleString("it-IT", {
    timeZone: "Europe/Rome",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <section className={card} aria-labelledby="video-pronostico">
      <SectionTitle icon={Film}>
        <span id="video-pronostico">Il pronostico in video</span>
      </SectionTitle>
      <SummaryVideo
        className=""
        files={video.files}
        label={`Video del pronostico di ${label}`}
        caption={`Dati del ${at}: le probabilità qui sopra sono le più aggiornate.`}
        onFirstPlay={(format) => track("match_video_play", { match: String(id), format })}
      />
    </section>
  );
}

/** Score of the first leg of a two-legged tie, when this match is the second one and the first is played. */
function firstLegOf(c: Competition, m: Match) {
  const leg = c.matches.find(
    (x) =>
      x.id !== m.id && x.stage === m.stage && x.homeTeam.id === m.awayTeam.id && x.awayTeam.id === m.homeTeam.id &&
      x.utcDate < m.utcDate && isFinished(x),
  );
  if (!leg) return undefined;
  const s = leg.score.regularTime?.home != null ? leg.score.regularTime : leg.score.fullTime;
  return `${teamName(leg.homeTeam)} – ${teamName(leg.awayTeam)} ${s.home}-${s.away}`;
}

function FormRow({ competition, teamId }: { competition: Competition; teamId: number }) {
  return <FormBadges competition={competition} teamId={teamId} />;
}

function StatsComparison({ home, away }: { home?: StandingRow; away?: StandingRow }) {
  if (!home || !away) return <p className="text-slate-400">Classifica non disponibile per questa competizione.</p>;
  const avg = (r: StandingRow, v: number) => (r.playedGames ? (v / r.playedGames).toFixed(2).replace(".", ",") : "–");
  const rows: [string, string | number, string | number][] = [
    ["Posizione", `${home.position}º`, `${away.position}º`],
    ["Punti", home.points, away.points],
    ["Partite giocate", home.playedGames, away.playedGames],
    [
      "Vittorie / Pareggi / Sconfitte",
      `${home.won} / ${home.draw} / ${home.lost}`,
      `${away.won} / ${away.draw} / ${away.lost}`,
    ],
    ["Gol fatti", home.goalsFor, away.goalsFor],
    ["Gol subiti", home.goalsAgainst, away.goalsAgainst],
    [
      "Differenza reti",
      home.goalDifference > 0 ? `+${home.goalDifference}` : home.goalDifference,
      away.goalDifference > 0 ? `+${away.goalDifference}` : away.goalDifference,
    ],
    ["Media gol fatti", avg(home, home.goalsFor), avg(away, away.goalsFor)],
    ["Media gol subiti", avg(home, home.goalsAgainst), avg(away, away.goalsAgainst)],
  ];
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-slate-400 border-b border-slate-800">
          <th scope="col" className="text-left font-normal py-2">
            {teamName(home.team)}
          </th>
          <th scope="col" className="font-normal py-2">
            <span className="sr-only">Statistica</span>
          </th>
          <th scope="col" className="text-right font-normal py-2">
            {teamName(away.team)}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, h, a]) => (
          <tr key={label} className="border-b border-slate-800 last:border-0">
            <td className="py-2.5 text-white tabular-nums">{h}</td>
            <th scope="row" className="py-2.5 text-center text-slate-400 font-normal">
              {label}
            </th>
            <td className="py-2.5 text-right text-white tabular-nums">{a}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MiniStandings({ competition, match }: { competition: Competition; match: Match }) {
  // the group of the home team when the competition has groups (the away team is in the same one)
  const table = competition.standings.length > 1 ? tableOf(competition, match.homeTeam.id) : mainTable(competition);
  if (table.length === 0 || !table.some((r) => r.team.id === match.awayTeam.id)) return null;
  const ids = [match.homeTeam.id, match.awayTeam.id];
  const positions = table.filter((r) => ids.includes(r.team.id)).map((r) => r.position);
  // Show two positions above and below each team; a gap row marks skipped positions.
  const near = (pos: number) => positions.some((p) => Math.abs(p - pos) <= 2);
  const slice = table.filter((r) => near(r.position));
  return (
    <section className={card} aria-labelledby="classifica">
      <SectionTitle icon={ListOrdered}>
        <span id="classifica">Classifica</span>
      </SectionTitle>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-slate-400 border-b border-slate-800">
            <th scope="col" className="text-left font-normal py-2 w-8">
              #
            </th>
            <th scope="col" className="text-left font-normal py-2">
              Squadra
            </th>
            <th scope="col" className="text-right font-normal py-2">
              <abbr title="Partite giocate">G</abbr>
            </th>
            <th scope="col" className="text-right font-normal py-2">
              <abbr title="Differenza reti">DR</abbr>
            </th>
            <th scope="col" className="text-right font-normal py-2">
              Pt
            </th>
          </tr>
        </thead>
        <tbody>
          {slice.map((r, i) => {
            const highlight = ids.includes(r.team.id);
            const gap = i > 0 && r.position - slice[i - 1].position > 1;
            return (
              <Fragment key={r.team.id}>
                {gap && (
                  <tr aria-hidden="true">
                    <td colSpan={5} className="py-1 text-center text-slate-400">
                      ⋯
                    </td>
                  </tr>
                )}
                <tr className={`border-b border-slate-800 last:border-0 ${highlight ? "bg-slate-700/50" : ""}`}>
                  <td className={`py-2 tabular-nums ${highlight ? "text-white" : "text-slate-400"}`}>{r.position}</td>
                  <td className={`py-2 ${highlight ? "text-white font-medium" : "text-slate-300"}`}>
                    {teamName(r.team)}
                  </td>
                  <td className="py-2 text-right text-slate-300 tabular-nums">{r.playedGames}</td>
                  <td className="py-2 text-right text-slate-300 tabular-nums">
                    {r.goalDifference > 0 ? `+${r.goalDifference}` : r.goalDifference}
                  </td>
                  <td className="py-2 text-right text-white tabular-nums">{r.points}</td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
      <Link
        to={standingsPath(competition)}
        className="inline-block mt-4 text-action-text hover:text-action-text-hover text-sm"
      >
        Classifica completa {competition.name} →
      </Link>
    </section>
  );
}

/** /calcio/:competizione/:partita – one match, kept forever as the archive of its prediction. */
export function CalcioMatchPage() {
  const { competizione, partita } = useParams();
  const data = useCompetitionData(competizione);
  const competition = data?.competition;
  const match = data?.findMatch(partita);
  usePageMeta(
    competition && match
      ? matchMeta(
          competition,
          match,
          !!data.prediction(match.id),
          isFinished(match) ? highlightFor(competition.slug, match.id) : undefined,
          undefined,
          isFinished(match) ? footballDetailsFor(match.id) : undefined,
          isUpcoming(match) ? !!data.prediction(match.id) : !!data.archived(match.id),
        )
      : null,
  );
  if (!data || !competition || !match) return <ArchivedOrNotFound />;
  return <MatchView data={data} match={match} />;
}

/**
 * Body of a match page. `event`: rendered by the evergreen page /pronostici/<lega>/<casa>-<trasferta>
 * (CalcioEventPage), which shows the next meeting and lists the earlier ones.
 */
export function MatchView({ data, match, event }: { data: CompetitionData; match: Match; event?: { previous: Match[] } }) {
  const competition = data.competition;
  const generatedAt = data.generatedAt;
  const teams = `${teamName(match.homeTeam)} – ${teamName(match.awayTeam)}`;
  const pairPrevious = event ? event.previous : pairMatches(competition, pairSlug(match)).filter((m) => m.id !== match.id);
  const nextMeeting = !event && isFinished(match) ? nextOfPair(pairMatches(competition, pairSlug(match))) : undefined;

  const finished = isFinished(match);
  const live = isLive(match);
  const ft = match.score.fullTime;
  const ht = match.score.halfTime;
  const home = standingOf(competition, match.homeTeam.id);
  const away = standingOf(competition, match.awayTeam.id);
  const h2h = data.headToHead(match);
  // once the match has started, only the prediction as it was published (archive): a match with no published
  // prediction (before the archive began, 27 October 2026) shows none, never one recalculated afterwards
  const archived = !isUpcoming(match) ? data.archived(match.id) : undefined;
  const prediction = archived ? { ...archived.prediction, pre: true } : isUpcoming(match) ? data.prediction(match.id) : undefined;
  const highlight = finished ? highlightFor(competition.slug, match.id) : undefined;
  // full details once downloaded; until then (and while the match is played) the live data of the quick updates
  const details = finished ? (footballDetailsFor(match.id) ?? match.live) : undefined;
  const liveData = !finished ? match.live : undefined;
  // live service (every 30 s): once it answers, the score and status at the top follow it, not the last site update
  const liveNow = useLiveData(match, !finished);
  const onAir = liveStarted(liveNow) ? liveNow : null;
  const playing = onAir ? PLAYING.has(onAir.status.short) || onAir.status.short === "HT" : live;
  const score = onAir ? { home: onAir.score.home, away: onAir.score.away } : ft;
  const half = onAir ? (onAir.score.halftime ?? { home: null, away: null }) : ht;
  const sofascoreId = sofascoreEventFor(match.id);
  // lower divisions shown only for information: no predictions, no round or event pages
  const info = !!competition.info;
  const roundPage = isMatchdayStage(match) && !info
    ? matchdaysOf(competition).find((d) => d.n === match.matchday)
    : undefined;
  const sameRound = competition.matches
    .filter((m) => m.matchday === match.matchday && m.stage === match.stage && m.id !== match.id)
    .sort((a, b) => a.utcDate.localeCompare(b.utcDate));

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="bg-slate-900 border-b border-slate-800">
        <div className="container mx-auto px-4 py-6">
          <nav aria-label="Percorso" className="flex flex-wrap items-center gap-1.5 text-sm text-slate-400 mb-6">
            <Link to="/" className="hover:text-white">
              Home
            </Link>
            <span aria-hidden="true">›</span>
            <Link to={info ? "/calcio" : PRONOSTICI} className="hover:text-white">
              {info ? "Calcio" : "Pronostici"}
            </Link>
            <span aria-hidden="true">›</span>
            <Link to={competitionPath(competition)} className="hover:text-white">
              {competition.name}
            </Link>
            <span aria-hidden="true">›</span>
            {event || info ? (
              <span className="text-slate-300">{teams}</span>
            ) : (
              <>
                <Link to={eventPath(competition, match)} className="hover:text-white">
                  {teams}
                </Link>
                <span aria-hidden="true">›</span>
                <span className="text-slate-300">{formatShortDate(match.utcDate)}</span>
              </>
            )}
          </nav>

          <h1 className="text-white text-2xl sm:text-3xl leading-tight text-center mb-4">{matchHeadline(match, !info, !isFinished(match) || !!prediction)}</h1>
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6 text-sm">
            <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">{competition.name}</span>
            {roundLabel(match) &&
              (roundPage ? (
                <Link
                  to={matchdayPath(competition, roundPage)}
                  className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 hover:text-white underline-offset-2 hover:underline"
                >
                  {roundLabel(match)} · tutti i pronostici
                </Link>
              ) : (
                <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">{roundLabel(match)}</span>
              ))}
            <span
              className={`px-2 py-0.5 rounded-md ${playing ? "bg-red-600 text-white" : !onAir && isResultPending(match) ? "bg-slate-800 text-warn" : "bg-slate-800 text-slate-300"}`}
            >
              {onAir ? liveStatusText(onAir) : statusLabel(match)}
            </span>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 max-w-3xl mx-auto">
            <div className="flex flex-col items-center text-center gap-3">
              <TeamBadge team={match.homeTeam} size="lg" />
              <TeamName id={match.homeTeam.id} name={teamName(match.homeTeam)} className="text-white text-lg sm:text-2xl" />
            </div>
            <div className="text-center">
              {finished || live || onAir ? (
                <div aria-live={onAir ? "polite" : undefined}>
                  <div className="text-white text-4xl sm:text-5xl tabular-nums">
                    {score.home ?? 0} <span className="text-slate-400">–</span> {score.away ?? 0}
                  </div>
                  {onAir?.score.penalty?.home != null && (
                    <div className="text-slate-300 text-sm mt-1">
                      rigori {onAir.score.penalty.home}–{onAir.score.penalty.away}
                    </div>
                  )}
                  {half.home !== null && (
                    <div className="text-slate-400 text-sm mt-1">
                      1º tempo {half.home}–{half.away}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <time dateTime={match.utcDate} className="block text-white text-3xl sm:text-4xl tabular-nums">
                    {formatTime(match.utcDate)}
                  </time>
                  <div className="text-slate-400 text-sm mt-1 first-letter:uppercase">{formatDay(match.utcDate)}</div>
                </>
              )}
            </div>
            <div className="flex flex-col items-center text-center gap-3">
              <TeamBadge team={match.awayTeam} size="lg" />
              <TeamName id={match.awayTeam.id} name={teamName(match.awayTeam)} className="text-white text-lg sm:text-2xl" />
            </div>
          </div>
          {prediction && (!finished || prediction.pre) && !live && !onAir && (
            <FootballQuickSummary
              prediction={prediction}
              home={teamName(match.homeTeam)}
              away={teamName(match.awayTeam)}
              result={finished && ft.home !== null && ft.away !== null ? { home: ft.home, away: ft.away } : null}
              slip={isUpcoming(match) && !prediction.pre ? footballSlip(competition.name, match) : undefined}
            />
          )}
          {/* the summary is written from the last site update: hidden while the live score above is newer */}
          {!onAir && <MatchSummary text={footballSummary(match, competition.name, prediction, { finished, live })} />}
          {onAir ? (
            <p className="mt-6 text-slate-400 text-sm text-center">
              <span
                className={`inline-block align-middle mr-2 w-2 h-2 rounded-full ${PLAYING.has(onAir.status.short) ? "bg-red-500 animate-pulse motion-reduce:animate-none" : "bg-slate-500"}`}
                aria-hidden="true"
              />
              {FINAL.has(onAir.status.short) ? "Risultato" : "In diretta"}: aggiornato alle {liveTime(onAir.updatedAt)} · si
              aggiorna da solo ogni 30 secondi
            </p>
          ) : (
            <DataUpdatedNote generatedAt={generatedAt} className="justify-center mt-6" />
          )}
        </div>
      </div>

      <SiteOffers />

      <SectionNav
        items={[
          { id: "pronostico", label: "Pronostico" },
          { id: "indisponibili", label: "Indisponibili" },
          { id: "analisi", label: finished ? "Com'è andata" : "Anteprima" },
          { id: "confronto", label: "Confronto" },
          { id: "under-over", label: "Under/Over" },
          { id: "forma", label: "Forma" },
          { id: "precedenti", label: "Precedenti" },
          { id: "classifica", label: "Classifica" },
          { id: "stesso-turno", label: "Altre partite" },
        ]}
      />

      <div className="container mx-auto px-4 py-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* SofaScore widgets only until the site's own live service is configured (VITE_LIVE_URL) */}
        {sofascoreId && !import.meta.env.VITE_LIVE_URL && <SofascoreLive eventId={sofascoreId} utcDate={match.utcDate} teams={teams} />}
        {!finished && <LiveMatch match={match} initial={liveData} data={liveNow} />}
        {finished && (
          <div className="lg:col-span-3 min-w-0 space-y-6">
            {/* box score and highlights side by side on wide screens, stacked otherwise */}
            <div className={highlight ? "grid gap-6 lg:grid-cols-2 items-start" : ""}>
              <FootballBoxScore match={match} details={details} />
              {highlight && <HighlightVideo highlight={highlight} channel={highlight.channel ?? competition.name} />}
            </div>
            {details && <FootballMatchDetails match={match} details={details} phase="finished" />}
          </div>
        )}
        <div className="lg:col-span-2 space-y-6 min-w-0">
          {prediction && (!finished || prediction.pre) && (
            <PredictionPanel
              prediction={prediction}
              home={teamName(match.homeTeam)}
              away={teamName(match.awayTeam)}
              result={finished && ft.home !== null && ft.away !== null ? { home: ft.home, away: ft.away } : null}
              reasons={isUpcoming(match) ? footballReasons(prediction, competition, match) : []}
              publishedAt={archived?.published}
              slip={isUpcoming(match) && !prediction.pre ? footballSlip(competition.name, match) : undefined}
            />
          )}
          {prediction?.qualify && (!finished || prediction.pre) && (
            <QualifyChance match={match} prediction={prediction} firstLeg={firstLegOf(competition, match)} />
          )}
          {isUpcoming(match) && <MatchPredictionVideo id={match.id} label={`${teamName(match.homeTeam)} – ${teamName(match.awayTeam)}`} />}
          {!finished && match.injuries && <MatchUnavailable match={match} />}
          {isUpcoming(match) && (
            <MatchOddsSlot
              sport="football"
              id={match.id}
              home={teamName(match.homeTeam)}
              away={teamName(match.awayTeam)}
              competition={competition.name}
              time={formatTime(match.utcDate)}
            />
          )}
          <MatchEditorial
            article={extendPreview(footballEditorial({ comp: competition, match, h2h, generatedAt }), {
              data,
              match,
              prediction,
              h2h,
            })}
          />

          <section className={card} aria-labelledby="confronto">
            <SectionTitle icon={TrendingUp}>
              <span id="confronto">Le squadre a confronto</span>
            </SectionTitle>
            <StatsComparison home={home} away={away} />
          </section>

          {competition.standings.length > 0 && (home || away) && (
            <section className={card} aria-labelledby="under-over">
              <SectionTitle icon={BarChart3}>
                <span id="under-over">Under/Over e Goal: le squadre a confronto</span>
              </SectionTitle>
              <MatchGoalComparison
                home={data.goalStats(match.homeTeam.id, match.utcDate)}
                away={data.goalStats(match.awayTeam.id, match.utcDate)}
                homeName={teamName(match.homeTeam)}
                awayName={teamName(match.awayTeam)}
              />
              <GoalStatsNote complete={data.season.complete}>
                Partite di {competition.name} giocate prima di questa.{" "}
                <Link to={goalStatsPath(competition)} className="text-action-text hover:text-action-text-hover">
                  Statistiche di tutte le squadre
                </Link>
              </GoalStatsNote>
            </section>
          )}

          <section className={card} aria-labelledby="forma">
            <SectionTitle icon={Users}>
              <span id="forma">Forma recente</span>
            </SectionTitle>
            <div className="grid sm:grid-cols-2 gap-5">
              {[match.homeTeam, match.awayTeam].map((t) => (
                <div key={t.id}>
                  <p className="text-slate-300 mb-2">{teamName(t)}</p>
                  <FormRow competition={competition} teamId={t.id} />
                </div>
              ))}
            </div>
            <p className="text-slate-400 text-xs mt-4">
              Ultime partite di {competition.name} presenti nei dati, dalla più recente.
            </p>
          </section>

          {h2h && h2h.matches.length > 0 && (
            <section className={card} aria-labelledby="precedenti">
              <SectionTitle icon={History}>
                <span id="precedenti">Precedenti</span>
              </SectionTitle>
              <ul className="divide-y divide-slate-800">
                {h2h.matches.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className="w-24 text-slate-400 tabular-nums">{formatShortDate(p.utcDate)}</span>
                    <span className="flex-1 text-white">
                      {teamName(p.homeTeam)}{" "}
                      <span className="tabular-nums text-white mx-1">
                        {p.score.fullTime.home}–{p.score.fullTime.away}
                      </span>{" "}
                      {teamName(p.awayTeam)}
                    </span>
                    <span className="hidden sm:block text-slate-400">{p.competition}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-6 min-w-0">
          <section className={card} aria-labelledby="info">
            <SectionTitle icon={Info}>
              <span id="info">Informazioni</span>
            </SectionTitle>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Data</dt>
                <dd className="text-white text-right first-letter:uppercase">{formatDay(match.utcDate)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Orario</dt>
                <dd className="text-white tabular-nums">{formatTime(match.utcDate)}</dd>
              </div>
              {!finished && (
                <BroadcastRow
                  broadcast={matchBroadcast(competition, match)}
                />
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Competizione</dt>
                <dd className="text-white text-right">{competition.name}</dd>
              </div>
              {roundLabel(match) && (
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Turno</dt>
                  <dd className="text-white text-right">{roundLabel(match)}</dd>
                </div>
              )}
              {match.referee && (
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Arbitro</dt>
                  <dd className="text-white text-right">{match.referee}</dd>
                </div>
              )}
            </dl>
          </section>
          <MiniStandings competition={competition} match={match} />
          {!finished && competition.slug === "serie-a" && (
            <FantaCard stacked about={`${teamName(match.homeTeam)} – ${teamName(match.awayTeam)}`} />
          )}
          {!finished && (
            <TelegramBanner topic={competition.slug === "serie-a" ? "formazioni" : "partita"} stacked />
          )}
        </aside>

        {sameRound.length > 0 && (
          <section className="lg:col-span-3" aria-labelledby="stesso-turno">
            <h2 id="stesso-turno" className="flex items-center gap-2 text-white text-xl mb-4">
              <CalendarDays className="w-5 h-5 text-slate-300" aria-hidden="true" />
              Altre partite – {roundLabel(match) || competition.name}
            </h2>
            {/* by day, in time order (a round spans several days) */}
            <MatchList
              rows={sameRound.map((m) => ({ competition, match: m, prediction: data.prediction(m.id) }))}
              heads="none"
              idPrefix="turno"
              headingLevel="h3"
            />
          </section>
        )}

        {!info && <PairHistory
          competition={competition}
          match={match}
          previous={pairPrevious.filter((m) => isFinished(m) && m.utcDate < match.utcDate)}
          next={nextMeeting}
          event={!!event}
        />}

        <div className="lg:col-span-3">
          <Link
            to={competitionPath(competition)}
            className="inline-flex items-center gap-2 text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Tutte le partite di {competition.name}
          </Link>
          {hasResults(competition.slug) && (
            <Link to={resultsPath(competition.slug)} className="inline-flex items-center gap-2 ml-6 text-slate-300 hover:text-white">
              Tutti i risultati di {competition.name}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Links between the evergreen page of a fixture and its dated pages: earlier meetings (archive of their
 * predictions), the next meeting, the reverse fixture.
 */
function PairHistory({
  competition,
  match,
  previous,
  next,
  event,
}: {
  competition: Competition;
  match: Match;
  previous: Match[];
  next?: Match;
  event: boolean;
}) {
  const reverse = pairMatches(competition, pairSlug({ homeTeam: match.awayTeam, awayTeam: match.homeTeam }));
  const teams = `${teamName(match.homeTeam)} – ${teamName(match.awayTeam)}`;
  if (!previous.length && !next && !reverse.length && event) return null;
  return (
    <section className={`${card} lg:col-span-3`} aria-labelledby="sfida">
      <SectionTitle icon={History}>
        <span id="sfida">
          {teams} in {competition.name}
        </span>
      </SectionTitle>
      <ul className="space-y-2 text-sm">
        {!event && (
          <li>
            <Link to={eventPath(competition, match)} className="text-action-text hover:text-action-text-hover">
              {next ? `Pronostico della prossima ${teams} (${formatShortDate(next.utcDate)})` : `Pagina della sfida ${teams}`}
            </Link>
          </li>
        )}
        {previous
          .slice()
          .reverse()
          .map((m) => (
            <li key={m.id}>
              <Link to={matchPath(competition, m)} className="text-action-text hover:text-action-text-hover">
                {formatShortDate(m.utcDate)}: {teamName(m.homeTeam)} {m.score.fullTime.home}-{m.score.fullTime.away}{" "}
                {teamName(m.awayTeam)}
              </Link>{" "}
              <span className="text-slate-400">· risultato e pronostico pubblicato</span>
            </li>
          ))}
        {reverse.length > 0 && (
          <li>
            <Link to={eventPath(competition, reverse[0])} className="text-action-text hover:text-action-text-hover">
              Pronostico {teamName(reverse[0].homeTeam)} – {teamName(reverse[0].awayTeam)}
            </Link>{" "}
            <span className="text-slate-400">· la sfida a campi invertiti</span>
          </li>
        )}
      </ul>
    </section>
  );
}
