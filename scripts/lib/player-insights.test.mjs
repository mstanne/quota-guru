// node --test scripts/lib/player-insights.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { playerInsights, seasonChange } from "./player-insights.mjs";

const league = { slug: "serie-a", name: "Serie A" };
const mid = (id, min, d = {}, extra = {}) => ({
  id, league, position: "Centrocampista", min, goals: 1, assists: 1, rating: 6.6, teamName: "Fiorentina",
  detail: { keyPasses: 10, passes: 500, dribblesOk: 8, tackles: 15, interceptions: 8, duels: 60, duelsWon: 30, ...d },
  ...extra,
});

test("a notable player gets one sentence with his ranks; ordinary ones get none", () => {
  const list = Array.from({ length: 20 }, (_, i) => mid(i + 1, 1000));
  list.push(mid(99, 1000, { keyPasses: 40 }, { assists: 6 }));
  list.push(mid(100, 100, { keyPasses: 90 })); // under the minutes threshold: not ranked
  const out = playerInsights(list);
  const s = out.get(99);
  assert.equal(s.length, 1);
  assert.match(s[0], /^Tra i 21 centrocampisti dei club di Serie A con almeno 400 minuti in stagione è 1° per passaggi chiave ogni 90' \(3,60\)/);
  assert.doesNotMatch(s[0], /gol più assist/); // assist is notable: the combined metric is not repeated
  assert.equal(out.get(100), undefined);
  assert.doesNotMatch(s[0], /voto medio/); // 6,60 is shared by the whole group: not a distinction
  // the ordinary players (all equal) get nothing
  assert.deepEqual([...out.keys()], [99]);
});

test("small groups are not ranked", () => {
  const out = playerInsights([mid(1, 900, { keyPasses: 40 }), mid(2, 900), mid(3, 900)]);
  assert.equal(out.size, 0);
});

test("goalkeepers: fewer goals conceded is better", () => {
  const gk = (id, conceded) => ({ id, league, position: "Portiere", min: 1170, rating: 6.5, detail: { saves: 30, conceded } });
  const out = playerInsights([...Array.from({ length: 9 }, (_, i) => gk(i + 1, 20 + i)), gk(50, 6)]);
  assert.match(out.get(50)[0], /1° per gol subiti ogni 90' \(0,46\)/);
});

test("season change only when clear and with enough minutes in both seasons", () => {
  const base = { position: "Attaccante", teamName: "Fiorentina", min: 1200, goals: 8, assists: 2, rating: 7 };
  assert.equal(
    seasonChange({ ...base, prev: { label: "2025/26", team: "Udinese", min: 2000, goals: 4, assists: 1, rating: 6.8 } }),
    "Rispetto al 2025/26 (Udinese) partecipa a più gol: 0,75 tra gol e assist ogni 90' contro 0,23.",
  );
  assert.equal(seasonChange({ ...base, prev: { label: "2025/26", team: "Fiorentina", min: 500, goals: 0, assists: 0 } }), null);
  assert.equal(seasonChange({ ...base, prev: { label: "2025/26", team: "Fiorentina", min: 2000, goals: 12, assists: 4, rating: 7 } }), null);
});
