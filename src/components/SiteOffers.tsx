// Welcome offers on every page, right under the page's main section (as on the home, where they follow the opening
// block): rendered by PageHeader and by the headers of the match pages. Not on the home (its own block), on the
// offers pages themselves, nor on the guides about problem gambling and self-exclusion, where an offer is out of place,
// nor on /widget, where the embedded widgets link (other sites must not lead to gambling offers).
// Not on the pure data pages either (players, clubs, standings, results, statistics, past seasons): there the same
// block repeated on hundreds of pages was a large part of their text and added nothing to what the page is about
// (12 December 2026, see scripts/lib/search-index.mjs).
import { useLocation, useNavigate } from "react-router";
import { paths } from "../routes";
import { BonusSection } from "./BonusSection";

const NO_SITE_OFFERS = [
  paths.bonus,
  "/widget", // WIDGET_PAGE in src/lib/widgets.ts (not imported: it would pull the season data into every page)
  `${paths.guide}/gioco-problematico-dove-chiedere-aiuto`,
  `${paths.guide}/autoesclusione-e-limiti-di-gioco`,
];

/** Data pages: players, clubs and the standings / results / statistics / seasons pages of every competition. */
const DATA_PAGE =
  /^\/(calcio\/(giocatori|squadre|ranking-squadre|stagioni)(\/|$)|basket\/nba\/(giocatori|squadre)(\/|$)|(calcio|basket)\/[^/]+\/(classifica|risultati|marcatori|statistiche-[^/]+|stagioni)(\/|$))/;

export function SiteOffers() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/" || NO_SITE_OFFERS.some((p) => path === p || path.startsWith(`${p}/`)) || DATA_PAGE.test(path)) return null;
  return <BonusSection placement="site-offers" onViewAllClick={() => navigate(paths.bonus)} />;
}
