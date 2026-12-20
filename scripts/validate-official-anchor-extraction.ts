import assert from "node:assert/strict";

import officialAnchorFixtures from "@/data/raw/official-anchor-fixtures.json";
import { officialSalesEvents } from "@/data/normalized/seed";
import { parseTakeTwoOfficialAnchors } from "@/lib/data/official-anchor-parser";

const decks = officialSalesEvents.filter(event => event.sourceId.startsWith("ttwo-investor-"));
const officialById = new Map(decks.map(event => [event.id, event]));
const parsedIds = new Set<string>();

for (const [id, transcript] of Object.entries(officialAnchorFixtures)) {
  const parsed = parseTakeTwoOfficialAnchors(transcript);
  assert.equal(parsed.length, 4, `${id} must have four distinct observations`);
  for (const row of parsed) {
    assert.equal(row.sourceId, id, `${id} date does not match its source`);
    const expected = officialById.get(row.id);
    assert.ok(expected, `Unknown official anchor ${row.id}`);
    for (const field of ["franchise", "gameId", "metricValueM", "asOfDate", "sourceId", "qualifier"] as const) {
      assert.equal(row[field], expected[field], `${row.id}: ${field}`);
    }
    parsedIds.add(row.id);
  }
}
assert.equal(parsedIds.size, decks.length, "Quarterly anchors missing from transcripts");
assert.equal(parseTakeTwoOfficialAnchors("As of 2026-11-09. GTA VI: 32.5M.").length, 0);
assert.equal(parseTakeTwoOfficialAnchors("As of 2026-11-09. GTA V: missing. Red Dead series: over 118M.").length, 1);
assert.equal(parseTakeTwoOfficialAnchors("As of 2026-02-29. GTA V: over 225M.").length, 0);
console.log(`Verified ${parsedIds.size} quarterly milestones in ${Object.keys(officialAnchorFixtures).length} reviewed transcripts.`);
