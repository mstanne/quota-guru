/**
 * One explanatory page per welcome offer, at a fixed address: /bonus/<offer id>.
 * Informational ("condizioni spiegate"): what the offer contains, how much has to be wagered, what that costs on
 * average, the official terms. No outbound call to action to the operator (only the link to the official terms).
 * The conditions are shown only while the offer is approved, current and recently verified (same rule as the /bonus
 * list). Otherwise the address stays online and says that no verified offer is available, without showing any
 * amount or condition: the page keeps its place in the search results until the next offer is approved.
 * Only `"status": "ritirata"` takes the page away.
 */
import { allOffers, formatEuro, isExpired, offerTotals, visibleOffers, type OfferComponent, type WelcomeOffer } from "../data/offers";
import { getOperator, isPlaceholder } from "../data/operators";
import { paths, type RouteMeta } from "../routes";
import { componentMath } from "./bonusCost";

export const offerPath = (o: Pick<WelcomeOffer, "id">) => `${paths.bonus}/${o.id}`;

export function operatorNameFor(o: WelcomeOffer) {
  const op = getOperator(o.operatorId);
  return isPlaceholder(op.name) ? o.operatorName : op.name;
}

export const findOffer = (id: string | undefined, includeDrafts = false) =>
  visibleOffers({ includeDrafts }).find((o) => o.id === id);

/** The offer behind a fixed address, whether or not its conditions can be shown now (never a withdrawn one). */
export const findOfferPage = (id: string | undefined) => allOffers.find((o) => o.id === id && o.status !== "ritirata");

/**
 * Pages of the bonuses searched by name (Search Console, 3-7 November 2026): they stay in the index also while no
 * verified offer can be shown. Any other page without an offer is noindex until the offer is back.
 */
const SEARCHED_PAGES = new Set([
  "admiralbet-sport",
  "admiralbet-casino",
  "snai-sport",
  "snai-casino",
  "codere-sport",
  "codere-casino",
  "sisal-scommesse",
  "sisal-casino",
]);
export const indexedWithoutOffer = (o: WelcomeOffer) => SEARCHED_PAGES.has(o.id);

/** Why the conditions are not shown, in one factual sentence. */
export const unavailableReason = (o: WelcomeOffer) =>
  isExpired(o)
    ? "L'ultima offerta che avevamo verificato non è più valida e non ne abbiamo ancora verificata una nuova."
    : "Stiamo ricontrollando le condizioni pubblicate dall'operatore: le mostriamo solo quando sono verificate di recente e senza punti in contrasto tra loro.";

/** Fixed pages of an operator whose offer cannot be shown now and that stay in the index. */
export const unavailablePagesOf = (operatorId: string) => {
  const shown = new Set(visibleOffers().map((o) => o.id));
  return allOffers.filter(
    (o) => o.operatorId === operatorId && o.status !== "ritirata" && !shown.has(o.id) && indexedWithoutOffer(o),
  );
};

/** Sum of the wagering needed by all components of the offer (null when none has a requirement). */
export function offerVolume(o: WelcomeOffer) {
  const v = o.components.map((c) => componentMath(c).volume).filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) : null;
}

/** "scommesse" for offers chosen for sports betting, "casinò" for casino-only offers. */
export const offerKind = (o: WelcomeOffer) => (o.sections.includes("sport") ? "scommesse" : "casinò");

/** Average cost of the wagering of the parts that can be estimated, and the most those same parts can give. */
export function offerCost(o: WelcomeOffer) {
  const parts = o.components.map(componentMath);
  const known = parts.filter((m) => m.expectedCost !== null);
  if (!known.length) return null;
  return {
    cost: known.reduce((s, m) => s + m.expectedCost!, 0),
    // never more than the total stated by the operator (parts that cannot all be reached together)
    cap: Math.min(known.reduce((s, m) => s + m.cap, 0), o.advertisedTotal ?? Infinity),
    /** false when another part has a requirement whose cost cannot be estimated (live games) */
    complete: parts.every((m) => m.volume === null || m.expectedCost !== null),
  };
}

const euro = (x: number) => formatEuro(x >= 10 ? Math.round(x) : Math.round(x * 100) / 100);
const hasRefund = (o: WelcomeOffer) => o.components.some((c) => c.kind === "rimborso" && c.wagering);

/** The answer in two or three sentences: how much, how much to wager, what that costs on average. */
export function offerAnswer(o: WelcomeOffer): string {
  const name = operatorNameFor(o);
  const totals = offerTotals(o, o.sections.includes("sport") ? "sport" : "casino");
  const volume = offerVolume(o);
  const c = offerCost(o);
  const out = [
    `Per l'offerta di benvenuto ${offerKind(o)}, ${name} indica un totale massimo di ${formatEuro(totals.total)}${totals.partLabel ? `, ${totals.partLabel}` : ""}.`,
  ];
  if (volume === null) out.push("Il requisito di giocata non è un semplice multiplo del bonus: è spiegato qui sotto.");
  else
    out.push(
      `Per sbloccare gli importi massimi bisogna giocare ${formatEuro(volume)}${hasRefund(o) ? ", senza contare il rimborso" : ""}.`,
    );
  if (c)
    out.push(
      `In media queste giocate costano circa ${euro(c.cost)}${c.complete ? "" : " per la parte che si può stimare"}, ` +
        (c.cost >= c.cap
          ? `più dei ${formatEuro(c.cap)} che se ne possono ottenere al massimo.`
          : `a fronte di un massimo ottenibile di ${formatEuro(c.cap)}.`),
    );
  return out.join(" ");
}

/** "Il bonus conviene?": the average arithmetic only, never a recommendation to take the offer. */
export function worthAnswer(o: WelcomeOffer): string {
  const c = offerCost(o);
  if (c && c.cost >= c.cap)
    return `In media no: le giocate richieste costano circa ${euro(c.cost)}, più dei ${formatEuro(c.cap)} che se ne possono ottenere al massimo. È una stima con le ipotesi indicate in questa pagina; il risultato del singolo può essere diverso, anche peggiore.`;
  if (c)
    return `Dipende dalle condizioni e da quanto avresti giocato comunque. In media le giocate richieste costano circa ${euro(c.cost)}; ${formatEuro(c.cap)} è il massimo ottenibile, non quanto si riceve di solito, e si può perdere più del costo medio. Non è un motivo per giocare di più.`;
  return "Per queste condizioni non stimiamo un costo medio. Contano la scadenza, gli eventi richiesti e la quota minima: il bonus si può perdere del tutto e non è un motivo per giocare di più.";
}

const oddsText = (x: number) => x.toFixed(2).replace(".", ",");
const PRODUCT: Record<string, string> = { sport: "scommesse", casino: "casinò" };
function limitsOf(c: OfferComponent) {
  const out: string[] = [];
  if (c.minEvents && c.minEvents > 1) out.push(`almeno ${c.minEvents} eventi per scommessa`);
  if (c.minOddsPerEvent) out.push(`quota minima ${oddsText(c.minOddsPerEvent)} per evento`);
  const days = c.wageringDays ?? c.validityDays;
  if (days) out.push(`${days} ${days === 1 ? "giorno" : "giorni"} di tempo`);
  if (c.maxConvertible !== null && c.maxConvertible < c.maxAmount)
    out.push(`al massimo ${formatEuro(c.maxConvertible)} convertibili su ${formatEuro(c.maxAmount)}`);
  return out;
}

/** "Quali limiti ha?": events, odds, time, cap and excluded payment methods, part by part. */
export function limitsAnswer(o: WelcomeOffer): string {
  const parts = o.components
    .map((c) => ({ c, l: limitsOf(c) }))
    .filter(({ l }) => l.length)
    .map(({ c, l }) => `${formatEuro(c.maxAmount)} ${c.kind === "rimborso" ? "di rimborso" : "di bonus"} ${PRODUCT[c.product] ?? c.product}: ${l.join(", ")}`);
  const pay = o.excludedPaymentMethods.length ? ` Metodi di deposito esclusi: ${o.excludedPaymentMethods.join(", ")}.` : "";
  return (parts.length ? `${parts.join("; ")}.` : "Eventi, quote e scadenze non sono indicati come limiti a sé: le regole dell'offerta sono nella sezione dei requisiti.") + pay;
}

/** "Le condizioni sono chiare?": which of the main facts the operator's page does not state. */
export function clarityAnswer(o: WelcomeOffer, verified: string): string {
  const missing = [
    o.minDeposit === null && "il deposito minimo",
    o.depositWithinDays === null && "entro quando depositare",
    o.validUntil === null && "la data di fine dell'offerta",
    o.components.some((c) => c.wagering && !c.wageringDays && !c.validityDays) && "il tempo per completare le giocate",
  ].filter((x): x is string => !!x);
  const list = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} e ${missing[missing.length - 1]}` : missing[0];
  return missing.length
    ? `Nella pagina dell'operatore, letta il ${verified}, non abbiamo trovato indicato: ${list}. Gli altri dati principali ci sono e sono riportati qui.`
    : `Nella pagina dell'operatore, letta il ${verified}, abbiamo trovato deposito minimo, tempi e data di fine dell'offerta: sono riportati qui.`;
}

export function offerMeta(o: WelcomeOffer): RouteMeta {
  const name = operatorNameFor(o);
  const subject = `Bonus ${name} ${offerKind(o)}`;
  const shown = visibleOffers({ includeDrafts: import.meta.env.DEV });
  // two offers shown of the same operator and kind: add the offer's own name to tell them apart
  const twin = shown.some((x) => x.id !== o.id && x.operatorId === o.operatorId && offerKind(x) === offerKind(o));
  const full = `${subject}${twin ? ` (${o.title})` : ""}`;
  if (!shown.some((x) => x.id === o.id))
    return {
      path: offerPath(o),
      title: `${full}: nessuna offerta verificata`,
      description: `Al momento non mostriamo un'offerta di benvenuto ${offerKind(o)} verificata per ${name}. Cosa controllare nei termini ufficiali e dove confrontare le condizioni degli altri operatori.`,
      ...(indexedWithoutOffer(o) ? {} : { index: false }),
    };
  const vol = offerVolume(o);
  const c = offerCost(o);
  return {
    path: offerPath(o),
    title: `${full}: condizioni e ${c ? "costo reale" : "limiti"}`,
    description:
      `Cosa comprende l'offerta di benvenuto ${name}, quanto bisogna giocare` +
      (vol !== null ? ` (fino a ${formatEuro(vol)} in totale)` : "") +
      (c ? `, quanto costa in media (circa ${euro(c.cost)})` : "") +
      ", limiti e termini ufficiali.",
  };
}

/** Pre-render list: every fixed address, with or without an offer to show (never withdrawn ones). */
export const offerRoutes = () => allOffers.filter((o) => o.status !== "ritirata").map(offerMeta);
