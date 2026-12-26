# QuotaGuru

Comparatore di quote sportive (calcio, tennis, basket) con schedina, pagine bonus, siti di scommesse e guide.
Il codice è ricostruito dal prototipo Figma Make **"Betting Affiliate Site UI"**
(<https://header-lace-50375015.figma.site>) ed è pronto per essere versionato su Git e pubblicato su GitHub Pages.

## Stack

- [React 18](https://react.dev) + TypeScript, bundling con [Vite](https://vite.dev)
- [Tailwind CSS v4](https://tailwindcss.com) (plugin `@tailwindcss/vite`, nessun `tailwind.config` necessario)
- Componenti [shadcn/ui](https://ui.shadcn.com) basati su Radix UI (`src/components/ui`)
- Icone [lucide-react](https://lucide.dev), form con [react-hook-form](https://react-hook-form.com)

## Avvio in locale

Serve Node.js 20 o superiore (consigliato 22, vedi `.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:5173
```

Altri comandi:

| Comando             | Cosa fa                                       |
| ------------------- | --------------------------------------------- |
| `npm run build`     | type-check + build di produzione in `dist/`   |
| `npm run preview`   | serve la build di `dist/` in locale           |
| `npm run typecheck` | solo controllo TypeScript                     |

## Struttura

```
src/
├── App.tsx                  # rotte (React Router) e layout con header/footer
├── routes.ts                # elenco URL con title e description di ogni pagina
├── main.tsx                 # entry point del browser
├── entry-server.tsx         # render lato server usato solo in build (pre-rendering)
├── assets/logo.png
├── context/BetSlipContext.tsx  # stato della schedina (selezioni, puntata)
├── styles/globals.css       # Tailwind + token di tema
└── components/
    ├── Header.tsx, Footer.tsx, BetSlip.tsx
    ├── HeroSection.tsx, LiveOddsTable.tsx, BonusSection.tsx      # home
    ├── FootballPage.tsx, TennisPage.tsx, BasketPage.tsx          # liste quote per sport
    ├── FootballEventDetail.tsx, TennisEventDetail.tsx, BasketEventDetail.tsx
    ├── SitiScommessePage.tsx, BonusPage.tsx
    ├── GuidesPage.tsx, guides/ (GuideArticlePage, GuideCategoryPage, GuideUi)   # contenuti in src/data/guides.ts
    ├── LoginPage.tsx, RegisterPage.tsx, ForgotPasswordPage.tsx
    ├── figma/ImageWithFallback.tsx
    └── ui/                  # componenti shadcn/ui
```

Tutti i dati (partite, quote, bookmaker, bonus, guide) sono **mock statici** definiti in cima a ciascun componente:
per andare in produzione vanno sostituiti con un feed/API di quote reale. Login e registrazione validano i campi ma
non inviano dati a nessun backend.

## Pubblicare su GitHub

```bash
git remote add origin https://github.com/<utente>/<repo>.git
git push -u origin main
```

Poi su GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
Il workflow `.github/workflows/deploy.yml` builda e pubblica il sito a ogni push su `main`
all'indirizzo `https://<utente>.github.io/<repo>/`.

**Cloudflare.** La stessa build può essere pubblicata su un Worker Cloudflare (solo file statici) al posto di
GitHub Pages, con la variabile del repository `SITO_CLOUDFLARE` (`prova` o `attivo`): passi e ritorno indietro in
`workers/site/README.md`.

Il percorso base viene impostato automaticamente con la variabile `BASE_PATH` (= nome del repo) e l'indirizzo
pubblico con `SITE_URL` (usato per canonical e sitemap). Se usi un dominio
personalizzato o un repo `<utente>.github.io`, imposta nel workflow `BASE_PATH: /` e `SITE_URL` con il tuo dominio.

## Design system

- **Colori semantici** (definiti in `src/styles/globals.css`, usali al posto dei colori Tailwind diretti):
  `action` = azione principale e link verso gli operatori (arancione) · `action-text` = link testuali ·
  `best` = quota migliore / esito positivo (l'unico uso del verde) · `live` = stati in corso ·
  `warn` = avvisi e gioco responsabile · `selected` = filtro, tab o chip attivo (neutro).
- **Intestazioni di pagina:** `src/components/layout/PageHeader.tsx` (breadcrumb, titolo con icona, sottotitolo,
  riga di dati essenziali). Tutte le pagine di sezione la usano.
- **Numeri:** le tabelle usano cifre a larghezza fissa (`tabular-nums`) e i nomi degli operatori sotto le quote sono a 14 px.
- **Caricamento a pezzi:** ogni pagina ha il suo file JavaScript (`src/lib/lazyPage.tsx`); i dati completi del calcio
  si scaricano solo nelle pagine calcio, la home usa un estratto (`src/data/football-home.json`, rigenerato da
  `scripts/derive-football-home.mjs` a ogni build).
- **Accessibilità:** quote e card cliccabili sono veri pulsanti/link con etichetta descrittiva; la quota migliore ha
  anche un'icona ✓ (non solo il colore); focus da tastiera sempre visibile. Verificato con axe-core: 0 violazioni.
- **Stemmi** delle squadre: arrivano da API-Football (`crest`); se mancano o non si caricano viene mostrata la sigla.

## Pagine istituzionali

`/chi-siamo`, `/contatti`, `/faq`, `/metodologia`, `/affiliazione`, `/termini`, `/privacy`, `/cookie`
(`src/components/info/InfoPages.tsx`). I dati societari (ragione sociale, P. IVA, email, PEC, data di aggiornamento,
profili social) si compilano in **`src/data/site.ts`**; le icone social compaiono solo per i profili inseriti.
I testi di termini, privacy e cookie sono **modelli**: vanno completati (segnaposto come `[FORNITORE_HOSTING]`,
`[DURATA]`) e fatti verificare da un legale prima della pubblicazione.

## Statistiche e consenso cookie

Le statistiche sono **spente per impostazione predefinita**: nessuno script esterno, nessun banner.
Per attivarle, su GitHub → Settings → Secrets and variables → Actions → **Variables** aggiungi:

| Variabile | Valore |
| --- | --- |
| `ANALYTICS_PROVIDER` | `plausible` oppure `ga4` |
| `ANALYTICS_ID` | dominio del sito per Plausible (es. `mstanne.github.io`) oppure ID GA4 (`G-XXXXXXX`) |
| `COOKIE_POLICY_URL` | indirizzo della cookie policy |

Con il provider attivo compare il banner (Accetta statistiche / Rifiuta, modificabile da "Preferenze cookie" nel
footer). Lo script del provider viene caricato **solo dopo il consenso**. Eventi registrati (`src/lib/analytics.ts`):

- `outbound_click` – clic su "Vai al sito", con operatore, posizione del bottone (`placement`) e pagina. Pagine offerta:
  `offer-page-top` e `offer-page-terms`; schede operatore: `operator-page-top` e `operator-page-offer`. Dalle offerte si
  arriva alla pagina dell'offerta sul sito dell'operatore (`offerSiteHref`), finché `affiliateUrl` è la sola home. Gli
  operatori in `OFFLINE_OPERATORS` (`src/data/offers.ts`: Eurobet e bwin) hanno la stessa struttura, ma pulsanti e
  offerte si vedono solo con `npm run dev`;
- `bet_slip_add` – quota aggiunta alla schedina, con operatore e mercato.

Prima di attivarle prepara informativa privacy e cookie policy (GDPR e linee guida del Garante sui cookie).

## Template operatori (segnaposto)

Il sito è un **template neutro**: nessun nome, logo, bonus o quota di un operatore reale è scritto nei componenti.
Tutti i dati degli operatori stanno in un solo file, **`src/data/operators.ts`**, e arrivano ai componenti come props
strutturate (`operator.name`, `operator.logoUrl`, `offer.amount`, …), quindi possono essere sostituiti da un JSON,
un CMS o un'API senza toccare il layout.

| Dato | Dove | Segnaposto |
| --- | --- | --- |
| Operatore (nome, sigla, logo, link, concessione ADM, valutazione, pagamenti, pro/contro) | `operators` | `[NOME_OPERATORE_1]`, `[URL_AFFILIAZIONE_OPERATORE]`, `[NUMERO_CONCESSIONE_ADM]`, `[VALUTAZIONE]`… |
| Offerte (titolo, importo, descrizione, requisiti, termini) | `offers` | `[TITOLO_PROMO]`, `[BONUS_BENVENUTO]`, `[DESCRIZIONE_PROMO]`, `[REQUISITI_SCOMMESSA]`… |
| Quote | dati di ogni pagina, creati con `placeholderOdds()` (`src/lib/odds.ts`) | `[QUOTA_1]`, `[QUOTA_X]`, `[QUOTA_2]`, `[QUOTA_OVER]`… |
| Gioco responsabile (numero verde, ADM, logo ADM) | `responsibleGambling` | — |

- **Loghi:** imposta `logoUrl`. Finché è `null` viene mostrato un riquadro neutro con la misura esatta dello slot
  (`[PLACEHOLDER_LOGO_48x48]`, `64x64`, `40x40`, `24x24`, logo ADM `120x40`), così il layout non cambia.
- **Link:** `OperatorCta` (`src/components/operator/OperatorUi.tsx`) mantiene lo stile del bottone originale e aggiunge
  `rel="sponsored nofollow"`. Finché l'URL è un segnaposto il link è inattivo.
- **Quote:** accettano numeri o segnaposto. Con i numeri il sito calcola da solo quota migliore, quota totale e vincita
  della schedina; con i segnaposto mostra `[QUOTA_TOTALE]` e `[VINCITA_POTENZIALE]`.
- **Immagini editoriali** (guide): `ImageSlot` mostra `[PLACEHOLDER_IMMAGINE_GUIDA_800x450]` finché non imposti l'URL.

## Dati calcio e NBA (API-Sports)

Calendario, risultati, classifiche, precedenti, rose, formazioni e statistiche arrivano da
[API-Sports](https://api-sports.io) con piano **Pro** (uso commerciale): API-Football per il calcio (13 competizioni,
comprese Serie B, Europa League e Conference League) e API-NBA per il basket. Una sola chiave per entrambi.

- `scripts/fetch-football.mjs` → `src/data/football.json`, `data/football-history.json`, `data/football-teams.json`;
  `scripts/fetch-basket-data.mjs` → `src/data/basket.json`, `data/basket-history.json`. Richieste ben sotto i limiti
  del piano (300 al minuto, 7.500 al giorno per sport); `scripts/lib/api-sports.mjs` è il client comune.
- **Id stabili** (`data/id-map.json`, `scripts/lib/id-map.mjs`): fino a novembre 2026 i dati venivano da
  football-data.org e BALLDONTLIE. La prima volta che una squadra o una partita API-Sports compare viene abbinata a
  quella dei dati precedenti e ne conserva id e nomi, quindi URL, archivio dei pronostici, storico e pagine squadra non
  cambiano. Le novità prendono l'id API-Sports più un offset. La mappa si salva con i dati nel repository privato `quota-guru-dati`.
- La chiave **non va mai scritta nel codice**: su GitHub sta nel secret `API_FOOTBALL_KEY`
  (Settings → Secrets and variables → Actions); in locale in un file `.env` (già escluso da git):

  ```
  API_FOOTBALL_KEY=la-tua-chiave
  ```

  poi `npm run data` scarica i dati aggiornati.
- **Partite "scadute":** le fonti non sono in diretta e a volte lasciano una partita "in programma" o "in corso"
  anche dopo la fine. Il sito non si fida solo dello stato: passata la durata media più un margine
  (`src/lib/eventTiming.mjs`: calcio 115′, NBA 150′, più 60′ di ritardo della fonte) la partita esce da "Prossime",
  finisce in "Risultati" e mostra "Risultato in arrivo" finché la fonte non pubblica il finale. Il riferimento è
  l'ora della build (`scripts/stamp-build-time.mjs`), uguale per le pagine pre-renderizzate e il browser; per i tornei
  di tennis vale la data di fine del torneo.
- **Archivio permanente** (`data/archivio/`, salvato nel repository privato `quota-guru-dati`, vedi `docs/dati-privati.md`): ogni partita finita con tutti i dettagli.
  Le stagioni passate le recupera `scripts/backfill-archive.mjs`, al massimo 150 richieste per giro: tutte le
  competizioni del sito (coppe nazionali comprese; delle serie minori solo le ultime 3 stagioni), fino a 10 stagioni
  prima di quella in corso. Per cambiare il numero di stagioni imposta la variabile del repository `ARCHIVE_SEASONS`
  (Settings → Secrets and variables → Actions → Variables). Ogni stagione di una competizione costa circa 20
  richieste e 2 MB nel repository dei dati; le stagioni che il piano non copre vengono segnate e saltate.
- Il workflow aggiorna i dati e ripubblica il sito ogni 3 ore e, durante le partite, aggiorna punteggi e classifiche
  ogni 15 minuti (`live-scores.yml`). Senza chiave usa gli ultimi dati salvati.

## Coppe nazionali e serie minori (novembre 2026)

Elenco in `scripts/lib/leagues.mjs` (codici, id API-Football, nome e paese che l'API deve restituire: se non
corrispondono la competizione si ferma e non pubblica nulla).

- **Coppe nazionali** (`cup`): Coppa Italia, FA Cup, Carabao Cup, Copa del Rey, DFB-Pokal, Coupe de France, KNVB
  Beker, Taça de Portugal, Copa do Brasil. **Supercoppe** (`supercup`): Supercoppa Italiana, Community Shield,
  Supercopa de España, Supercoppa di Germania, Trophée des Champions, Johan Cruijff Schaal, Supertaça, Supercopa do
  Brasil. Pagine, pronostici 1X2 sui 90 minuti e, nelle partite a eliminazione diretta, la **probabilità di passare
  il turno** (`scripts/lib/knockout.mjs`: supplementari con un terzo dei gol attesi, poi rigori 50/50; andata e
  ritorno sommati, con il risultato dell'andata se già giocata; turni a doppia sfida in `twoLegs`). Finali e
  supercoppe in campo neutro, salvo `homeFinal`. Si tengono solo le partite con almeno un club dei campionati del
  sito (i turni tra dilettanti restano fuori); le partite senza pronostico non vanno nell'indice dei motori di ricerca.
- **Serie minori** (`info`): Serie C (gironi A, B, C), League One, Segunda División, 2. Bundesliga, Ligue 2, Eerste
  Divisie, Liga Portugal 2, Brasileirão Série B. Solo informative: classifica, calendario, risultati, squadre e
  marcatori, **senza pronostici**. L'hub è `/calcio/<lega>` (non `/pronostici/<lega>`), niente pagine giornata o
  evento, pagine partita in `noindex`, fuori dalla guida TV e dal widget live del worker (punteggi ogni 15 minuti).
  Servono al modello come dati: i loro club incontrano quelli dei campionati maggiori nelle coppe.
- **Modello**: coppe nazionali come coppe europee (`CUPS` in `scripts/lib/football-fit.mjs`): le partite tra club di
  campionati diversi insegnano al modello la forza di ogni campionato (Serie A contro Serie B e C in Coppa Italia).
  Peso 0,4 (turnover delle big). **Due modelli**: quello principale (coppe sì, serie minori no) fa tutti i
  pronostici; quello esteso (anche le serie minori) solo le partite di coppa di un club che il principale non segue
  (Serie C, League One…). Backtest di novembre 2026 su 9.366 partite di campionati maggiori e coppe europee
  (log-loss 1X2): senza coppe 0,9972, con le coppe 0,9963, con coppe e serie minori 0,9978. Forza iniziale delle
  serie minori in `LEAGUE_PRIORS`. Confronto: `MODEL_NATIONAL_CUPS=0 BACKTEST_COMPS=SA,PL,… node
  scripts/predict-football.mjs --backtest` (con `BACKTEST_OUT=<file>` salva ogni partita per confrontare due giri).
- **Esito 1X2 sui 90 minuti**: per le partite finite ai supplementari o ai rigori il bilancio dei pronostici, i
  mercati e il modello usano il risultato dei tempi regolamentari.

## Pronostici calcio (modello Poisson)

Al posto delle quote (che arriveranno con i feed degli operatori) home, liste partite e pagine partita mostrano le
**probabilità stimate da un modello statistico**: 1X2, doppia chance, over/under, goal/no goal, risultati esatti.

- **Modello** (`scripts/lib/poisson-model.mjs`): Poisson con correzione Dixon-Coles. Ogni squadra ha una forza in
  attacco e in difesa; ogni competizione un livello di gol e un fattore campo; per le coppe europee c'è anche la forza
  del campionato di appartenenza. Stima a massima verosimiglianza penalizzata, partite pesate per recenza (il peso si
  dimezza in un anno). Parametri tarati con un backtest su 2022-2026 (5 campionati maggiori, ~3.400 partite):
  log-loss 1X2 ≈ 0,978, esito più probabile corretto ≈ 54%.
- **Storico** (`data/football-history.json`, non incluso nel sito): stagione in corso da API-Football a ogni
  aggiornamento; le due stagioni precedenti si scaricano una sola volta. Alcune stagioni passate raccolte prima di
  novembre 2026 vengono da [openfootball](https://github.com/openfootball/football.json) (pubblico dominio) e restano.
- **Previsioni** (`npm run predict` → `src/data/football-predictions.json`): per le partite in programma e, per quelle
  già giocate, il pronostico calcolato prima del calcio d'inizio (serve per il "Pronostico corretto/sbagliato" e per
  il dato di affidabilità in `/metodologia#pronostici`). Se una squadra ha meno di 3 partite pesate il pronostico non
  viene pubblicato (succede ai club esteri in Champions League finché non c'è storico europeo).
- `npm run predict:backtest` stampa anche un backtest walk-forward sullo storico.
- `node scripts/backtest-slip.mjs` controlla la probabilità della schedina: sullo storico (walk-forward) crea schedine
  casuali di 1–8 esiti di partite diverse e confronta la probabilità stimata (prodotto delle probabilità) con quante
  sono uscite davvero, per fasce di probabilità e per numero di esiti. Con `PUBLISHED_DIR=<cartella calcio del branch
  archivio-pronostici di quota-guru-dati>` aggiunge i pronostici realmente pubblicati. Le impostazioni del modello sono in
  `scripts/lib/football-fit.mjs`, comuni a `predict-football.mjs`.
- **Schedina con probabilità**: in tutte le liste delle partite (calcio e NBA: calendari, pronostici, pagine del
  giorno, home) le probabilità delle partite in programma sono pulsanti che aggiungono l'esito alla schedina, con il
  mercato scelto nel filtro; nella pagina partita c'è il riquadro "Aggiungi un esito alla schedina". Toccare di nuovo
  un esito lo toglie; un solo esito per partita. La schedina non si apre a ogni tocco: il pulsante "Schedina" mostra
  numero di esiti e probabilità complessiva. Nella schedina (pannello chiaro, distinto dal sito) la probabilità che si
  verifichino tutti gli esiti (prodotto delle probabilità, `src/lib/slip.ts`), "circa 1 su N" e quota equa restano
  sempre visibili in basso. Componenti: `src/components/predictions/SlipPicks.tsx`, `src/components/BetSlip.tsx`.
  Quando arriveranno le quote degli operatori, la schedina mostrerà insieme quote e probabilità.
- Le previsioni si ricalcolano dentro `npm run build` (quindi anche in GitHub Actions, dopo il download dei dati).

## Pronostici tennis

- **Modello** (`src/lib/tennis/model.mjs`, usato sia dal sito sia dagli script): forza dei giocatori su scala Elo.
  Oggi deriva dai punti della classifica ATP/WTA (`R = 1800 + 170 · ln(punti/1000)`, 155 per la WTA): con il doppio
  dei punti dell'avversario si vince ~66% al meglio dei 3. Dalla probabilità della partita si ricava quella del
  singolo set (con una variabilità "di giornata", parametro `FORM`), e da lì risultato in set, numero di set,
  scarto di set e formato al meglio dei 5.
- **Rating** (`npm run build` / `npm run data` → `scripts/predict-tennis.mjs` → `src/data/tennis-ratings.json`).
  Se esiste `data/tennis-matches.json` (risultati partita per partita: `{ date, tour, surface, winner, loser }` con
  gli id giocatore di BALLDONTLIE) il rating diventa un **Elo per superficie** aggiornato partita per partita
  (stile FiveThirtyEight/Tennis Abstract), e nel calcolatore compare la scelta della superficie. Il piano
  gratuito BALLDONTLIE non include le partite: serve un piano a pagamento o un altro feed.
- **Sul sito:** `/tennis` ha il calcolatore "Pronostico testa a testa" (top 100 ATP e WTA) al posto delle quote finte;
  la pagina di esempio `/tennis/djokovic-alcaraz` mostra il pronostico del modello per quella sfida.
- `SLOPE` e `FORM` sono valori iniziali da letteratura: vanno ritarati appena ci sono risultati reali.

## Pronostici basket (NBA)

- **Modello** (`scripts/lib/basket-model.mjs`): ogni squadra ha un rating di attacco e uno di difesa in punti; in più
  livello medio di punti della lega, fattore campo e penalità per la seconda partita in due giorni. Minimi quadrati
  pesati con priori (le squadre partono dalla media), peso delle partite dimezzato ogni 90 giorni. Scarto e totale
  seguono una normale con deviazione stimata sui residui → probabilità di vittoria, scarto, punti totali.
- **Backtest** (stagioni 2018-19 → 2023-24, previsione di ogni partita con i soli dati precedenti): esito corretto
  65%, log-loss 0,628, errore medio sullo scarto 10,6 punti.
- **Storico** (`data/basket-history.json`): stagione in corso + precedente, da API-NBA (1 richiesta per stagione).
- **Previsioni** (`scripts/predict-basket.mjs` → `src/data/basket-predictions.json`) girano dentro `npm run build`.
  Senza storico il file resta vuoto e il sito non mostra pronostici NBA.

## Classifica Serie A di basket (BALLDONTLIE, facoltativa)

La classifica della **Serie A di basket** arriva da [balldontlie.io](https://www.balldontlie.io) solo se il secret
**`BALLDONTLIE_API_KEY`** è impostato; altrimenti resta l'ultima scaricata. Prima di usarla verifica che i termini
della fonte consentano l'uso commerciale (vale anche per i dati tennis qui sotto).

## Dati tennis (BALLDONTLIE)

`scripts/fetch-tennis-data.mjs` scarica con la stessa chiave del basket (`BALLDONTLIE_API_KEY`) i dati inclusi nel
piano gratuito: classifiche ATP e WTA (primi 100) e calendario dei tornei della stagione (da ottobre anche della
successiva). Scrive `src/data/tennis.json`, normalizzando nomi e sedi in italiano. Pagine: `/tennis/classifica-atp`,
`/tennis/classifica-wta`, `/tennis/calendario-atp`, `/tennis/calendario-wta`, più il riquadro "Classifiche e tornei"
nella pagina Tennis. Partite, testa a testa e statistiche richiedono un piano a pagamento (ALL-STAR o GOAT): quando
saranno disponibili si potranno collegare le schede partita e i testi editoriali (`tennisArticle` nel motore).


## URL del sito

| URL | Pagina |
| --- | --- |
| `/` | Home |
| `/pronostici` | Hub dei pronostici (calcio, NBA, tennis) |
| `/pronostici/oggi`, `/pronostici/domani` | Pronostici del giorno |
| `/calcio` | Calendario e risultati di tutte le competizioni |
| `/calcio/squadre`, `/calcio/squadre/<squadra>` | Squadre di calcio |
| `/calcio/serie-a/classifica`, `/calcio/serie-a/risultati` | Classifica e risultati di una competizione |
| `/calcio/serie-a/statistiche-under-over` | Statistiche Under/Over e Goal di ogni squadra (totale, casa, trasferta, ultime 5) |
| `/basket`, `/basket/serie-a/classifica` | Basket e classifica Serie A basket |
| `/basket/nba/risultati`, `/basket/nba/squadre` | Risultati e squadre NBA |
| `/tennis`, `/tennis/classifica-atp`, `/tennis/calendario-wta`, … | Tennis |
| `/siti-scommesse`, `/bonus` | Bookmaker e bonus |
| `/guide`, `/guide/<slug>`, `/guide/categoria/<slug>` | Guide (indice, singola guida, categoria) |
| `/accedi`, `/registrati`, `/password-dimenticata` | Account (nascoste dal menu, `noindex`) |

Le pagine dei pronostici seguono lo schema descritto sotto.

## Pagine partita: struttura e dati per i motori di ricerca

- **H1 visibile** con squadre e data: "Pronostico Juventus – Inter (22 novembre 2026)"; a partita finita
  "Juventus – Inter 2-1: risultato e pronostico (…)". Anche il `<title>` contiene la data.
- **Il pronostico in breve** (`src/components/predictions/QuickSummary.tsx`), subito sotto le squadre: esito più
  probabile con la probabilità, Under/Over 2,5, Goal/No goal e combinazione 1X2 + Under/Over più probabile (NBA:
  favorita, punti attesi, scarto, totale punti). A partita finita mostra il pronostico pubblicato prima e se era
  corretto. Sono probabilità del modello, mai presentate come consigli di gioco.
- **Dati strutturati**: `SportsEvent` (squadre, orario, stadio) più `Article` con titolo uguale all'H1, autore,
  data di prima pubblicazione e di ultima modifica reale (stato tra una build e l'altra in `.cache/seo/state.json`).
  `FAQPage` resta generato dalle domande visibili.
- **Immagini 16:9** (1200×675) per ogni pagina partita o evento con un pronostico, disegnate in build da
  `scripts/lib/og-cards.mjs` con font Sora (`scripts/assets/fonts`, licenza OFL): squadre, data, probabilità e,
  a partita finita, risultato ed esito del pronostico. Niente stemmi dei club. Usate come `og:image`, nell'`Article` e
  nel `SportsEvent`; conservate in `.cache/og` tra le esecuzioni, quindi vengono ridisegnate solo quando cambiano.
- `max-image-preview:large` su tutte le pagine indicizzabili (anteprime grandi in Google e Discover).
- Nessun invito a giocare con bonus nelle pagine pronostico: da valutare con il legale prima delle affiliazioni.

## Statistiche Under/Over e Goal

Percentuali Over 1,5 / 2,5 / 3,5, Goal, porta inviolata e partite a secco, calcolate solo dai risultati finali
(`src/lib/goalStats.mjs`, usato sia dal sito sia dagli script). Compaiono nella pagina
`/calcio/<lega>/statistiche-under-over` (tabella ordinabile, vista totale/casa/trasferta/ultime 5 con `?vista=`),
nelle pagine squadra (stagione in corso e precedenti) e nelle pagine partita (squadra di casa in casa contro squadra
ospite in trasferta, con le sole partite giocate prima). Lo snapshot contiene solo gli ultimi 45 giorni: la stagione
completa arriva dallo storico scaricato a ogni aggiornamento (`scripts/lib/season-results.mjs`). Se mancano partite
(build locale senza token) le pagine lo dicono e indicano su quante partite si basano i numeri.

## Schema degli URL dei pronostici

Gerarchia fissa, prevedibile e riutilizzabile negli anni: lega → giornata → evento.

| Livello | URL | Esempio |
| --- | --- | --- |
| Hub di lega | `/pronostici/<lega>` | `/pronostici/serie-a`, `/pronostici/champions-league`, `/pronostici/nba` |
| Giornata | `/pronostici/<lega>/giornata-<n>` | `/pronostici/serie-a/giornata-12` |
| Giornata della fase campionato (coppe) | `/pronostici/<lega>/fase-campionato-giornata-<n>` | `/pronostici/champions-league/fase-campionato-giornata-3` |
| Evento (evergreen) | `/pronostici/<lega>/<casa>-<trasferta>` | `/pronostici/serie-a/juventus-inter`, `/pronostici/nba/lakers-celtics` |
| Archivio della singola partita | `/calcio/<lega>/<casa>-<trasferta>-<data>`, `/basket/nba/<casa>-<trasferta>-<data>` | `/calcio/serie-a/juventus-inter-2026-11-22` |

Regole:

- **Pagina evento evergreen.** Un URL per ogni abbinamento (competizione + squadra di casa + squadra in trasferta,
  sempre in quest'ordine): `juventus-inter` e `inter-juventus` sono due pagine, perché sono due partite diverse.
  La pagina mostra sempre il **prossimo incrocio non ancora concluso** (pronostico, orario, dati). Quando tutti gli
  incroci presenti nei dati sono conclusi la pagina **resta online "a riposo"**: ultimo risultato con il link al suo
  archivio, incroci precedenti, sfida a campi invertiti. Appena esce la prossima partita torna a mostrarla, sullo
  stesso URL: l'autorità della pagina si accumula stagione dopo stagione.
- **Archivio datato.** Ogni partita ha anche la sua pagina con la data, che resta per sempre come archivio del
  pronostico pubblicato (track record verificabile). Finché la partita non è conclusa la pagina datata ha il
  **canonical verso la pagina evento** e non è nella sitemap; a partita finita diventa canonica di se stessa.
  I link interni puntano alla pagina evento finché mostra quella partita, poi alla pagina datata
  (`matchHref` / `gameHref`).
- **Slug delle squadre.** Nelle pagine evento i club usano il dizionario `TEAM_SLUGS` in `src/lib/footballCore.ts`
  (nomi come li cerca un utente italiano: `barcellona`, `bayern-monaco`, `psg`); i club non elencati usano il nome
  breve della fonte. Si possono aggiungere righe; **una riga già pubblicata non va cambiata**, perché
  cambierebbe URL già indicizzati. Gli URL datati usano il nome breve originale e non cambiano mai.
- **Pagine che escono dai dati.** Le pagine evento a riposo vengono archiviate dal pre-render come le partite
  finite (`.cache/seo/archive`), quindi l'URL resta pubblicato anche quando l'abbinamento non è più nello snapshot
  (squadra retrocessa, cambio di stagione).
- **Classifiche, risultati e squadre** restano sotto `/calcio` e `/basket`.
- **URL spostati.** GitHub Pages non permette redirect 301: ogni vecchio URL (`/calcio/<lega>`,
  `/calcio/<lega>/giornata/<n>`, `/basket/nba`) è pubblicato come pagina-ponte con canonical verso il nuovo URL e
  reindirizzamento immediato (`meta refresh` 0 e `location.replace`), che i motori di ricerca trattano come
  spostamento permanente. Elenco e regole in `src/lib/legacyUrls.ts`; nel browser le stesse rotte reindirizzano con
  `<Navigate replace>`. I link salvati nelle pagine archiviate vengono riscritti verso i nuovi URL. Su Cloudflare
  gli stessi URL rispondono con un vero 301 (`dist/_redirects`, scritto dal pre-render, al massimo 2.000 regole);
  le pagine-ponte restano come riserva.
- **URL che cambiano da soli.** Se la fonte cambia il nome breve di una squadra o sposta una partita a un altro
  giorno, cambia anche l'URL. Ogni pagina partita (datata ed evento, calcio e NBA) ha una chiave stabile (`key` in
  `src/routes.ts`: id della partita o coppia di id delle squadre); il pre-render ricorda l'ultimo URL di ogni chiave
  (`keys` in `.cache/seo/state.json`) e, quando la stessa chiave torna con un URL diverso, pubblica il vecchio come
  pagina-ponte verso il nuovo (`moved` nello stesso file, tenuto finché il vecchio URL non torna a servire). Gli
  spostamenti avvenuti prima di questo meccanismo sono in `scripts/url-spostati-noti.json`. Anche le vecchie
  giornate `/calcio/<lega>/giornata/<n>` pubblicate solo dall'archivio hanno la loro pagina-ponte.

Per aggiungere una pagina: aggiungi il percorso in `src/routes.ts` (con title e description) e la `<Route>` in
`src/App.tsx`; il pre-rendering e la sitemap la includono automaticamente.

## Note

- Ogni pagina ha un proprio URL (vedi tabella sotto). In build `scripts/prerender.mjs` genera un file HTML statico
  per ogni URL con title, description, canonical, dati strutturati e contenuto già visibile ai motori di ricerca, più
  `404.html`, `robots.txt` e le sitemap (`sitemap.xml` è l'indice di `sitemap-pagine.xml` e `sitemap-partite.xml`,
  così Search Console mostra separatamente l'indicizzazione delle pagine stabili e delle schede partita).
- **Link interni con la barra finale**: ogni pagina è pubblicata come `<percorso>/index.html` e il suo URL canonico
  finisce con `/`. Per non far passare ogni link da un redirect usa `Link` e `NavLink` di `src/lib/links.tsx`
  (aggiungono la barra da soli), non quelli di `react-router`. Nel browser React prende il controllo e la navigazione resta istantanea.
- Per il tennis c'è ancora un solo esempio: tutte le partite della lista portano allo stesso URL di esempio. Le quote
  mostrate in home, tennis e basket sono ancora dati di esempio.
- Guide (24): tipi, categorie e guide di base in `src/data/guides.ts`, le altre in `src/data/guides/<categoria>.ts`.
  Ogni guida ha sezioni a blocchi, domande frequenti (`faq`), guide correlate (`related`) e link interni scritti
  come `[testo](/percorso)`. Per aggiungerne una basta un nuovo elemento nel file della categoria;
  pagina, indice, categoria e sitemap si aggiornano da soli. Le illustrazioni (SVG originali, palette del brand) sono in
  `src/assets/guides/` e si rigenerano con `python3 scripts/generate-guide-images.py`; per una guida nuova aggiungi
  la sua scena nello script oppure metti `image: null` per avere il segnaposto.
- I contenuti riguardano il gioco con vincita in denaro: prima di una pubblicazione reale verifica i requisiti
  normativi (licenze ADM, messaggi di gioco responsabile, divieti di pubblicità vigenti in Italia).

## SEO: dati strutturati, lastmod e archivio delle partite

- **Dati strutturati (JSON-LD)**, generati dal pre-render in ogni pagina: `Organization` (tutte), `WebSite` (home),
  `BreadcrumbList` (ricavato dal percorso visibile in pagina, così coincidono), `SportsEvent` (schede partita di calcio
  e NBA), `Article` + `FAQPage` (guide). I dati di ogni pagina stanno nel campo `jsonLd` dei metadati
  (`src/routes.ts`, `matchMeta`, `gameMeta`, `guideMeta`); i percorsi che iniziano con `/` diventano URL assoluti.
- **`<lastmod>` della sitemap**: è la data in cui il contenuto della pagina è cambiato davvero, non quella della build.
  Il pre-render confronta un'impronta del contenuto (`<main>`) con quella della build precedente; le parti che
  cambiano a ogni aggiornamento (es. "Dati aggiornati al…") hanno l'attributo `data-volatile` e non contano.
- **Archivio delle partite**: la pagina di ogni partita finita viene salvata e continua a essere pubblicata (con lo
  stesso URL, nella sitemap) anche quando la partita esce dalla finestra dei dati scaricati
  (`src/lib/archive.tsx`). Stato e archivio stanno in `.cache/seo`, conservato tra un'esecuzione e l'altra del
  workflow con la cache di GitHub Actions (passo "Restore SEO state"): se la cache venisse persa, le partite ancora
  nei dati si riarchiviano subito, quelle più vecchie no.
- **Immagini di anteprima delle guide** (`og:image`, 1200×630): `public/og/guide/<slug>.png`, ricavate dalle
  illustrazioni con `npm run og` (da rilanciare quando aggiungi o cambi un'illustrazione). Senza PNG si usa
  `og-image.png`.

## Tabellino delle partite finite

In cima alla pagina di ogni partita finita compare il **tabellino**, calcolato dai dati scaricati: risultato
(anche dopo supplementari e rigori), primo e secondo tempo, esito, eventuale rimonta, gol totali (Over/Under 2,5)
e "entrambe a segno" sui 90', arbitro (calcio); risultato, intervallo, secondo tempo, supplementari, parziale più
largo, punti totali e tabella dei quarti (NBA). Componenti: `FootballBoxScore.tsx`, `BasketBoxScore.tsx`.

- **Marcatori e cartellini (calcio)**: dalla cronologia degli eventi di API-Football (`scripts/fetch-match-details.mjs`).
- **Highlights ufficiali** (Serie A, LaLiga, Bundesliga, Primeira Liga, Championship, Eredivisie e NBA;
  non Champions League, Premier League e Ligue 1, che su YouTube non pubblicano le sintesi delle partite, né il
  Brasileirão, le cui sintesi su YouTube sono bloccate in Italia):
  `scripts/fetch-highlights.mjs` cerca nei canali YouTube ufficiali delle leghe o delle emittenti titolari il video
  di sintesi di ogni partita finita e scrive `src/data/highlights.json`. La pagina mostra il video sotto il tabellino
  e lo carica da youtube-nocookie.com solo al clic (prima non parte nessuna richiesta verso Google); i dati
  strutturati includono un `VideoObject`. Senza chiave legge gli ultimi 15 video di ogni canale; con il secret
  facoltativo `YOUTUBE_API_KEY` (chiave gratuita della YouTube Data API v3) ne legge 50, utile nelle notti NBA più piene.
- **Formazioni, statistiche, migliore in campo e cronaca** (API-Sports, secret `API_FOOTBALL_KEY`):
  `scripts/fetch-match-details.mjs` scarica per le partite finite degli ultimi 3 giorni eventi, formazioni, statistiche
  e voti dei giocatori (API-Football) e le statistiche dei giocatori NBA (API-NBA, stessa chiave), e scrive
  `src/data/football-details.json` e `src/data/basket-details.json`. Ogni partita costa 4 richieste (calcio) o 1
  (NBA) una sola volta; il piano gratuito ne concede 100 al giorno per sport, usate nell'ordine dei campionati (prima
  la Serie A). Prima di salvare controlla che il risultato coincida con quello dei nostri dati. Se il piano non copre
  la stagione in corso lo registra e riprova il giorno dopo. L'esito dell'ultima esecuzione è in
  `https://www.quotaguru.it/stato-dati.json`. Migliore in campo: voto più alto di API-Football (calcio), Game Score
  più alto calcolato da noi (NBA). La cronaca è costruita solo dagli eventi.

## Registro delle aggiunte e report giornaliero

A ogni aggiornamento del workflow `scripts/log-data-changes.mjs` confronta i dati appena scaricati con quelli del giro
precedente (stato in `.cache/seo/data-log.json`, conservato tra un giro e l'altro) e pubblica
`https://www.quotaguru.it/registro-dati.json` con le aggiunte degli ultimi 8 giorni: partite nuove in calendario,
risultati, rinvii/annullamenti, dettagli API-Sports e highlights trovati. Il primo giro salva solo lo stato di partenza.
Ogni mattina alle 08:00 un'attività pianificata di Claude legge il registro e manda il riepilogo delle ultime 24 ore
per email.

## Pagine dei risultati

`/calcio/<competizione>/risultati` (giornata per giornata) e `/basket/nba/risultati/<aaaa-mm>` (giorno per giorno, con
l'indice dei mesi in `/basket/nba/risultati`): tutte le partite finite con il link alla loro scheda, comprese quelle
uscite dalla finestra dei dati e pubblicate dall'archivio. Così ogni pagina partita ha un link interno, per i lettori e
per i motori di ricerca. `scripts/derive-results.mjs` (a ogni build) aggiorna un registro delle partite finite in
`.cache/seo/results.json`, conservato dal workflow insieme all'archivio delle pagine, e scrive `src/data/results/`.
Link dalle pagine dei campionati, dalle schede partita, dalla pagina Basket e dalle pagine squadra.

## Stagioni passate e albo d'oro

`/calcio/stagioni` (tutte le competizioni), `/calcio/<competizione>/stagioni` (albo d'oro: vincitore e seconda, o la
finale per le coppe) e `/calcio/<competizione>/stagioni/<stagione>` (es. `/calcio/serie-a/stagioni/2023-24`:
classifica finale e risultati giornata per giornata; per le coppe tutti i turni fino alla finale). Link da footer,
pagina Calcio, pagina della competizione, classifica e risultati. Anche la Coppa Italia, che per ora ha solo queste
pagine.

- `scripts/derive-seasons.mjs` (a ogni build, dopo `derive-results.mjs`) legge l'archivio permanente
  (`data/archivio/`) e scrive `src/data/seasons/` (un file per stagione, caricato solo dalla sua pagina). Solo le
  stagioni concluse e già recuperate per intero (`data/archivio/recupero.json`); le altre compaiono da sole quando
  `scripts/backfill-archive.mjs` le completa.
- **Classifiche finali ufficiali**: `backfill-archive.mjs` scarica una volta la classifica finale di ogni stagione
  passata dei campionati (`data/archivio/classifiche/`, 1 richiesta ciascuna), con penalizzazioni, spareggi e zone
  (Champions League, retrocessione…). Finché manca, la pagina mostra la classifica calcolata dai risultati e lo dice.
- I giri rapidi (`live-scores.yml`) non hanno l'archivio: usano la copia `data/stagioni/` salvata con i dati
  dell'ultimo aggiornamento completo.
- Fase a gironi e turni della Coppa Italia: `roundOf` (`fetch-football.mjs`) ora li riconosce; per le stagioni
  archiviate prima, `derive-seasons.mjs` li ricava dal mese della partita.

## Pagine delle squadre

`/calcio/squadre/<squadra>` (club dei campionati nazionali) e `/basket/nba/squadre/<squadra>`, con le pagine indice
`/calcio/squadre` e `/basket/nba/squadre`. I nomi delle squadre in classifiche e schede partita portano alla pagina.

- **Società e rosa (calcio)**: `scripts/fetch-football.mjs` scarica da API-Football club, stadio e fondazione
  (`/teams`, 1 richiesta per campionato a settimana), rosa (`/players/squads`) e allenatore (`/coachs`), pochi club a
  ogni giro, in `data/football-teams.json`. Colori sociali e sito web non sono in API-Football: restano quelli già noti.
- **Stagione per stagione**: classifica, punti, vittorie/pareggi/sconfitte, gol e rendimento in casa e in trasferta,
  calcolati da `data/football-history.json` e `data/basket-history.json` (stagione in corso: classifica ufficiale).
  Se lo storico di una stagione è incompleto la pagina lo segnala.
- **Statistiche dei giocatori per stagione**: `scripts/fetch-match-details.mjs`, con le richieste API-Sports rimaste
  dopo i dettagli delle partite. Calcio: presenze, minuti, gol, assist, cartellini e voto medio in tutte le
  competizioni (stagione in corso e due precedenti, prima la Serie A); NBA: roster e medie a partita (stagione in corso
  e precedente). Le stagioni passate si scaricano una volta sola (`.cache/match-details`), quella in corso ogni pochi
  giorni: le pagine si completano nel giro di qualche settimana.
- `scripts/derive-teams.mjs` (a ogni build) unisce tutto in `src/data/teams/` (un file per campionato, caricato solo
  dalle pagine di quel campionato) e traduce in italiano nazionalità e colori sociali.

## Testi editoriali delle partite (agente)

Ogni pagina partita di calcio e NBA mostra un testo: **anteprima** prima del fischio d'inizio (per le partite dei
prossimi 14 giorni) e **resoconto** dopo, più alcune domande frequenti. Funziona in due livelli:

1. **Testi a modelli** (sempre attivi, gratuiti): `src/lib/editorial/engine.mjs` costruisce ogni frase dai dati
   scaricati (classifica, forma, bilancio casa/trasferta, precedenti, parziali). Se un dato manca la frase non compare.
   Lo stesso codice gira nel sito (anche nel pre-render) e nell'agente.
2. **Riscrittura con Claude** (facoltativa): `scripts/generate-editorial.mjs` gira a ogni aggiornamento in GitHub
   Actions. Se è impostato il secret `ANTHROPIC_API_KEY`, chiede a Claude di riscrivere i testi a modelli in un
   italiano più naturale usando solo i fatti presenti. Ogni riscrittura viene controllata in automatico (numeri e link
   devono comparire nel testo a modelli, stessa struttura, nessuna espressione promozionale, lunghezza simile): se non
   passa i controlli viene scartata e resta online il testo a modelli. Le riscritture accettate finiscono in
   `src/data/editorial-ai.json` e restano valide finché i dati della partita non cambiano.

Senza chiave l'agente controlla solo i testi a modelli: il sito funziona allo stesso modo.

Per collegare Claude: repo **Settings → Secrets and variables → Actions → New repository secret**
`ANTHROPIC_API_KEY` (meglio una chiave di un account di servizio limitata a un workspace). Variabili facoltative
(scheda *Variables*): `ANTHROPIC_WORKSPACE_ID` (solo se la chiave non è limitata a un workspace), `EDITORIAL_AI_MODEL` (modello, predefinito
`claude-haiku-5-5`), `EDITORIAL_AI_EFFORT` (ragionamento dei modelli 5.x: `low` predefinito, `medium`, `high`),
`EDITORIAL_AI_MAX` (nuove riscritture per esecuzione, predefinito 40), `EDITORIAL_AI=off` per
sospendere la riscrittura. Le riscritture già accettate sono conservate nella cache di GitHub Actions e non vengono
ripagate. Il riepilogo di ogni esecuzione (testi nuovi, riutilizzati, scartati) compare nella pagina del workflow.

In locale: `npm run editorial` (legge la chiave da `.env` se presente). Il tennis è già previsto nel motore
(`tennisArticle`) ma si attiverà quando ci sarà un feed dati reale per le partite.

## Motori di ricerca e assistenti AI

- **robots.txt** (scritto da `scripts/prerender.mjs`): oltre a `User-agent: *` elenca in modo esplicito i crawler
  di ricerca e degli assistenti AI (OAI-SearchBot, GPTBot, PerplexityBot, ClaudeBot, Google-Extended…), tutti ammessi.
- **IndexNow**: a ogni build il pre-rendering scrive in `.cache/seo/indexnow-urls.txt` le pagine nuove o cambiate;
  dopo il deploy il job `indexnow` le invia con `scripts/indexnow.mjs` (Bing, da cui dipende la ricerca di ChatGPT,
  e gli altri motori IndexNow). La chiave è pubblica per scelta e sta in `public/<chiave>.txt`.
  Da fare una volta: registrare il sito su [Bing Webmaster Tools](https://www.bing.com/webmasters) (si può importare da Search Console).
- **Contenuto sempre nell'HTML**: i pannelli a fisarmonica e a schede chiusi restano nella pagina (nascosti), così
  crawler e assistenti AI leggono anche risposte delle FAQ, requisiti dei bonus, pro e contro degli operatori.
- **Dati strutturati FAQPage**: generati dalle domande visibili, marcate con `data-faq="q"` e `data-faq="a"`
  (schede partita, FAQ, bonus; le guide hanno già il loro).
- **Frase di apertura** delle schede partita (`src/components/editorial/MatchSummary.tsx`): una o due frasi costruite
  dai dati (quando si gioca o come è finita, cosa indica il modello) che si possono citare così come sono.
