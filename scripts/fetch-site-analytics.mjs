#!/usr/bin/env node
// Weekly export of the site's visitor statistics (Google Analytics 4) and Google searches (Search Console),
// used by .github/workflows/analytics.yml. The files end up in the `statistiche-sito` branch, where Claude reads them
// to suggest improvements to the site. Read-only: nothing is changed on Google's side.
//
// Configuration (repo Settings → Secrets and variables → Actions):
//   secret   GOOGLE_SERVICE_ACCOUNT_JSON  JSON key of a Google Cloud service account (see docs/statistiche-sito.md);
//                                         the account must be "Visualizzatore" on GA4 and a user of Search Console
//   variable GA4_PROPERTY_ID              numeric GA4 property id (Amministrazione → Dettagli della proprietà)
//   variable GSC_SITE                     Search Console property, default "sc-domain:quotaguru.it"
// Env GA4_HOSTNAME (not in the workflow, so the default applies): host whose GA4 traffic is exported, default
// "www.quotaguru.it"; set it to an empty string to export the whole property.
// Without the secret the script stops without errors. GA4 and Search Console are independent: if one is not set up
// or fails, the other is still exported.
//
// Output (OUT_DIR, default .cache/statistiche):
//   ga4.json   last 28 days: totals (also last 7 days), by day, pages, landing pages, channels, sources, devices, countries, events,
//              clicks to the bookmakers (outbound_click by operator, CTA position and page; also last 7 days)
//              clicks to the Telegram channel (telegram_click by position and page)
//   gsc.json   last 28 days (Search Console data arrive with ~3 days of delay): totals (also last 7 days), by day, queries, pages,
//              query+page pairs, devices, countries, sitemaps
//   riepilogo.md  short readable summary
import { createSign } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT = process.env.OUT_DIR || ".cache/statistiche";
const DAYS = Number(process.env.ANALYTICS_DAYS || 28);
// Short window shown next to the main one, so that each weekly summary also says what happened in the last week.
const WEEK = 7;
const GSC_SITE = process.env.GSC_SITE || "sc-domain:quotaguru.it";
const GA4_PROPERTY = (process.env.GA4_PROPERTY_ID || "").replace(/^properties\//, "").trim();
// The GA4 property also receives an Android app's data stream ("Guardiani dei Reami", another project): every GA4
// report is limited to the site's host, so the app's sessions, Google Play installs and ad clicks (google / cpc) are
// not counted as visits to the site. Empty variable = whole property.
const GA4_HOSTNAME = (process.env.GA4_HOSTNAME ?? "www.quotaguru.it").trim();

const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
];

const b64url = (b) => Buffer.from(b).toString("base64url");

async function accessToken(key) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({ iss: key.client_email, scope: SCOPES.join(" "), aud: key.token_uri || "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const jwt = `${header}.${claims}.${b64url(signer.sign(key.private_key))}`;
  const res = await fetch(key.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`token Google: HTTP ${res.status} ${JSON.stringify(body)}`);
  return body.access_token;
}

async function call(token, url, payload) {
  const res = await fetch(url, {
    method: payload ? "POST" : "GET",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}\n${text.slice(0, 600)}`);
  return text ? JSON.parse(text) : {};
}

const day = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => day(new Date(Date.now() - n * 86400000));

// ---------- Google Analytics 4 ----------
async function ga4(token) {
  const url = `https://analyticsdata.googleapis.com/v1beta/properties/${GA4_PROPERTY}:runReport`;
  const range = [{ startDate: `${DAYS}daysAgo`, endDate: "yesterday" }];
  const exact = (fieldName, value) => ({ filter: { fieldName, stringFilter: { matchType: "EXACT", value } } });
  const report = async (dimensions, metrics, { limit = 100, orderBy, event, days } = {}) => {
    // only the site's own traffic (see GA4_HOSTNAME); plus only one event (e.g. outbound_click) when `event` is given
    const filters = [...(GA4_HOSTNAME ? [exact("hostName", GA4_HOSTNAME)] : []), ...(event ? [exact("eventName", event)] : [])];
    const r = await call(token, url, {
      dateRanges: days ? [{ startDate: `${days}daysAgo`, endDate: "yesterday" }] : range,
      ...(filters.length ? { dimensionFilter: filters.length === 1 ? filters[0] : { andGroup: { expressions: filters } } } : {}),
      dimensions: dimensions.map((name) => ({ name })),
      metrics: metrics.map((name) => ({ name })),
      limit,
      orderBys: [orderBy ? { dimension: { dimensionName: orderBy } } : { metric: { metricName: metrics[0] }, desc: true }],
    });
    return (r.rows ?? []).map((row) => {
      const o = {};
      dimensions.forEach((d, i) => (o[d] = row.dimensionValues[i].value));
      metrics.forEach((m, i) => (o[m] = Number(row.metricValues[i].value)));
      return o;
    });
  };
  const core = ["activeUsers", "sessions", "screenPageViews", "engagementRate", "averageSessionDuration"];
  const [totali] = await report([], [...core, "newUsers", "bounceRate"], { limit: 1 });
  const [totali7] = await report([], [...core, "newUsers", "bounceRate"], { limit: 1, days: WEEK });
  return {
    periodo: { da: daysAgo(DAYS), a: daysAgo(1) },
    totali: totali ?? null,
    periodo7giorni: { da: daysAgo(WEEK), a: daysAgo(1) },
    totali7giorni: totali7 ?? null,
    perGiorno: await report(["date"], ["activeUsers", "sessions", "screenPageViews"], { limit: 400, orderBy: "date" }),
    pagine: await report(["pagePath"], ["screenPageViews", "activeUsers", "userEngagementDuration"], { limit: 250 }),
    pagineDiIngresso: await report(["landingPage"], ["sessions", "engagementRate", "bounceRate", "averageSessionDuration"], { limit: 150 }),
    canali: await report(["sessionDefaultChannelGroup"], ["sessions", "activeUsers", "engagementRate"], { limit: 30 }),
    sorgenti: await report(["sessionSourceMedium"], ["sessions", "activeUsers", "engagementRate"], { limit: 60 }),
    dispositivi: await report(["deviceCategory"], ["sessions", "activeUsers", "engagementRate"], { limit: 10 }),
    paesi: await report(["country"], ["sessions", "activeUsers"], { limit: 30 }),
    eventi: await report(["eventName"], ["eventCount", "totalUsers"], { limit: 60 }),
    clicBookmaker: await outboundClicks(report),
    clicTelegram: await telegramClicks(report),
  };
}

// Clicks on the "Vai al sito" buttons (event outbound_click, see src/lib/analytics.ts). The breakdown needs the
// event-scoped custom dimensions operator, placement and page registered in GA4 (Amministrazione → Definizioni
// personalizzate); without them the API rejects customEvent:* and only the total is exported, with a note.
const CLICK = "outbound_click";
async function outboundClicks(report) {
  const opts = { event: CLICK, limit: 1000 };
  const [tot] = await report([], ["eventCount", "totalUsers"], { ...opts, limit: 1 });
  const [tot7] = await report([], ["eventCount", "totalUsers"], { ...opts, limit: 1, days: WEEK });
  const out = { evento: CLICK, totali: tot ?? { eventCount: 0, totalUsers: 0 }, totali7giorni: tot7 ?? { eventCount: 0, totalUsers: 0 } };
  try {
    const dims = ["customEvent:operator", "customEvent:placement", "customEvent:page"];
    out.dettaglio = await report(dims, ["eventCount", "totalUsers"], opts);
    out.perOperatore7giorni = await report(["customEvent:operator"], ["eventCount", "totalUsers"], { ...opts, days: WEEK });
  } catch (e) {
    out.nota =
      "Dimensioni personalizzate operator/placement/page non registrate in GA4 (Amministrazione → Definizioni personalizzate): " +
      e.message.split("\n")[0];
  }
  return out;
}

// Clicks on the links to the Telegram channel (event telegram_click, see src/lib/analytics.ts): where on the site
// they start (placement: header, footer, banner topic…) and from which pages. Same custom dimensions as above.
async function telegramClicks(report) {
  const opts = { event: "telegram_click", limit: 1000 };
  const [tot] = await report([], ["eventCount", "totalUsers"], { ...opts, limit: 1 });
  const [tot7] = await report([], ["eventCount", "totalUsers"], { ...opts, limit: 1, days: WEEK });
  const out = { evento: "telegram_click", totali: tot ?? { eventCount: 0, totalUsers: 0 }, totali7giorni: tot7 ?? { eventCount: 0, totalUsers: 0 } };
  try {
    out.dettaglio = await report(["customEvent:placement", "customEvent:page"], ["eventCount", "totalUsers"], opts);
  } catch (e) {
    out.nota = "Dimensioni personalizzate placement/page non registrate in GA4: " + e.message.split("\n")[0];
  }
  return out;
}

// ---------- Search Console ----------
async function gsc(token) {
  const site = encodeURIComponent(GSC_SITE);
  // Search Console data arrive with ~2-3 days of delay
  const startDate = daysAgo(DAYS + 2);
  const endDate = daysAgo(3);
  // last WEEK days with data, same delay as the main period
  const startDate7 = daysAgo(WEEK + 2);
  const query = async (dimensions, rowLimit = 1000, from = startDate) => {
    const r = await call(token, `https://www.googleapis.com/webmasters/v3/sites/${site}/searchAnalytics/query`, {
      startDate: from,
      endDate,
      dimensions,
      rowLimit,
      dataState: "all",
    });
    return (r.rows ?? []).map((row) => {
      const o = {};
      dimensions.forEach((d, i) => (o[d] = row.keys[i]));
      return { ...o, clic: row.clicks, impressioni: row.impressions, ctr: Number(row.ctr.toFixed(4)), posizione: Number(row.position.toFixed(1)) };
    });
  };
  const [totali] = await query([], 1);
  const [totali7] = await query([], 1, startDate7);
  const sitemaps = await call(token, `https://www.googleapis.com/webmasters/v3/sites/${site}/sitemaps`).catch((e) => ({ errore: e.message }));
  return {
    proprieta: GSC_SITE,
    periodo: { da: startDate, a: endDate },
    totali: totali ?? null,
    periodo7giorni: { da: startDate7, a: endDate },
    totali7giorni: totali7 ?? null,
    perGiorno: await query(["date"], 400),
    ricerche: await query(["query"], 1000),
    pagine: await query(["page"], 1000),
    ricerchePerPagina: await query(["query", "page"], 5000),
    dispositivi: await query(["device"], 10),
    paesi: await query(["country"], 30),
    sitemap: sitemaps.sitemap ?? sitemaps,
  };
}

// ---------- summary ----------
const pct = (x) => (x == null ? "–" : `${(x * 100).toFixed(1)}%`);
const n = (x) => (x == null ? "–" : Math.round(x).toLocaleString("it-IT"));

const sumBy = (rows, key) => {
  const m = new Map();
  for (const r of rows) m.set(r[key], (m.get(r[key]) ?? 0) + r.eventCount);
  return [...m].sort((a, b) => b[1] - a[1]);
};

/** "Clic verso i bookmaker" section of riepilogo.md. */
function clickSummary(c) {
  if (!c) return [];
  const out = [
    "## Clic verso i bookmaker (pulsanti \"Vai al sito\")",
    "",
    `Ultimi ${DAYS} giorni: ${n(c.totali.eventCount)} clic da ${n(c.totali.totalUsers)} utenti · ultimi ${WEEK} giorni: ${n(c.totali7giorni.eventCount)} clic da ${n(c.totali7giorni.totalUsers)} utenti`,
    "",
  ];
  if (c.nota) return [...out, `Dettaglio non disponibile. ${c.nota}`, ""];
  if (!c.dettaglio.length) return [...out, "Nessun clic nel periodo.", ""];
  const seven = new Map(c.perOperatore7giorni.map((r) => [r["customEvent:operator"], r.eventCount]));
  out.push(
    `**Per operatore** (${DAYS} giorni / ${WEEK} giorni):`,
    ...sumBy(c.dettaglio, "customEvent:operator").map(([op, v]) => `- ${op} — ${n(v)} / ${n(seven.get(op) ?? 0)}`),
    "",
    "**Per posizione del pulsante:**",
    ...sumBy(c.dettaglio, "customEvent:placement").map(([p, v]) => `- ${p} — ${n(v)}`),
    "",
    "**Pagine da cui partono più clic:**",
    ...sumBy(c.dettaglio, "customEvent:page").slice(0, 10).map(([p, v]) => `- ${p} — ${n(v)}`),
    "",
  );
  if (c.dettaglio.some((r) => Object.values(r).includes("(not set)")))
    out.push("\"(not set)\": clic registrati prima che le dimensioni personalizzate fossero create in GA4.", "");
  return out;
}

/** "Clic verso Telegram" section of riepilogo.md. */
function telegramSummary(c) {
  if (!c) return [];
  const out = [
    "## Clic verso il canale Telegram",
    "",
    `Ultimi ${DAYS} giorni: ${n(c.totali.eventCount)} clic da ${n(c.totali.totalUsers)} utenti · ultimi ${WEEK} giorni: ${n(c.totali7giorni.eventCount)} clic da ${n(c.totali7giorni.totalUsers)} utenti`,
    "",
  ];
  if (c.nota) return [...out, `Dettaglio non disponibile. ${c.nota}`, ""];
  if (!c.dettaglio.length) return [...out, "Nessun clic nel periodo.", ""];
  out.push(
    "**Per posizione** (header, footer, menu-mobile, banner per argomento, testo):",
    ...sumBy(c.dettaglio, "customEvent:placement").map(([p, v]) => `- ${p} — ${n(v)}`),
    "",
    "**Pagine da cui partono più clic:**",
    ...sumBy(c.dettaglio, "customEvent:page").slice(0, 10).map(([p, v]) => `- ${p} — ${n(v)}`),
    "",
  );
  return out;
}

/** "Ultimi 7 giorni" line under the main totals; nothing when the main period is already that short. */
function weekLine(src, format) {
  if (DAYS <= WEEK) return [];
  const w = src.totali7giorni;
  return [`Ultimi ${WEEK} giorni (${src.periodo7giorni.da} → ${src.periodo7giorni.a}): ${w ? format(w) : "nessun dato"}`, ""];
}

function summary(g, s, errors) {
  const out = [`# Statistiche Quota Guru — ${day(new Date())}`, ""];
  if (g) {
    const t = g.totali ?? {};
    out.push(
      `## Visitatori (GA4, ${g.periodo.da} → ${g.periodo.a})`,
      "",
      `Ultimi ${DAYS} giorni: utenti ${n(t.activeUsers)} (nuovi ${n(t.newUsers)}) · sessioni ${n(t.sessions)} · pagine viste ${n(t.screenPageViews)} · coinvolgimento ${pct(t.engagementRate)} · durata media ${n(t.averageSessionDuration)} s`,
      "",
      ...weekLine(g, (w) => `utenti ${n(w.activeUsers)} (nuovi ${n(w.newUsers)}) · sessioni ${n(w.sessions)} · pagine viste ${n(w.screenPageViews)} · coinvolgimento ${pct(w.engagementRate)} · durata media ${n(w.averageSessionDuration)} s`),
      "**Canali:** " + g.canali.slice(0, 6).map((c) => `${c.sessionDefaultChannelGroup} ${n(c.sessions)}`).join(" · "),
      "",
      "**Pagine più viste:**",
      ...g.pagine.slice(0, 10).map((p) => `- ${p.pagePath} — ${n(p.screenPageViews)}`),
      "",
      ...clickSummary(g.clicBookmaker),
      ...telegramSummary(g.clicTelegram),
    );
  }
  if (s) {
    const t = s.totali ?? {};
    out.push(
      `## Ricerche Google (Search Console, ${s.periodo.da} → ${s.periodo.a})`,
      "",
      `Ultimi ${DAYS} giorni: clic ${n(t.clic)} · impressioni ${n(t.impressioni)} · CTR ${pct(t.ctr)} · posizione media ${t.posizione ?? "–"}`,
      "",
      ...weekLine(s, (w) => `clic ${n(w.clic)} · impressioni ${n(w.impressioni)} · CTR ${pct(w.ctr)} · posizione media ${w.posizione ?? "–"}`),
      "**Ricerche con più impressioni:**",
      ...[...s.ricerche]
        .sort((a, b) => b.impressioni - a.impressioni)
        .slice(0, 15)
        .map((q) => `- ${q.query} — ${n(q.impressioni)} impr., ${n(q.clic)} clic, pos. ${q.posizione}`),
      "",
    );
  }
  if (errors.length) out.push("## Problemi", "", ...errors.map((e) => `- ${e}`), "");
  return out.join("\n");
}

// ---------- main ----------
const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
if (!raw) {
  console.log("::notice::Secret GOOGLE_SERVICE_ACCOUNT_JSON mancante: statistiche non esportate (vedi docs/statistiche-sito.md)");
  process.exit(0);
}
let key;
try {
  key = JSON.parse(raw);
} catch {
  console.log("::error::GOOGLE_SERVICE_ACCOUNT_JSON non è un JSON valido: incolla l'intero file della chiave");
  process.exit(1);
}
console.log(`Account di servizio: ${key.client_email}`);
let token;
try {
  token = await accessToken(key);
} catch (e) {
  console.log(`::error::Accesso a Google non riuscito (chiave errata, revocata o API non abilitate): ${e.message}`);
  process.exit(1);
}
await mkdir(OUT, { recursive: true });

const errors = [];
let g = null;
let s = null;
if (GA4_PROPERTY) {
  try {
    g = await ga4(token);
    await writeFile(path.join(OUT, "ga4.json"), JSON.stringify(g, null, 1));
    console.log(`GA4: ${g.pagine.length} pagine, ${g.totali?.sessions ?? 0} sessioni`);
  } catch (e) {
    errors.push(`GA4: ${e.message.split("\n")[0]}`);
    console.log(`::warning::GA4 non esportato: ${e.message}`);
  }
} else {
  errors.push("GA4: variabile GA4_PROPERTY_ID non impostata");
  console.log("::notice::Variabile GA4_PROPERTY_ID non impostata: GA4 saltato");
}
try {
  s = await gsc(token);
  await writeFile(path.join(OUT, "gsc.json"), JSON.stringify(s, null, 1));
  console.log(`Search Console: ${s.ricerche.length} ricerche, ${s.pagine.length} pagine`);
} catch (e) {
  errors.push(`Search Console: ${e.message.split("\n")[0]}`);
  console.log(`::warning::Search Console non esportato: ${e.message}`);
}

const md = summary(g, s, errors);
await writeFile(path.join(OUT, "riepilogo.md"), md);
if (process.env.GITHUB_STEP_SUMMARY) await writeFile(process.env.GITHUB_STEP_SUMMARY, md, { flag: "a" });
if (!g && !s) process.exit(1);
