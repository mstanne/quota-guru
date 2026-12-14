// F10: institutional pages (about, contacts, FAQ, methodology, affiliate disclosure, terms, privacy, cookies).
// Texts are TEMPLATES: company data come from src/data/site.ts, and the legal pages (terms, privacy, cookies)
// must be reviewed by a lawyer before publishing.
import { CalibrationSection } from "../predictions/CalibrationChart";
import { PREDICTIONS_LICENSE } from "../../lib/archiveLicense.mjs";
import type { ReactNode } from "react";
import { Link } from "../../lib/links";
import { BookOpen, Cookie, FileText, HelpCircle, Info, Mail, Scale, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PageHeader } from "../layout/PageHeader";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../ui/accordion";
import { ConsentSettingsLink } from "../privacy/ConsentBanner";
import { site, isFilled } from "../../data/site";
import { responsibleGambling as rg } from "../../data/operators";
import { analyticsConfigured, analyticsProvider } from "../../lib/analytics";
import { paths } from "../../routes";
import footballHome from "../../data/football-home.json";
import { archivedTrackRecord, type TrackRecord } from "../../lib/trackRecord";
import { TRACK_RECORD_PATH } from "../../lib/trackRecordMeta";

/** Metodologia: sections about how bookmaker odds are ordered and updated. Hidden until the odds feeds are live. */
const SHOW_ODDS_METHOD = false;

// Model summary written by scripts/derive-football-home.mjs (from football-predictions.json)
const model = (
  footballHome as unknown as {
    model: { results: number; from: string | null; track: { n: number; hits: number; logLoss: number } } | null;
  }
).model;

/** Readable long-form text on the dark theme (no typography plugin needed). */
function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-3xl text-slate-300 leading-relaxed [&_h2]:text-white [&_h2]:text-2xl [&_h2]:mt-10 [&_h2]:mb-4 [&_h3]:text-white [&_h3]:text-lg [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_li]:mb-1.5 [&_a]:text-action-text [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-action-text-hover [&_strong]:text-white">
      {children}
    </div>
  );
}

function InfoLayout({
  title,
  subtitle,
  icon,
  crumb,
  updated = false,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  crumb: string;
  updated?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-950">
      <PageHeader
        icon={icon}
        title={title}
        subtitle={subtitle}
        breadcrumb={[{ label: crumb }]}
        meta={updated ? <span>Ultimo aggiornamento: {site.legalUpdatedAt}</span> : undefined}
      />
      <div className="container mx-auto px-4 py-10">
        <Prose>{children}</Prose>
      </div>
    </div>
  );
}

const Mailto = ({ email }: { email: string }) =>
  isFilled(email) ? (
    <a href={`mailto:${email}`}>{email}</a>
  ) : (
    <span title="Da compilare in src/data/site.ts">{email}</span>
  );

const Company = () => (
  <>
    <strong>{site.company}</strong>
    {isFilled(site.address) && <>, {site.address}</>}
    {isFilled(site.vatNumber) && <>, P. IVA {site.vatNumber}</>}
  </>
);

// ---------------------------------------------------------------------------------------------

/** Archived predictions (src/data/track-record.json): how many and since when, for the about page. */
function archiveFacts() {
  const sports = (["calcio", "nba", "nazionali"] as const).map((k) => archivedTrackRecord(k)).filter((r): r is TrackRecord => !!r);
  const n = sports.reduce((t, r) => t + r.all.n, 0);
  const hits = sports.reduce((t, r) => t + r.all.hits, 0);
  const since = sports.map((r) => r.since).filter((d): d is string => !!d).sort()[0] ?? null;
  return { n, hits, since };
}
const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Rome" });

export function ChiSiamoPage() {
  const a = archiveFacts();
  return (
    <InfoLayout title="Chi siamo" icon={Info} crumb="Chi siamo" subtitle="Cos'è QuotaGuru, come nasce il modello e come lavoriamo">
      <p>
        {site.name} (anche Quota Guru), {site.tagline}, è un sito italiano di pronostici sportivi basati sui dati. Per ogni
        partita di calcio e NBA pubblichiamo la probabilità di ogni esito calcolata da modelli statistici, con le
        motivazioni della stima, e teniamo un bilancio pubblico di tutti i pronostici passati, giusti e sbagliati. Per il
        tennis stimiamo chi vince tra due giocatori dei top 100 ATP e WTA.
      </p>
      <p>
        Accanto ai pronostici ci sono calendari, risultati, classifiche, statistiche di squadre e giocatori, i consigli per
        il fantacalcio, le guide dell'Academy e le schede degli operatori di gioco con concessione dell'{rg.regulatorName}.
        Non accettiamo giocate, non gestiamo conti di gioco e non siamo un concessionario: le scommesse si effettuano
        esclusivamente sui siti degli operatori autorizzati.
      </p>

      <h2>Come nasce il modello</h2>
      <p>
        QuotaGuru nasce da una domanda semplice: quanto è davvero probabile un risultato, se si guardano solo i numeri?
        Per rispondere servivano tre cose: un modello che si potesse spiegare, dati affidabili e la disponibilità a
        mostrare ogni errore.
      </p>
      <ul>
        <li>
          <strong>Ottobre 2026.</strong> Il sito va online con calendari, risultati e classifiche. Il 25 ottobre arrivano i
          primi modelli: per il calcio un modello di Poisson con la correzione di Dixon-Coles, che stima la forza in
          attacco e in difesa di ogni squadra dai risultati delle ultime stagioni, dando più peso alle partite recenti; per
          l'NBA un modello a punti segnati e subiti; per il tennis un calcolatore testa a testa partito dalle classifiche
          ATP e WTA.
        </li>
        <li>
          <strong>27 ottobre 2026.</strong> Comincia l'archivio di ogni pronostico pubblicato (sotto).
        </li>
        <li>
          <strong>Novembre 2026.</strong> I dati passano ai piani professionali di API-Football e API-NBA, con un archivio
          storico di più stagioni per stimare meglio la forza delle squadre. Il modello delle nazionali diventa separato da
          quello dei club; si aggiungono Under/Over, Goal/No goal, multigol, corner e cartellini, i marcatori, le
          proiezioni di fine stagione e la difficoltà del calendario, il ranking delle squadre e i consigli per il
          fantacalcio, tutti calcolati con le stesse stime.
        </li>
      </ul>
      <p>
        Il modello non conosce infortuni dell'ultima ora, motivazioni o scelte degli allenatori che i dati non mostrano
        ancora: per questo pubblichiamo probabilità, non certezze. Come funziona nel dettaglio, con i suoi limiti, è
        spiegato nella pagina <Link to={`${paths.metodologia}#pronostici`}>Metodologia</Link>.
      </p>

      <h2>L'archivio dei pronostici</h2>
      <p>
        Dal {a.since ? longDate(a.since) : "27 ottobre 2026"} ogni pronostico pubblicato viene salvato prima della partita,
        con l'ora di pubblicazione. Fino al calcio d'inizio può essere aggiornato (nuovi dati, formazioni), poi viene
        bloccato e non cambia più: gli si aggiunge solo il risultato finale. Nessun pronostico viene cancellato, nemmeno
        quelli sbagliati.
        {a.n > 0
          ? ` Oggi l'archivio conta ${a.n.toLocaleString("it-IT")} pronostici già giudicati, con l'esito indicato come più probabile verificato ${a.hits.toLocaleString("it-IT")} volte (${Math.round((a.hits / a.n) * 100)}%).`
          : ""}
      </p>
      <p>
        L'archivio è pubblico: le percentuali per competizione e per mese e il confronto tra probabilità stimate e
        risultati sono nel <Link to={TRACK_RECORD_PATH}>bilancio dei pronostici</Link>, e i file completi si possono
        scaricare da lì. La cronologia di ogni salvataggio è conservata con data e ora, così chiunque può verificare che
        un pronostico sia stato pubblicato prima della partita. I pronostici sono rilasciati con licenza{" "}
        <a href={PREDICTIONS_LICENSE.url} rel="license noopener" target="_blank">
          {PREDICTIONS_LICENSE.name}
        </a>
        .
      </p>

      <h2>Come lavoriamo</h2>
      <ul>
        <li>
          <strong>I numeri prima delle opinioni.</strong> Ogni probabilità viene dal modello, non da sensazioni; i testi
          delle partite spiegano i numeri, non li cambiano.
        </li>
        <li>
          <strong>Anche gli errori sono pubblici.</strong> Il bilancio conta allo stesso modo pronostici giusti e
          sbagliati; non parliamo mai di pronostici "sicuri".
        </li>
        <li>
          <strong>Separati dagli operatori.</strong> Gli operatori non possono pagare per un pronostico, per cambiarne le
          probabilità o per comparire nei contenuti informativi; i rapporti commerciali sono descritti nella{" "}
          <Link to={paths.affiliazione}>dichiarazione di affiliazione</Link>. Sul canale Telegram e nei pronostici non
          promuoviamo operatori né offerte.
        </li>
        <li>
          <strong>Dati di fonti verificabili.</strong> Calendari, risultati, formazioni e statistiche arrivano da
          API-Football e API-NBA (API-Sports), le classifiche ATP e WTA del tennis da BALLDONTLIE. Le pagine dicono quando
          sono state aggiornate l'ultima volta.
        </li>
        <li>
          <strong>Correzioni.</strong> Se trovi un dato sbagliato scrivici dalla pagina <Link to={paths.contatti}>contatti</Link>:
          lo correggiamo, ma i pronostici già archiviati restano come sono stati pubblicati.
        </li>
      </ul>

      <h2>Gioco responsabile</h2>
      <p>
        Il gioco con vincita in denaro è vietato ai minori di {rg.minAge} anni e può causare dipendenza. Se hai bisogno
        di aiuto puoi chiamare il {rg.helplineName} ({rg.helplineOrg}):{" "}
        <a href={rg.helplineHref}>{rg.helplineNumber}</a>, gratuito e anonimo.
      </p>
      <h2>Chi c'è dietro</h2>
      <p>
        Il sito è gestito da <Company />. Per qualsiasi richiesta: <Link to={paths.contatti}>contatti</Link>.
      </p>
    </InfoLayout>
  );
}

export function ContattiPage() {
  return (
    <InfoLayout title="Contatti" icon={Mail} crumb="Contatti" subtitle="Segnalazioni, richieste e collaborazioni">
      <p>
        Per segnalare un errore nelle quote o nei dati, chiedere una correzione o proporre una collaborazione scrivi a{" "}
        <Mailto email={site.email} />. Rispondiamo di solito entro due giorni lavorativi.
      </p>
      <ul>
        <li>
          <strong>Quota o dato sbagliato:</strong> indica la pagina, l'evento e l'orario in cui l'hai visto.
        </li>
        <li>
          <strong>Privacy e dati personali:</strong> <Mailto email={site.privacyEmail} />.
        </li>
        {isFilled(site.pec) && (
          <li>
            <strong>PEC:</strong> {site.pec}.
          </li>
        )}
      </ul>
      <p>
        Non possiamo intervenire su conti di gioco, depositi, prelievi o giocate: per questi casi contatta direttamente
        l'assistenza dell'operatore.
      </p>
      <h2>Hai bisogno di aiuto con il gioco?</h2>
      <p>
        {rg.helplineName} ({rg.helplineOrg}): <a href={rg.helplineHref}>{rg.helplineNumber}</a>, gratuito e anonimo.
      </p>
      <h2>Dati societari</h2>
      <p>
        <Company />
      </p>
    </InfoLayout>
  );
}

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: "Posso scommettere su questo sito?",
    a: "No. Il sito confronta quote e offerte ma non accetta giocate: le scommesse si effettuano solo sui siti degli operatori autorizzati.",
  },
  {
    q: "Quanto sono aggiornate le quote?",
    a: "Ogni quota mostra l'orario dell'ultimo aggiornamento ricevuto dall'operatore. Le quote cambiano spesso: verifica sempre il valore sul sito dell'operatore prima di giocare.",
  },
  {
    q: "Perché un operatore compare prima di un altro?",
    a: (
      <>
        Le quote sono ordinate dalla più alta alla più bassa; a parità di valore l'ordine è alfabetico. Nessun operatore
        può pagare per una posizione migliore. Dettagli nella pagina <Link to={paths.metodologia}>Metodologia</Link>.
      </>
    ),
  },
  {
    q: "Il sito guadagna dagli operatori?",
    a: (
      <>
        Sì, può ricevere un compenso quando un utente visita il sito di un operatore dai nostri link. Lo spieghiamo
        nella <Link to={paths.affiliazione}>dichiarazione di affiliazione</Link>; il compenso non influisce sull'ordine
        dei risultati.
      </>
    ),
  },
  {
    q: "Gli operatori presenti sono legali?",
    a: `Mostriamo solo operatori con concessione dell'${rg.regulatorName}; il numero di concessione è indicato nella scheda di ogni operatore e si può verificare sul sito adm.gov.it.`,
  },
  {
    q: "Come vengono calcolati i pronostici?",
    a: (
      <>
        Con un modello statistico (Poisson con correzione Dixon-Coles) che stima la forza in attacco e in difesa di
        ogni squadra dai risultati delle ultime stagioni; per l'NBA da punti segnati e subiti; per il tennis la forza
        dei giocatori parte dalle classifiche ATP e WTA. Sono probabilità, non certezze né consigli di gioco: i dettagli
        sono nella pagina <Link to={`${paths.metodologia}#pronostici`}>Metodologia</Link>.
      </>
    ),
  },
  {
    q: "Da dove arrivano calendario, risultati e classifiche del calcio?",
    a: "Da API-Football (API-Sports). Calendario e classifiche si aggiornano più volte al giorno; mentre si gioca punteggi e classifiche vengono aggiornati ogni 15 minuti circa. I risultati non sono in tempo reale: per seguire una partita minuto per minuto, nella sua pagina puoi aprire i dati live di SofaScore.",
  },
  {
    q: "Ho bisogno di aiuto con il gioco: a chi posso rivolgermi?",
    a: (
      <>
        Al {rg.helplineName} ({rg.helplineOrg}): <a href={rg.helplineHref}>{rg.helplineNumber}</a>, gratuito e anonimo.
      </>
    ),
  },
];

export function FaqPage() {
  return (
    <InfoLayout
      title="Domande frequenti"
      icon={HelpCircle}
      crumb="FAQ"
      subtitle="Le risposte alle domande più comuni sul sito"
    >
      <h2 className="sr-only">Elenco delle domande</h2>
      <Accordion type="single" collapsible className="not-prose">
        {FAQ.map((f, i) => (
          <AccordionItem key={i} value={`faq-${i}`} className="border-slate-800">
            <AccordionTrigger className="text-white text-base hover:no-underline hover:text-white">
              <span data-faq="q">{f.q}</span>
            </AccordionTrigger>
            <AccordionContent data-faq="a" className="text-slate-300 text-base">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <p className="mt-8">
        Non trovi la risposta? <Link to={paths.contatti}>Scrivici</Link>.
      </p>
    </InfoLayout>
  );
}

export function MetodologiaPage() {
  return (
    <InfoLayout
      title="Metodologia"
      icon={Scale}
      crumb="Metodologia"
      subtitle="Come raccogliamo e confrontiamo quote, offerte e informazioni sugli operatori"
      updated
    >
      <h2>Quali operatori</h2>
      <p>
        Compaiono solo operatori con concessione dell'{rg.regulatorName} valida. La concessione viene verificata
        sull'elenco ufficiale all'inserimento dell'operatore e periodicamente in seguito.
      </p>
      <h2>Da dove arrivano i dati</h2>
      <ul>
        <li>
          <strong>Quote:</strong> fornite dagli operatori stessi tramite feed, e controllate automaticamente (formato,
          scadenza, coerenza) prima della pubblicazione.
        </li>
        <li>
          <strong>Offerte di benvenuto:</strong> rilevate dalla redazione sulle pagine ufficiali degli operatori e
          ricontrollate periodicamente; ogni offerta riporta la data dell'ultima verifica.
        </li>
        <li>
          <strong>Calendario, risultati, classifiche e rose:</strong> calcio da API-Football e NBA da API-NBA, entrambe
          di API-Sports. I risultati delle stagioni passate usati dai modelli dei pronostici arrivano dalle stesse API
          o, per alcune stagioni passate del calcio, da openfootball (dati di pubblico dominio).
        </li>
      </ul>
      <h2 id="pronostici">Pronostici del calcio</h2>
      <p>
        Le probabilità mostrate nelle pagine delle partite sono calcolate da un modello statistico, senza intervento
        della redazione e senza alcun rapporto con gli operatori.
      </p>
      <ul>
        <li>
          <strong>Il modello:</strong> per ogni squadra stima una forza in attacco e una in difesa partendo dai gol
          segnati e subiti nelle ultime due stagioni e in quella in corso; le partite recenti contano di più (il peso
          di una partita si dimezza dopo un anno). Si aggiungono il fattore campo di ogni campionato e, per le coppe
          europee, la differenza di livello fra i campionati.
        </li>
        <li>
          <strong>Le nazionali:</strong> hanno un modello a parte, uguale nel metodo ma stimato solo sulle partite fra
          nazionali degli ultimi anni (Mondiali, Europei, Nations League, qualificazioni, tornei continentali e
          amichevoli). Le nazionali giocano poche partite, quindi il modello ricorda più a lungo (il peso di una
          partita si dimezza dopo tre anni), le amichevoli contano meno delle partite ufficiali, il fattore campo vale
          solo quando si gioca nel proprio Paese e il livello delle confederazioni (UEFA, CONMEBOL e le altre) si
          ricava dalle partite fra squadre di continenti diversi. Il bilancio dei pronostici delle nazionali è tenuto
          separato da quello dei club.
        </li>
        <li>
          <strong>Dai gol attesi alle probabilità:</strong> i gol attesi delle due squadre diventano una distribuzione
          di Poisson per ciascuna, con la correzione di Dixon e Coles per i risultati con pochi gol. Da qui si
          ricavano 1X2, doppia chance, over/under, goal/no goal e i risultati esatti più probabili.
        </li>
        <li>
          <strong>Altri mercati:</strong> dalla stessa tabella delle probabilità di ogni risultato (0-0, 1-0, 1-1…) si
          ricavano anche multigol, gol delle singole squadre, pari/dispari, margine di vittoria, vittoria senza subire
          gol, handicap europeo e asiatico, draw no bet e le combo. Tutti valgono sul risultato dei 90 minuti.
        </li>
        <li>
          <strong>Primo tempo:</strong> nell'archivio delle ultime stagioni circa il 44% dei gol arriva nel primo tempo.
          I gol di ciascun tempo sono stimati come quella quota dei gol attesi, con i due tempi indipendenti; da qui
          esito e under/over di ogni tempo, tempo con più gol e parziale/finale (ricalibrato sull'1X2 finale).
        </li>
        <li>
          <strong>Corner e cartellini:</strong> lo stesso modello delle squadre (attacco, difesa, fattore campo, partite
          recenti più importanti) stimato sui corner battuti e sui cartellini ricevuti (gialli e rossi) delle ultime tre
          stagioni, dalle statistiche ufficiali delle partite. I corner variano più di un conteggio regolare e la
          distribuzione ne tiene conto. Verificato sulle partite della stagione 2026-27: sui cartellini il modello è
          nettamente più preciso della media del campionato, sui corner solo di poco. Non conosce l'arbitro. Solo
          per i club con abbastanza partite con statistiche.
        </li>
        <li>
          <strong>Marcatori:</strong> per ogni giocatore di movimento si stimano i gol ogni 90 minuti (stagione in corso,
          più metà del peso alla scorsa, avvicinati alla media del suo ruolo quando ha giocato poco) e i minuti attesi
          (quota dei minuti della squadra e ultime presenze; meno se non gioca da tre settimane, nessuno se è segnalato
          assente). I gol attesi della squadra dal modello vengono divisi in proporzione; la probabilità di segnare
          almeno un gol è 1 − e<sup>−gol attesi del giocatore</sup>. Non conosce le formazioni ufficiali.
        </li>
        <li>
          <strong>Schedina:</strong> la probabilità che si verifichino tutti gli esiti è il prodotto delle probabilità
          delle singole partite, considerate indipendenti. Più esiti della stessa partita invece dipendono l'uno
          dall'altro (chi fa Over 2,5 ha più probabilità di fare anche Goal): per loro la probabilità si calcola
          insieme, sommando i risultati in cui si verificano tutti. Draw no bet e handicap asiatico prevedono il
          rimborso della puntata e per questo non si aggiungono alla schedina.
        </li>
        <li>
          <strong>Affidabilità:</strong> alta, media o bassa a seconda di quante partite recenti il modello ha sulle due
          squadre. Se una squadra ha troppo pochi dati (per esempio un club alla prima partita europea contro squadre che
          non seguiamo) il pronostico non viene pubblicato.
        </li>
        <li>
          <strong>Proiezioni e classifiche del modello:</strong> le partite che restano di un campionato (e della fase
          campionato delle coppe europee, poi i turni a eliminazione diretta) vengono simulate 10.000 volte con le stesse
          probabilità dei pronostici: da qui punti attesi, probabilità di ogni zona della classifica e di ogni turno. I
          punti attesi dagli xG sono quelli che una squadra avrebbe se le occasioni create e concesse fossero finite in
          gol con la frequenza abituale; la difficoltà del calendario sono i punti a partita che una squadra media
          farebbe contro gli stessi avversari; il{" "}
          <Link to="/calcio/ranking-squadre">ranking delle squadre</Link> confronta le forze di attacco e difesa di tutti
          i club su una sola scala.
        </li>
        <li>
          <strong>Cosa non sa:</strong> infortuni, squalifiche, turnover, motivazioni e meteo. Per questo le
          probabilità vanno lette come un punto di partenza, non come una previsione certa.
        </li>
        <li>
          <strong>Verifica:</strong> per le partite già giocate la pagina mostra il pronostico calcolato prima del
          calcio d'inizio e se si è rivelato corretto.
          {model && model.track.n > 0 && (
            <>
              {" "}
              Sulle ultime {model.track.n} partite l'esito indicato come più probabile si è verificato{" "}
              {Math.round((model.track.hits / model.track.n) * 100)} volte su 100.
            </>
          )}
        </li>
        <li>
          <strong>Archivio dei pronostici pubblicati:</strong> a ogni aggiornamento del sito (ogni 3 ore e, durante le partite, ogni 15 minuti circa) il pronostico
          di ogni partita ancora da giocare viene salvato in un archivio. Fino al calcio d'inizio può essere sostituito
          da una versione più recente; dal calcio d'inizio in poi resta bloccato e gli si aggiunge solo il risultato.
          Le pagine delle partite giocate mostrano il pronostico archiviato con la data di pubblicazione, e il bilancio
          dei pronostici si basa sull'archivio appena contiene abbastanza partite. L'archivio completo si può
          scaricare in formato JSON:{" "}
          <a href="/dati/archivio-pronostici-calcio.json" className="text-action-text hover:text-action-text-hover" download>
            archivio dei pronostici del calcio
          </a>
          .
        </li>
      </ul>
      <h2 id="pronostici-basket">Pronostici del basket (NBA)</h2>
      <ul>
        <li>
          <strong>Il modello:</strong> per ogni squadra stima quanti punti segna e quanti ne concede rispetto alla media,
          dai punteggi della stagione in corso e di quella precedente (il peso di una partita si dimezza dopo tre mesi).
          Si aggiungono il fattore campo e lo svantaggio di chi gioca la seconda partita in due giorni.
        </li>
        <li>
          <strong>Dalle squadre al pronostico:</strong> lo scarto e il totale dei punti seguono una distribuzione normale
          intorno ai valori attesi, con una variabilità misurata sui risultati reali. Da qui si ricavano la probabilità
          di vittoria, lo scarto e i punti totali.
        </li>
        <li>
          <strong>Punti delle squadre e primo tempo:</strong> i punti di ciascuna squadra hanno la variabilità che
          deriva da quelle di scarto e totale. Per il primo tempo, dall'archivio NBA 2023-2026: metà dei punti, scarto
          atteso circa metà di quello finale, variabilità pari a tre quarti (scarto) e due terzi (totale) di quella
          della partita intera.
        </li>
        <li>
          <strong>Classifica e proiezione:</strong> le partite di stagione regolare che restano, il play-in e i playoff
          (serie al meglio delle 7) vengono simulati 10.000 volte con le probabilità dei pronostici, aggiungendo per ogni
          squadra un margine di incertezza sulla sua forza: da qui vittorie attese e probabilità di playoff, finale e
          titolo nella <Link to="/basket/nba/classifica">classifica NBA</Link>.
        </li>
        <li>
          <strong>Giocatori:</strong> per la prossima partita, le medie della stagione e delle ultime 10 partite adattate
          ai punti attesi della squadra (punti e triple) e al ritmo atteso della partita (rimbalzi e assist); la
          probabilità di arrivare a una cifra tonda usa la variabilità delle sue partite. Solo per chi gioca almeno 15
          minuti a partita ed è sceso in campo di recente.
        </li>
        <li>
          <strong>Cosa non sa:</strong> infortuni, assenze, turni di riposo programmati e cambi di roster: a inizio
          stagione, quando contano molto le partite dell'anno prima, l'affidabilità è più bassa.
        </li>
        <li>
          <strong>Verifica:</strong> sulle stagioni NBA 2018-2024 l'esito indicato come più probabile si è verificato
          circa 65 volte su 100.
        </li>
        <li>
          <strong>Archivio:</strong> come per il calcio, ogni pronostico pubblicato viene archiviato prima della palla a
          due e non viene più modificato. L'archivio completo si può scaricare in formato JSON:{" "}
          <a href="/dati/archivio-pronostici-nba.json" className="text-action-text hover:text-action-text-hover" download>
            archivio dei pronostici NBA
          </a>
          .
        </li>
      </ul>
      <p>
        I pronostici degli archivi sono rilasciati con licenza{" "}
        <a href={PREDICTIONS_LICENSE.url} rel="license noopener" target="_blank">
          {PREDICTIONS_LICENSE.name}
        </a>{" "}
        (riuso non commerciale citando QuotaGuru); i dati delle partite contenuti negli stessi file provengono da
        API-Football e non possono essere riprodotti. Il riepilogo è nel{" "}
        <Link to="/bilancio-pronostici">bilancio dei pronostici</Link>.
      </p>
      <CalibrationSection />
      <h2 id="pronostici-tennis">Pronostici del tennis</h2>
      <ul>
        <li>
          <strong>Forza dei giocatori:</strong> ogni giocatore ha un punteggio di tipo Elo. Finché non sono disponibili i
          risultati delle singole partite, il punteggio deriva dai punti della classifica ATP o WTA: con il doppio dei
          punti dell'avversario si vince circa 2 partite su 3 al meglio dei 3 set. Quando i risultati saranno
          disponibili, il punteggio verrà aggiornato partita per partita e separatamente per cemento, terra ed erba.
        </li>
        <li>
          <strong>Dai giocatori ai set:</strong> dalla probabilità di vincere la partita si ricava quella di vincere un
          set, che varia un po' da una partita all'altra (le giornate buone e quelle storte). Da qui si calcolano il
          risultato in set, il numero di set e il formato al meglio dei 5, in cui il favorito vince più spesso.
        </li>
        <li>
          <strong>Cosa non sa:</strong> forma recente, infortuni, stanchezza, precedenti diretti e, per ora, la
          superficie.
        </li>
      </ul>
      <h2 id="quota-equa">Quota equa</h2>
      <p>
        Accanto a ogni probabilità mostriamo la <strong>quota equa</strong>, cioè 1 ÷ la probabilità stimata dal
        modello: il prezzo che avrebbe quell'esito senza il margine dell'operatore (una probabilità del 40% corrisponde
        a una quota equa di 2,50). È un modo diverso di leggere lo stesso numero, non una quota offerta da un operatore.
        Non indichiamo giocate "di valore": il confronto con le quote di mercato richiede che il modello sia più preciso
        del mercato, cosa che va verificata sul{" "}
        <a href="#calibrazione">bilancio dei pronostici passati</a>. Approfondimento:{" "}
        <Link to="/guide/quota-equa-e-valore-atteso">quota equa e valore atteso</Link>.
      </p>
      <p>
        Le offerte, i requisiti di giocata e il loro costo medio sono spiegati nella pagina{" "}
        <Link to={paths.bonus}>offerte di benvenuto</Link>, con le ipotesi usate per i calcoli.
      </p>
      <p>
        I pronostici non sono consigli di gioco e non garantiscono alcuna vincita. Il gioco è vietato ai minori e può
        causare dipendenza.
      </p>
      {SHOW_ODDS_METHOD && (
        <>
          <h2>Come ordiniamo le quote</h2>
          <p>
            Per ogni esito la quota più alta è evidenziata come <strong>quota migliore</strong>. Le righe sono ordinate
            per valore; a parità di valore l'ordine è alfabetico. Gli operatori non possono acquistare posizioni, colori
            o etichette. Le quote non aggiornate di recente o sospese non partecipano al calcolo della migliore.
          </p>
          <h2>Aggiornamento</h2>
          <p>
            Ogni quota riporta l'orario dell'ultimo aggiornamento ricevuto. Le quote cambiano di continuo: il valore
            valido è sempre quello mostrato sul sito dell'operatore al momento della giocata.
          </p>
        </>
      )}
      <h2>Offerte</h2>
      <p>
        Le condizioni delle offerte (importo di ciascuna parte, deposito minimo, requisiti di giocata, scadenze) sono
        riportate in campi separati per permettere un confronto oggettivo. Quando un operatore indica un totale che somma
        bonus su prodotti diversi, mostriamo separatamente la parte utilizzabile su ciascun prodotto. Le offerte non
        verificate di recente o scadute non vengono mostrate.
      </p>
      <h2>Operatori</h2>
      <p>
        Non assegniamo voti o classifiche agli operatori: nella pagina degli operatori compaiono in ordine alfabetico,
        con caratteristiche, metodi di pagamento e condizioni rilevate dai loro siti.
      </p>
      <h2>Errori</h2>
      <p>
        Se noti un dato sbagliato <Link to={paths.contatti}>segnalacelo</Link>: lo verifichiamo e lo correggiamo.
      </p>
    </InfoLayout>
  );
}

export function AffiliazionePage() {
  return (
    <InfoLayout title="Dichiarazione di affiliazione" icon={FileText} crumb="Affiliazione" updated>
      <p>
        Alcuni link presenti sul sito, in particolare i pulsanti &laquo;Vai al sito&raquo;, sono link di affiliazione:
        se visiti il sito di un operatore da questi link, {site.name} può ricevere un compenso dall'operatore. Per te
        non cambia nulla e non comporta alcun costo.
      </p>
      <p>
        Il compenso <strong>non influisce</strong> sull'ordine delle quote, sull'evidenza della quota migliore né sul
        modo in cui presentiamo operatori e offerte, che seguono i criteri descritti nella pagina{" "}
        <Link to={paths.metodologia}>Metodologia</Link>. I link di affiliazione sono marcati come sponsorizzati per i
        motori di ricerca.
      </p>
    </InfoLayout>
  );
}

export function TerminiPage() {
  return (
    <InfoLayout title="Termini e condizioni d'uso" icon={BookOpen} crumb="Termini e condizioni" updated>
      <h2>1. Chi gestisce il sito</h2>
      <p>
        Il sito {site.name} è gestito da <Company /> (di seguito &laquo;il Gestore&raquo;). Contatti:{" "}
        <Mailto email={site.email} />.
      </p>
      <h2>2. Cosa offre il sito</h2>
      <p>
        Il sito fornisce informazioni di confronto su quote, offerte e caratteristiche di operatori di gioco
        autorizzati, oltre a dati sportivi. Il sito non raccoglie giocate, non gestisce conti di gioco e non è un
        concessionario.
      </p>
      <h2>3. Accesso riservato ai maggiorenni</h2>
      <p>I contenuti riguardano giochi con vincita in denaro e sono destinati a persone di almeno {rg.minAge} anni.</p>
      <h2>4. Accuratezza delle informazioni</h2>
      <p>
        Il Gestore cura l'aggiornamento dei dati ma non può garantirne la completa esattezza in ogni momento: quote e
        condizioni sono stabilite dagli operatori e possono cambiare senza preavviso. Prima di giocare verifica sempre
        le informazioni sul sito dell'operatore, che prevalgono su quelle mostrate qui.
      </p>
      <h2>5. Link a siti di terzi</h2>
      <p>
        Il sito contiene link a siti di operatori e di terzi, sui quali il Gestore non ha controllo. L'uso di tali siti
        è regolato dai rispettivi termini. Alcuni link sono di affiliazione: vedi la{" "}
        <Link to={paths.affiliazione}>dichiarazione di affiliazione</Link>.
      </p>
      <h2>6. Proprietà intellettuale</h2>
      <p>
        Testi, grafica e codice del sito appartengono al Gestore o ai rispettivi titolari. Marchi e loghi degli
        operatori e delle squadre appartengono ai legittimi proprietari e sono usati a fini identificativi. Dati
        di calcio e NBA forniti da API-Sports.
      </p>
      <h2>7. Limitazione di responsabilità</h2>
      <p>
        Nei limiti consentiti dalla legge, il Gestore non risponde di decisioni di gioco prese sulla base delle
        informazioni del sito, né di interruzioni o errori del servizio.
      </p>
      <h2>8. Modifiche</h2>
      <p>I presenti termini possono essere aggiornati; la data dell'ultima modifica è indicata in alto.</p>
      <h2>9. Legge applicabile</h2>
      <p>
        Si applica la legge italiana. Per le controversie con i consumatori è competente il foro del luogo di
        residenza o di domicilio del consumatore.
      </p>
    </InfoLayout>
  );
}

/** Statistics provider as named in the legal pages (from the build configuration, see lib/analytics.ts). */
const STATS = {
  ga4: {
    name: "Google Analytics 4",
    company: "Google Ireland Limited (Gordon House, Barrow Street, Dublino 4, Irlanda)",
    outsideEu:
      "Google Analytics 4 può trasferire dati verso server di Google LLC negli Stati Uniti. Il trasferimento si basa sulla decisione di adeguatezza della Commissione europea del 10 luglio 2023 (EU-US Data Privacy Framework), a cui Google LLC aderisce, e sulle clausole contrattuali standard previste dai termini di Google.",
    retention: "14 mesi (impostazione di conservazione dei dati di Google Analytics)",
  },
  plausible: {
    name: "Plausible Analytics",
    company: "Plausible Insights OÜ (Estonia)",
    outsideEu: "Plausible Analytics conserva i dati su server nell'Unione europea.",
    retention: "per la durata del servizio, solo in forma aggregata",
  },
} as const;
const stats = analyticsProvider ? STATS[analyticsProvider] : null;

/** What the statistics tool records, in plain words (keep in sync with the events in lib/analytics.ts). */
function StatsEvents() {
  return (
    <ul>
      <li>pagine visitate, pagina di provenienza, tipo di dispositivo e browser, paese e città approssimativi;</li>
      <li>clic sui pulsanti verso i siti degli operatori e sui link a termini e condizioni delle offerte;</li>
      <li>filtri e sezioni scelti, guide lette fino in fondo;</li>
      <li>clic sul numero del servizio di aiuto per il gioco problematico, contati senza altri dati.</li>
    </ul>
  );
}

export function PrivacyPage() {
  return (
    <InfoLayout title="Informativa privacy" icon={ShieldCheck} crumb="Privacy" updated>
      <p>Informativa ai sensi degli artt. 13 e 14 del Regolamento (UE) 2016/679 (GDPR).</p>
      <h2>Titolare del trattamento</h2>
      <p>
        <Company />. Contatto privacy: <Mailto email={site.privacyEmail} />.
      </p>
      <h2>Quali dati trattiamo</h2>
      <ul>
        <li>
          <strong>Dati tecnici di navigazione</strong> (indirizzo IP, browser, pagine richieste) trattati dai server che
          ospitano il sito per garantirne il funzionamento e la sicurezza.
        </li>
        <li>
          <strong>Preferenze salvate nel browser</strong>: conferma della maggiore età e scelte sui cookie. Restano sul tuo dispositivo.
        </li>
        <li>
          <strong>Statistiche di utilizzo</strong>, solo se hai dato il consenso
          {stats ? <> e tramite {stats.name}</> : null}. Vedi la <Link to={paths.cookie}>cookie policy</Link>.
          {stats && <StatsEvents />}
        </li>
        <li>
          <strong>Dati che ci invii</strong> scrivendoci (indirizzo email e contenuto del messaggio).
        </li>
      </ul>
      <h2>Finalità e basi giuridiche</h2>
      <ul>
        <li>Fornire il sito e garantirne la sicurezza: legittimo interesse del Titolare.</li>
        <li>Statistiche di utilizzo: consenso, revocabile in qualsiasi momento.</li>
        <li>Rispondere alle richieste: esecuzione di misure richieste dall'interessato.</li>
        <li>Adempiere a obblighi di legge: obbligo legale.</li>
      </ul>
      <h2>Destinatari</h2>
      <p>
        Fornitori che trattano dati per conto del Titolare come responsabili del trattamento: hosting e distribuzione
        del sito, dei video e dei dati delle partite in diretta (Cloudflare, Inc.), posta elettronica con cui
        rispondiamo alle richieste (Gmail, servizio di Google)
        {stats ? <> e statistiche ({stats.name}, fornito da {stats.company})</> : null}. Non vendiamo dati a terzi e
        non li condividiamo con gli operatori di gioco.
      </p>
      <h2>Trasferimenti fuori dall'UE</h2>
      <p>
        Cloudflare, Inc. ha sede negli Stati Uniti: i dati tecnici di navigazione possono essere trattati su server
        fuori dall'Unione europea. Lo stesso vale per i messaggi email gestiti da Google. I trasferimenti si basano
        sulla decisione di adeguatezza della Commissione europea del 10 luglio 2023 (EU-US Data Privacy Framework), a
        cui Cloudflare, Inc. e Google LLC aderiscono, e sulle clausole contrattuali standard.
        {stats ? <> {stats.outsideEu}</> : null}
      </p>
      <h2>Conservazione</h2>
      <p>
        Dati tecnici: il Gestore non li conserva; restano nei registri dei server di Cloudflare, per finalità di
        sicurezza, per il tempo indicato nell'informativa privacy di Cloudflare.
        {stats ? <> Statistiche: {stats.retention}.</> : null} Richieste via email: per il tempo necessario a
        gestirle e comunque non oltre 12 mesi dalla loro chiusura, salvo obblighi di legge o necessità di difesa in
        giudizio.
      </p>
      <h2>I tuoi diritti</h2>
      <p>
        Puoi chiedere accesso, rettifica, cancellazione, limitazione, portabilità e opporti al trattamento scrivendo a{" "}
        <Mailto email={site.privacyEmail} />. Puoi revocare il consenso alle statistiche dalle preferenze cookie. Hai
        diritto di proporre reclamo al Garante per la protezione dei dati personali (
        <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer">
          garanteprivacy.it
        </a>
        ).
      </p>
    </InfoLayout>
  );
}

export function CookiePage() {
  return (
    <InfoLayout title="Cookie policy" icon={Cookie} crumb="Cookie" updated>
      <p>
        Questa pagina descrive i cookie e le tecnologie simili (come l'archiviazione locale del browser) usati dal sito.
      </p>
      <h2>Strumenti tecnici (sempre attivi)</h2>
      <p>Necessari al funzionamento; non richiedono consenso e non servono a profilarti.</p>
      <ul>
        <li>
          <strong>qg-age-ok</strong> (archiviazione locale): ricorda che hai confermato la maggiore età.
        </li>
        <li>
          <strong>qg-consent</strong> (archiviazione locale): ricorda la tua scelta sulle statistiche.
        </li>
      </ul>
      <h2>Statistiche (solo con consenso)</h2>
      {stats ? (
        <>
          <p>
            Con il tuo consenso usiamo <strong>{stats.name}</strong>, fornito da {stats.company}, per capire come viene
            usato il sito. Lo strumento viene caricato solo dopo che hai cliccato «Accetta statistiche»; se rifiuti, non
            viene caricato nulla. Non usiamo questi dati per pubblicità né li condividiamo con gli operatori di gioco.
          </p>
          <p>Cosa viene misurato:</p>
          <StatsEvents />
          {analyticsProvider === "ga4" ? (
            <ul>
              <li>
                <strong>_ga</strong> (cookie di Google Analytics, durata 2 anni): distingue i visitatori con un
                identificativo casuale.
              </li>
              <li>
                <strong>_ga_&lt;ID&gt;</strong> (cookie di Google Analytics, durata 2 anni): mantiene lo stato della
                sessione.
              </li>
            </ul>
          ) : (
            <p>{stats.name} non usa cookie e non salva dati sul tuo dispositivo.</p>
          )}
          <p>
            {analyticsProvider === "ga4" && (
              <>
                Google Analytics 4 non registra l'indirizzo IP: lo usa solo al momento della raccolta per ricavare il
                paese e la città approssimativi.{" "}
              </>
            )}
            Conservazione dei dati: {stats.retention}. {stats.outsideEu}
          </p>
        </>
      ) : (
        <p>Al momento il sito non usa strumenti di statistica.</p>
      )}
      <h2>Video di YouTube (solo se li avvii)</h2>
      <p>
        Nelle pagine delle partite finite possono comparire gli highlights ufficiali pubblicati su YouTube dalle leghe o dalle emittenti titolari dei diritti.
        Finché non clicchi sul video non viene caricato nulla da YouTube. Quando lo avvii, il video viene caricato in
        modalità di privacy avanzata (youtube-nocookie.com) da Google Ireland Ltd, che può impostare cookie e
        trattare dati di navigazione secondo la propria informativa (policies.google.com/privacy). Avviare il video
        equivale a richiederlo: se preferisci, usa il link "Apri su YouTube".
      </p>
      <h2>Dati live di SofaScore (solo se li richiedi)</h2>
      <p>
        Nelle pagine delle partite di calcio, da poco prima del calcio d'inizio a qualche ora dopo, puoi visualizzare
        formazioni e andamento live forniti da SofaScore (Sofascore Ltd). Finché non premi "Mostra i dati live" non
        viene caricato nulla da SofaScore. Quando li richiedi, i contenuti vengono caricati da widgets.sofascore.com,
        che usa strumenti di statistica (Google Analytics, Firebase) e può impostare cookie secondo la propria
        informativa. Se scegli "Mostra sempre senza chiedere", la preferenza viene salvata solo nel tuo browser: puoi
        annullarla con il link "Non caricare più in automatico" o cancellando i dati del sito.
      </p>
      <h2>Come cambiare le preferenze</h2>
      <p>
        {analyticsConfigured ? (
          <>
            Puoi modificare la scelta in qualsiasi momento:{" "}
            <ConsentSettingsLink className="text-action-text underline underline-offset-2 hover:text-action-text-hover cursor-pointer" />
            . Puoi anche cancellare i dati del sito dalle impostazioni del browser.
          </>
        ) : (
          <>Puoi cancellare i dati salvati dal sito dalle impostazioni del browser.</>
        )}
      </p>
      <p>
        Per maggiori informazioni sul trattamento dei dati vedi l'<Link to={paths.privacy}>informativa privacy</Link>.
      </p>
    </InfoLayout>
  );
}
