/**
 * One page per operator: /siti-scommesse/<operator id> ("scheda operatore").
 * Factual profile built only from src/data/operators.ts and offers.json: no ratings, no ranking. The link to the
 * operator is the neutral "Vai al sito" button (OperatorCta). Operators still to be filled in ([NOME_OPERATORE_n]) get no page.
 */
import { isPlaceholder, operators, type OperatorData } from "../data/operators";
import { formatEuro, offerTotals, visibleOffers, type WelcomeOffer } from "../data/offers";
import { paths, type RouteMeta } from "../routes";

export const operatorPath = (o: Pick<OperatorData, "id">) => `${paths.sitiScommesse}/${o.id}`;

export const publishedOperators = () => operators.filter((o) => !isPlaceholder(o.name));

export const findOperator = (id?: string) => publishedOperators().find((o) => o.id === id);

/** The operator's offers currently shown on the site, sport first. */
export function offersOfOperator(id: string, includeDrafts = false): WelcomeOffer[] {
  return visibleOffers({ includeDrafts })
    .filter((o) => o.operatorId === id)
    .sort((a, b) => Number(b.sections.includes("sport")) - Number(a.sections.includes("sport")));
}

/** "www.planetwin365.it" from the operator's public URL (null while it is a placeholder). */
export function operatorSite(o: OperatorData) {
  if (isPlaceholder(o.affiliateUrl)) return null;
  try {
    const u = new URL(o.affiliateUrl);
    return { host: u.hostname, href: `${u.protocol}//${u.hostname}` };
  } catch {
    return null;
  }
}

/** Operators the editor keeps out for now: no "Vai al sito" button on their page or offers, even with an approved offer. */
const WITHOUT_BUTTON = new Set(["eurobet", "bwin"]);

/** True when the operator's page and offer pages may show the "Vai al sito" button. */
export const showsSiteButton = (o: Pick<OperatorData, "id">) => !WITHOUT_BUTTON.has(o.id);

/** An affiliate/referral URL carries a path or a query; the operator's plain home page does not. */
function isHomePage(url: string) {
  try {
    const u = new URL(url);
    return u.pathname === "/" && !u.search && !u.hash;
  } catch {
    return false;
  }
}

/**
 * Where "Vai al sito" leads from an offer: the operator's own page of that offer. Once `affiliateUrl` is a real
 * affiliate link, that link is used instead (undefined = OperatorCta's default), so the click is attributed.
 */
export const offerSiteHref = (offer: Pick<WelcomeOffer, "sourceUrl">, o: Pick<OperatorData, "affiliateUrl">) =>
  isHomePage(o.affiliateUrl) ? offer.sourceUrl : undefined;

export function operatorMeta(o: OperatorData): RouteMeta {
  const sport = offersOfOperator(o.id).find((x) => x.sections.includes("sport"));
  const t = sport ? offerTotals(sport, "sport") : null;
  const bonus = t ? `, offerta di benvenuto fino a ${formatEuro(t.total)}${t.partLabel ? ` (${t.partLabel})` : ""}` : "";
  return {
    path: operatorPath(o),
    title: `${o.name} scommesse: pagamenti, prelievi e bonus`,
    description: `Scheda di ${o.name}${isPlaceholder(o.admLicense) ? "" : ` (concessione ADM ${o.admLicense})`}: prodotti, metodi di deposito e prelievo${bonus}, con le condizioni spiegate.`,
  };
}

export const operatorRoutes = () => publishedOperators().map(operatorMeta);
