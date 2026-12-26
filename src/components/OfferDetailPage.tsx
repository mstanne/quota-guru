// /bonus/<offer id>: one welcome offer explained in plain numbers. Informational page with
// the neutral "Vai al sito" button and the link to the operator's official terms. Data: src/data/offers.json; arithmetic: src/lib/bonusCost.ts.
import { useParams } from "react-router";
import { BookOpen, Calculator, CircleAlert, FileText, Gift, Phone } from "lucide-react";
import { Link } from "../lib/links";
import { usePageMeta } from "../lib/pageMeta";
import { PageHeader, MetaItems } from "./layout/PageHeader";
import { Card } from "./ui/card";
import { NotFoundPage } from "./NotFoundPage";
import { ComponentTable, Fact, OfferPractice } from "./BonusPage";
import { OfferDisclaimer, OperatorCta, OperatorLogo } from "./operator/OperatorUi";
import { OffersSidebar } from "./operator/OffersSidebar";
import { getOperator, isPlaceholder, responsibleGambling as rg } from "../data/operators";
import { formatDate, formatEuro, productLabels, type OfferProduct, type WelcomeOffer } from "../data/offers";
import { BONUS_COST_GUIDE, CASINO_RTP, SPORT_MARGIN_PER_EVENT, componentMath } from "../lib/bonusCost";
import {
  clarityAnswer,
  findOffer,
  findOfferPage,
  limitsAnswer,
  offerAnswer,
  offerCost,
  offerKind,
  offerMeta,
  offerVolume,
  operatorNameFor,
  unavailableReason,
  worthAnswer,
} from "../lib/offerPages";
import { paths } from "../routes";
import { findOperator, offerSiteHref, operatorPath, showsSiteButton } from "../lib/operatorPages";

const SHOW_DRAFTS = import.meta.env.DEV;

export function OfferDetailPage() {
  const { offerta } = useParams();
  const offer = findOfferPage(offerta);
  usePageMeta(offer ? offerMeta(offer) : null);
  if (!offer) return <NotFoundPage />;
  // fixed address: without a verified offer the page stays, but shows no amount and no condition
  return findOffer(offer.id, SHOW_DRAFTS) ? <OfferDetail offer={offer} /> : <OfferUnavailable offer={offer} />;
}

function OfferDetail({ offer }: { offer: WelcomeOffer }) {
  const name = operatorNameFor(offer);
  const operator = getOperator(offer.operatorId);
  const op = { ...operator, name, logoAlt: `Logo ${name}` };
  const products = [...new Set(offer.components.map((c) => c.product))] as OfferProduct[];
  const volume = offerVolume(offer);
  const costs = offer.components.map(componentMath);
  const anyCostAboveCap = costs.some((m) => m.expectedCost !== null && m.expectedCost >= m.cap);
  const total = offerCost(offer);
  const totalCostAboveCap = total !== null && total.cost >= total.cap; // already said in the answer at the top
  const faqs = buildFaq(offer, name, volume);
  const siteButton = (placement: string) =>
    offer.status === "approvata" &&
    showsSiteButton(operator) && (
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <OperatorCta
          placement={placement}
          operator={op}
          href={offerSiteHref(offer, operator)}
          label="Vai al sito"
          className="bg-action hover:bg-action-hover text-action-foreground"
        />
        <OfferDisclaimer termsUrl={offer.termsUrl} operator={offer.operatorId} offer={offer.id} placement={placement} />
      </div>
    );

  return (
    <div className="min-h-screen bg-slate-950">
      <PageHeader
        icon={Gift}
        title={`Bonus ${name} ${offerKind(offer)}: condizioni e ${offerCost(offer) ? "costo reale" : "limiti"}`}
        subtitle={`${offer.title}. Cosa comprende, quanto bisogna giocare per sbloccarla e quanto costa in media farlo, calcolato dai termini pubblicati dall'operatore.`}
        breadcrumb={[{ label: "Offerte", to: paths.bonus }, { label: name }]}
        meta={
          <MetaItems
            items={[
              `Verificata il ${formatDate(offer.verifiedAt)}`,
              !isPlaceholder(operator.admLicense) ? `Concessione ADM ${operator.admLicense}` : "Concessionario ADM",
            ]}
          />
        }
      />
      <div className="container mx-auto px-4 py-10 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8 lg:items-start">
        <div className="min-w-0">
          <div className="space-y-10">
            <section aria-labelledby="sintesi">
              <div className="flex items-start gap-4 mb-4">
                <OperatorLogo operator={op} width={56} height={56} className="rounded-lg" />
                <div>
                  <h2 id="sintesi" className="text-white text-2xl mb-1">
                    In sintesi
                  </h2>
                  <p className="text-white leading-relaxed">{offerAnswer(offer)}</p>
                  <p className="text-slate-300 mt-3">{offer.description}</p>
                </div>
              </div>
              <dl className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <Fact
                  label="Deposito minimo"
                  value={offer.minDeposit !== null ? formatEuro(offer.minDeposit) : "Non indicato"}
                />
                <Fact
                  label="Deposito entro"
                  value={offer.depositWithinDays !== null ? `${offer.depositWithinDays} giorni` : "Non indicato"}
                />
                <Fact
                  label="Giocate richieste in totale"
                  value={volume !== null ? formatEuro(volume) : "Vedi le condizioni"}
                />
                <Fact label="Valida fino al" value={offer.validUntil ? formatDate(offer.validUntil) : "Non indicato"} />
              </dl>
              {siteButton("offer-page-top")}
              {anyCostAboveCap && !totalCostAboveCap && (
                <p className="mt-4 rounded-lg border border-warn/30 bg-warn/10 p-4 text-sm text-slate-200">
                  Per almeno una parte dell'offerta, in media, completare il requisito costa più di quanto si può
                  ottenere. I dettagli sono qui sotto.
                </p>
              )}
            </section>

            <section aria-labelledby="composizione">
              <h2 id="composizione" className="text-white text-2xl mb-2">
                Cosa comprende
              </h2>
              <p className="text-slate-400 text-sm mb-4">
                {products.length > 1
                  ? `L'offerta riunisce bonus per prodotti diversi (${products.map((p) => productLabels[p].toLowerCase()).join(", ")}): ciascuno ha importo e requisiti propri.`
                  : `L'offerta vale per ${productLabels[products[0]].toLowerCase()}.`}
              </p>
              <ComponentTable components={offer.components} showProduct={products.length > 1} />
            </section>

            <section aria-labelledby="in-pratica">
              <h2 id="in-pratica" className="flex items-center gap-2 text-white text-2xl mb-2">
                <Calculator className="w-6 h-6 text-slate-300" aria-hidden="true" />
                Quanto bisogna giocare e quanto costa
              </h2>
              <p className="text-slate-400 text-sm mb-4">
                Ipotesi dichiarate: margine del {Math.round(SPORT_MARGIN_PER_EVENT * 100)}% per evento sulle scommesse
                sportive, ritorno teorico del {Math.round(CASINO_RTP * 100)}% per le slot. Ogni gioco e ogni mercato
                hanno valori propri: con ipotesi diverse i costi cambiano in proporzione.{" "}
                <Link to={BONUS_COST_GUIDE} className="text-action-text hover:text-action-text-hover">
                  Come si calcola
                </Link>
                .
              </p>
              {products.map((p) => (
                <div key={p} className="mb-4">
                  {products.length > 1 && <h3 className="text-white text-lg mb-1">{productLabels[p]}</h3>}
                  <OfferPractice components={offer.components.filter((c) => c.product === p)} className="mt-2" />
                </div>
              ))}
            </section>

            <section aria-labelledby="condizioni">
              <h2 id="condizioni" className="text-white text-2xl mb-4">
                Requisiti ed esclusioni
              </h2>
              <ul className="space-y-2 text-slate-300 text-sm">
                {offer.requirements.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <FileText className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{r}</span>
                  </li>
                ))}
                {offer.excludedPaymentMethods.length > 0 && (
                  <li className="flex items-start gap-2">
                    <FileText className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Metodi di deposito esclusi: {offer.excludedPaymentMethods.join(", ")}</span>
                  </li>
                )}
              </ul>
              {siteButton("offer-page-terms") || (
                <OfferDisclaimer
                  className="mt-4"
                  termsUrl={offer.termsUrl}
                  operator={offer.operatorId}
                  offer={offer.id}
                  placement="offer-page"
                />
              )}
              <p className="mt-2 text-slate-500 text-xs">
                In caso di differenze valgono i termini pubblicati sul sito dell'operatore.
              </p>
            </section>

            <section aria-labelledby="rinunciare">
              <h2 id="rinunciare" className="text-white text-2xl mb-4">
                Quando ha senso rinunciare
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-slate-300">
                <li>Se per completare il requisito dovresti giocare più del budget che ti eri dato.</li>
                <li>Se la scadenza ti costringerebbe a giocare ogni giorno o più in fretta del solito.</li>
                <li>Se la parte che ti interessa è piccola e il resto vale solo su giochi che non usi.</li>
                <li>
                  Se il bonus attivo blocca i prelievi: in genere si può rinunciare dall'area personale, perdendo il
                  bonus e le vincite collegate.
                </li>
              </ul>
            </section>

            <section aria-labelledby="domande">
              <h2 id="domande" className="text-white text-2xl mb-4">
                Domande frequenti
              </h2>
              <div className="space-y-3">
                {faqs.map((f) => (
                  <details key={f.q} className="rounded-lg border border-slate-800 bg-slate-900">
                    <summary className="cursor-pointer p-4 text-white">
                      <span data-faq="q">{f.q}</span>
                    </summary>
                    <p data-faq="a" className="px-4 pb-4 text-slate-300 leading-relaxed">
                      {f.a}
                    </p>
                  </details>
                ))}
              </div>
            </section>

            <nav aria-label="Approfondimenti" className="flex flex-wrap gap-3 text-sm">
              {findOperator(offer.operatorId) && (
                <Link
                  to={operatorPath({ id: offer.operatorId })}
                  className="px-4 py-2 rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
                >
                  Scheda di {name}
                </Link>
              )}
              <Link
                to={paths.bonus}
                className="px-4 py-2 rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
              >
                Tutte le offerte a confronto
              </Link>
              <Link
                to={BONUS_COST_GUIDE}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                Quanto costa davvero un bonus
              </Link>
              <Link
                to="/guide/bonus-requisiti-di-giocata"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                Come leggere i requisiti di giocata
              </Link>
            </nav>

            <ResponsibleBox />
          </div>
        </div>
        <div className="mt-10 lg:mt-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto rounded-xl">
          <OffersSidebar currentOfferId={offer.id} initial={offer.sections.includes("sport") ? "sport" : "casino"} />
        </div>
      </div>
    </div>
  );
}

/** The fixed address while no verified offer can be shown: why, what to check, where to compare. No amounts. */
function OfferUnavailable({ offer }: { offer: WelcomeOffer }) {
  const name = operatorNameFor(offer);
  const kind = offerKind(offer);
  const operator = getOperator(offer.operatorId);
  const real = (v: string) => (isPlaceholder(v) ? "Non indicato" : v);
  const linkCls = "text-action-text hover:text-action-text-hover underline underline-offset-2";
  return (
    <div className="min-h-screen bg-slate-950">
      <PageHeader
        icon={Gift}
        title={`Bonus ${name} ${kind}: nessuna offerta verificata al momento`}
        subtitle={unavailableReason(offer)}
        breadcrumb={[{ label: "Offerte", to: paths.bonus }, { label: name }]}
      />
      <div className="container mx-auto px-4 py-10 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8 lg:items-start">
        <div className="min-w-0 space-y-10">
          <section aria-labelledby="operatore">
            <h2 id="operatore" className="text-white text-2xl mb-4">
              Cosa sappiamo di {name}
            </h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <Fact label="Concessione ADM" value={real(operator.admLicense)} />
              <Fact label="Deposito minimo ordinario" value={real(operator.minDeposit)} />
              <Fact label="Tempi di prelievo" value={real(operator.withdrawalTime)} />
              <Fact label="Offerta di benvenuto" value="In attesa di verifica" />
            </dl>
            <p className="text-slate-300 text-sm mt-4">
              {findOperator(offer.operatorId) && (
                <>
                  Pagamenti, limiti e assistenza sono nella{" "}
                  <Link to={operatorPath({ id: offer.operatorId })} className={linkCls}>
                    scheda di {name}
                  </Link>
                  .{" "}
                </>
              )}
              Le offerte che abbiamo verificato sono nella pagina{" "}
              <Link to={paths.bonus} className={linkCls}>
                offerte di benvenuto a confronto
              </Link>
              .
            </p>
          </section>
          <section aria-labelledby="controllare">
            <h2 id="controllare" className="text-white text-2xl mb-4">
              Cosa controllare nei termini ufficiali
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-slate-300">
              <li>Quanto bisogna giocare in tutto prima di poter prelevare, e in quanti giorni.</li>
              <li>
                {kind === "scommesse"
                  ? "Quanti eventi servono in ogni scommessa e con quale quota minima."
                  : "Su quali giochi vale il bonus e quanto conta ogni euro giocato."}
              </li>
              <li>Qual è l'importo massimo che si può davvero convertire o prelevare.</li>
              <li>Quali metodi di deposito sono esclusi.</li>
            </ul>
            <p className="text-slate-300 text-sm mt-4">
              Come fare il conto: <Link to={BONUS_COST_GUIDE} className={linkCls}>quanto costa davvero un bonus</Link> e{" "}
              <Link to="/guide/bonus-requisiti-di-giocata" className={linkCls}>
                come leggere i requisiti di giocata
              </Link>
              .
            </p>
          </section>
          <ResponsibleBox />
        </div>
        <div className="mt-10 lg:mt-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto rounded-xl">
          <OffersSidebar initial={offer.sections.includes("sport") ? "sport" : "casino"} />
        </div>
      </div>
    </div>
  );
}

function ResponsibleBox() {
  return (
    <Card className="bg-warn/10 border-warn/30">
      <div className="p-6 flex items-start gap-3">
        <CircleAlert className="w-6 h-6 text-slate-300 shrink-0 mt-1" aria-hidden="true" />
        <div>
          <h2 className="text-warn mb-2">Gioco responsabile</h2>
          <p className="text-slate-300 text-sm mb-3">
            Il gioco con vincita in denaro è vietato ai minori di {rg.minAge} anni e può causare dipendenza
            patologica. Un'offerta non è un motivo per giocare: gioca solo somme che puoi permetterti di
            perdere.
          </p>
          <p className="text-slate-400 text-sm flex flex-wrap items-center gap-x-2 gap-y-1">
            <Phone className="w-4 h-4 text-warn" aria-hidden="true" />
            {rg.helplineName} ({rg.helplineOrg}):
            <a href={rg.helplineHref} className="text-white underline underline-offset-2">
              {rg.helplineNumber}
            </a>
            · gratuito e anonimo
          </p>
        </div>
      </div>
    </Card>
  );
}

function buildFaq(offer: WelcomeOffer, name: string, volume: number | null) {
  const out: { q: string; a: string }[] = [];
  const parts = offer.components
    .map((c) => ({ c, m: componentMath(c) }))
    .filter(({ m }) => m.volume !== null && m.volume > m.cap);
  out.push({
    q: `Quanto bisogna giocare per sbloccare il bonus ${name}?`,
    a:
      volume === null
        ? `Non c'è un importo unico, perché il requisito non è un semplice multiplo del bonus. ${offer.description}`
        : `In totale ${formatEuro(volume)} di giocate, sommando le parti dell'offerta che hanno un requisito` +
          (parts.length
            ? `: ${parts.map(({ c, m }) => `${formatEuro(m.volume!)} per ${formatEuro(c.maxAmount)} di bonus ${productLabels[c.product].toLowerCase()}`).join("; ")}.`
            : "."),
  });
  out.push({ q: `Il bonus ${name} conviene?`, a: worthAnswer(offer) });
  out.push({ q: `Quali limiti ha il bonus ${name}?`, a: limitsAnswer(offer) });
  out.push({ q: `Le condizioni del bonus ${name} sono chiare?`, a: clarityAnswer(offer, formatDate(offer.verifiedAt)) });
  out.push({
    q: "Esiste un modo per sbloccarlo senza rischiare?",
    a: "No. Per completare un requisito bisogna giocare, e ogni giocata può essere persa. In media il margine dell'operatore fa perdere una parte di quanto si gioca.",
  });
  out.push({
    q: "Le condizioni possono cambiare?",
    a: `Sì. Le riportiamo come le abbiamo lette il ${formatDate(offer.verifiedAt)}; in caso di differenze valgono i termini pubblicati da ${name}.`,
  });
  return out;
}
