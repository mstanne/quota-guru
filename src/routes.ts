/**
 * Single source of truth for the site's URLs and their SEO metadata.
 * Used by the client router (document title), by the pre-render script (static HTML per page)
 * and to generate sitemap.xml.
 */
export interface OgCard {
  competition: string;
  when: string;
  home: string;
  away: string;
  probs: { label: string; p: number }[];
  pick: { label: string; p: number } | null;
  result: { home: number; away: number; hit: boolean | null } | null;
}

export interface RouteMeta {
  path: string;
  title: string;
  description: string;
  /** false = reachable but excluded from sitemap and marked noindex  */
  index?: boolean;
  /** schema.org objects for this page (JSON-LD); BreadcrumbList is added by the pre-render from the visible trail. */
  jsonLd?: Record<string, unknown>[];
  /** Social preview image, path from the site root (e.g. "/og/guide/cash-out.png"); default /og-image.png. */
  image?: { path: string; width: number; height: number };
  /** true = the page is final (finished match): the pre-render archives it and keeps publishing it after the
   *  match leaves the data window. */
  archive?: boolean;
  /** Canonical path when it is not the page itself (a dated match page while the evergreen page shows that match):
   *  the page stays reachable and indexable by link, but is left out of the sitemap. */
  canonical?: string;
  /** Moved URL (bridge page): canonical to this path and immediate redirect, see src/lib/legacyUrls.ts. */
  redirect?: string;
  /** Data of the 16:9 social image drawn by the pre-render (scripts/lib/og-cards.mjs). */
  card?: OgCard;
  /** Match analysis: the pre-render adds an Article (headline = visible H1, real publication dates). */
  article?: { headline: string; section: string };
  /** Evergreen event page (listed with the matches in sitemap-partite.xml, also while it rests). */
  event?: boolean;
  /** Stable identity of what the page shows (a match id, a pair of team ids). The pre-render remembers the path of
   *  every key: when the same key comes back under another path (team renamed, match moved to another day), the old
   *  URL becomes a bridge page to the new one instead of a 404. */
  key?: string;
}

export const SITE_NAME = "QuotaGuru";

export const paths = {
  home: "/",
  calcio: "/calcio",
  pronostici: "/pronostici",
  tennis: "/tennis",
  basket: "/basket",
  sitiScommesse: "/siti-scommesse",
  bonus: "/bonus",
  guide: "/guide",
  fantacalcio: "/fantacalcio",
  // first guide (used for #responsabile links); all guides: src/data/guides.ts
  guidaDettaglio: "/guide/guida-completa-scommesse-sportive",
  squadreCalcio: "/calcio/squadre",
  squadreNba: "/basket/nba/squadre",
  chiSiamo: "/chi-siamo",
  contatti: "/contatti",
  faq: "/faq",
  metodologia: "/metodologia",
  affiliazione: "/affiliazione",
  termini: "/termini",
  privacy: "/privacy",
  cookie: "/cookie",
} as const;

export const routes: RouteMeta[] = [
  {
    path: paths.home,
    title: "QuotaGuru, il guru delle quote: pronostici calcio, NBA e tennis",
    description:
      "QuotaGuru (Quota Guru), il guru delle quote: probabilità di ogni esito calcolate da modelli statistici per calcio, NBA e tennis, con risultati e classifiche.",
  },
  {
    path: paths.calcio,
    title: "Pronostici calcio: calendario, risultati e classifiche",
    description:
      "Pronostici con le probabilità 1X2, partite in programma, risultati e classifiche di Serie A, Champions League, Premier League, LaLiga e degli altri principali campionati.",
  },
  {
    path: paths.pronostici,
    title: "Pronostici di oggi e della settimana: calcio, NBA e tennis",
    description:
      "Le prossime partite di calcio e NBA con le probabilità calcolate dal modello statistico, i dati che le spiegano e il bilancio verificabile dei pronostici passati.",
  },
  {
    path: paths.tennis,
    title: "Pronostici tennis: chi vince tra i top 100 ATP e WTA",
    description:
      "Probabilità di vittoria e risultato in set per ogni sfida tra i top 100 ATP e WTA, con classifiche aggiornate e calendario dei tornei.",
  },
  {
    path: paths.basket,
    title: "Basket: calendario NBA e classifica Serie A",
    description:
      "Calendario e risultati NBA in orario italiano con il pronostico di ogni partita, e classifica della Serie A di basket.",
  },
  {
    path: paths.sitiScommesse,
    title: "Siti di scommesse legali in Italia a confronto",
    description: "Confronta i bookmaker autorizzati ADM: caratteristiche, metodi di pagamento, pro e contro.",
  },
  {
    path: paths.bonus,
    title: "Bonus benvenuto scommesse e casinò: condizioni e costo reale",
    description: "Le offerte dei bookmaker online con requisiti, deposito minimo e termini a confronto.",
  },
  {
    path: paths.guide,
    title: "Guide alle scommesse sportive",
    description: "Impara a leggere le quote, gestire il bankroll e scommettere in modo responsabile.",
  },
  {
    path: paths.squadreCalcio,
    title: "Squadre di calcio: rose, statistiche e stagioni",
    description:
      "Le squadre di Serie A, Premier League, LaLiga, Bundesliga, Ligue 1 e degli altri campionati: società, rosa e statistiche stagione per stagione.",
  },
  {
    path: paths.squadreNba,
    title: "Squadre NBA: roster, statistiche e stagioni",
    description: "Le 30 squadre NBA: roster, record e statistiche dei giocatori stagione per stagione.",
  },
  {
    path: paths.chiSiamo,
    title: "Chi siamo: come nasce il modello di QuotaGuru",
    description: "Cos'è QuotaGuru, come nasce il modello statistico dei pronostici, dal 27 ottobre 2026 l'archivio pubblico di ogni pronostico pubblicato, come lavoriamo e chi gestisce il sito.",
  },
  {
    path: paths.contatti,
    title: "Contatti",
    description: "Come contattare QuotaGuru per segnalazioni, correzioni e collaborazioni.",
  },
  {
    path: paths.faq,
    title: "Domande frequenti",
    description: "Risposte alle domande più comuni su pronostici, operatori, dati e gioco responsabile.",
  },
  {
    path: paths.metodologia,
    title: "Metodologia",
    description: "Come QuotaGuru calcola i pronostici di calcio, tennis e NBA, da dove arrivano i dati e come aggiorna le offerte degli operatori.",
  },
  {
    path: paths.affiliazione,
    title: "Dichiarazione di affiliazione",
    description: "I rapporti commerciali tra QuotaGuru e gli operatori e perché non influiscono sul confronto.",
  },
  {
    path: paths.termini,
    title: "Termini e condizioni d'uso",
    description: "Condizioni di utilizzo del sito QuotaGuru.",
  },
  {
    path: paths.privacy,
    title: "Informativa privacy",
    description: "Come QuotaGuru tratta i dati personali ai sensi del GDPR.",
  },
  {
    path: paths.cookie,
    title: "Cookie policy",
    description: "Cookie e strumenti tecnici e statistici usati da QuotaGuru.",
  },
];

export const notFoundMeta: RouteMeta = {
  path: "/404",
  title: "Pagina non trovata",
  description: "La pagina che cerchi non esiste o è stata spostata.",
  index: false,
};

/** Static route metadata, or undefined for data-driven pages (they set their own title with usePageMeta). */
export function findStaticRoute(pathname: string): RouteMeta | undefined {
  const clean = pathname !== "/" ? pathname.replace(/\/+$/, "") : pathname;
  return routes.find((r) => r.path === clean);
}

/** Titles longer than this are shown without " | QuotaGuru" (search results cut them at about 60 characters). */
const TITLE_SUFFIX_MAX = 52;
export function fullTitle(meta: Pick<RouteMeta, "path" | "title">) {
  return meta.path === "/" || meta.title.length > TITLE_SUFFIX_MAX ? meta.title : `${meta.title} | ${SITE_NAME}`;
}

/** Meta description of at most ~158 characters (what search results show), cut at a word with "…". */
export function snippet(text: string, max = 158) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:·–-]+$/, "")}…`;
}
