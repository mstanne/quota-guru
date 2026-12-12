// Title, description and structured data of the player pages (used by the page and by the pre-render).
import type { FootballPlayer } from "./players";
import { teamPaths } from "./teams";
import { teamName } from "./teamDisplay.mjs";

export function playerMeta(p: FootballPlayer) {
  const cur = p.seasons.find((s) => s.team.id === p.team.id) ?? p.seasons[0];
  const role = p.position ? `${p.position.toLowerCase()} ` : "";
  const stats = cur
    ? `${cur.goals} gol e ${cur.assists} assist in ${cur.apps} presenze nel ${cur.label}`
    : "statistiche della stagione";
  return {
    path: p.url,
    // few minutes this season: the page stays for visitors, out of the index and the sitemap
    index: p.index !== false,
    title: `${p.name}: statistiche ${cur?.label ?? ""} e carriera`.replace(/\s+/g, " "),
    // with a sentence of his own (rank among his peers) the description says it instead of the list of sections
    description: p.insights?.length
      ? `${p.name}, ${role}del ${teamName(p.team)}: ${stats}. ${p.insights[0]}`
      : `${p.name}, ${role}del ${teamName(p.team)}${p.nationality ? ` (${p.nationality})` : ""}: ${stats}, ${
          p.current?.detail ? "tiri, passaggi chiave, duelli, " : ""
        }voto medio, ${p.current?.last.length ? "ultime partite " : ""}e statistiche stagione per stagione.${nextScorerText(p)}`,
    jsonLd: [
      {
        "@type": "Person",
        "@id": `${p.url}#giocatore`,
        name: p.name,
        alternateName: p.fullName !== p.name ? p.fullName : undefined,
        url: p.url,
        birthDate: p.birth ?? undefined,
        nationality: p.nationality ? { "@type": "Country", name: p.nationality } : undefined,
        height: p.height ? { "@type": "QuantitativeValue", value: p.height, unitCode: "CMT" } : undefined,
        jobTitle: p.position ? `Calciatore (${p.position.toLowerCase()})` : "Calciatore",
        memberOf: { "@type": "SportsTeam", name: p.team.name, url: `${teamPaths.football}/${p.team.slug}` },
      },
    ],
  };
}

/** " Prossima partita contro il Torino: probabilità di gol 31%." (scripts/derive-players.mjs), or "". */
function nextScorerText(p: FootballPlayer) {
  const n = p.nextMatch;
  if (!n) return "";
  const opponent = n.side === "h" ? teamName(n.away) : teamName(n.home);
  const v = (x: number) => `${Math.max(1, Math.round(x * 100))}%`;
  const what =
    n.cleanSheet != null
      ? `porta inviolata ${v(n.cleanSheet)}`
      : [n.goal != null ? `gol ${v(n.goal)}` : "", n.card != null ? `cartellino ${v(n.card)}` : ""].filter(Boolean).join(", ");
  return what ? ` Prossima partita contro ${opponent}, probabilità: ${what}.` : "";
}
