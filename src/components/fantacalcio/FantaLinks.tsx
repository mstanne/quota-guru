// Links to the fantasy football pages from the pages Google already indexes (home, Serie A hub, Serie A match and
// player pages). Until December 2026 /fantacalcio was linked only from the header menu, and Search Console kept it
// "crawled, currently not indexed": links in the page content tell Google the page matters.
// Static text on purpose: it does not import src/data/fantacalcio.json (its own chunk, loaded only by the fantasy
// pages), so the home bundle stays small, and it never changes with the data (no new sitemap <lastmod>).
import { Shirt } from "lucide-react";
import { Link } from "../../lib/links";
// same paths as fantaPath / chiSchierarePath in src/lib/fantacalcio.ts, not imported: that module imports the data
const fantaPath = "/fantacalcio";
const chiSchierarePath = "/fantacalcio/chi-schierare";

const link = "text-action-text hover:text-action-text-hover";

/** Card: what the fantasy pages offer, with links to both. */
export function FantaCard({
  stacked = false,
  className = "",
  about,
}: {
  stacked?: boolean;
  className?: string;
  /** e.g. "Inter – Milan" on a match page: named in the text */
  about?: string;
}) {
  return (
    <aside
      aria-label="Consigli Fantacalcio"
      className={`rounded-xl border border-slate-800 bg-slate-900 p-5 flex flex-col gap-3 ${stacked ? "" : "sm:flex-row sm:items-center sm:gap-4"} ${className}`}
    >
      <span
        className={`${stacked ? "hidden" : "hidden sm:inline-flex"} size-11 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white`}
        aria-hidden="true"
      >
        <Shirt className="w-5 h-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-white font-medium">
          <Link to={fantaPath} className="hover:text-action-text-hover">
            Consigli Fantacalcio{about ? `: chi schierare in ${about}` : " per la giornata di Serie A"}
          </Link>
        </p>
        <p className="text-slate-300 text-sm mt-1">
          Per ogni giocatore {about ? "di questa partita e " : ""}della giornata le probabilità del nostro modello:
          titolarità, gol, assist, porta inviolata e bonus atteso, ruolo per ruolo. In dubbio tra due o tre giocatori?{" "}
          <Link to={chiSchierarePath} className={link}>
            Confrontali in Chi schierare
          </Link>
          .
        </p>
      </div>
    </aside>
  );
}

/** One line under a player's next Serie A match. */
export function FantaPlayerLine({ name }: { name: string }) {
  return (
    <p className="mt-2 text-sm text-slate-300">
      Al Fantacalcio:{" "}
      <Link to={fantaPath} className={link}>
        conviene schierare {name}? Consigli Fantacalcio della giornata
      </Link>{" "}
      ·{" "}
      <Link to={chiSchierarePath} className={link}>
        confrontalo con altri giocatori
      </Link>
    </p>
  );
}
