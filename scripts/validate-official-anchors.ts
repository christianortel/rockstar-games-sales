import assert from "node:assert/strict";

import { games, officialSalesEvents, sources } from "@/data/normalized/seed";
import { viSalesEstimates } from "@/data/normalized/rockstar-watch";
import { officialDataFreshness } from "@/lib/data/freshness";
import { getDashboardRows } from "@/lib/data/repository";
import type { OfficialSalesEvent } from "@/types/domain";

const sourceById = new Map(sources.map(source => [source.id, source]));
const gameById = new Map(games.map(game => [game.id, game]));
const byId = new Map(officialSalesEvents.map(event => [event.id, event]));
assert.equal(sourceById.size, sources.length, "Duplicate sources");
assert.equal(byId.size, officialSalesEvents.length, "Duplicate milestones");
assert.equal(officialSalesEvents[0].asOfDate, officialDataFreshness.latestOfficialAsOfDate);
const previous = new Map<string, number>();

for (const event of officialSalesEvents.slice().reverse()) {
  const source = sourceById.get(event.sourceId);
  assert.ok(source && source.trustTier === 1 && source.sourceType === "investor_relations", event.id);
  assert.ok(event.isOfficial && event.metricValueM > 0 && event.sourceUrl === source.sourceUrl, event.id);
  assert.ok(event.asOfDate <= source.accessedAt, event.id);
  assert.ok(["over", "nearly", "approximately", "reported", "company estimate"].includes(event.qualifier), event.id);
  if (event.gameId) {
    const game = gameById.get(event.gameId);
    assert.ok(game && event.franchise === game.franchise && event.asOfDate >= game.originalReleaseDate, event.id);
  }
  if (event.gameId === "gta_vi") continue;
  assert.equal(event.metricUnit, "million_units");
  const series = event.gameId ?? `series-${event.franchise}`;
  assert.ok(event.metricValueM >= (previous.get(series) ?? 0), `Check cumulative milestone ${event.id}`);
  previous.set(series, event.metricValueM);
}

function expectAnchor(id: string, expected: Partial<OfficialSalesEvent>) {
  const event = byId.get(id);
  assert.ok(event, `Missing ${id}`);
  for (const key of Object.keys(expected) as Array<keyof OfficialSalesEvent>) {
    assert.equal(event[key], expected[key], `${id} ${key}`);
  }
}

expectAnchor("evt-gta-v-2013-10", { gameId: "gta_v", metricValueM: 29, qualifier: "nearly" });
expectAnchor("evt-rdr2-2018-11", { gameId: "red_dead_redemption_2", metricValueM: 17, qualifier: "over" });
expectAnchor("evt-gta-v-2026-11", { gameId: "gta_v", metricValueM: 235, qualifier: "nearly" });
expectAnchor("evt-rdr2-2026-11", { gameId: "red_dead_redemption_2", metricValueM: 89, qualifier: "over" });
expectAnchor("evt-gta-vi-prerelease-2026-11", {
  gameId: "gta_vi", metricValueM: 32.5, metricName: "Pre-release sales", metricUnit: "million_units",
  asOfDate: "2026-11-19", sourceId: "rockstar-vi-launch", qualifier: "reported"
});
expectAnchor("evt-gta-vi-retail-2026-11", {
  gameId: "gta_vi", metricValueM: 3790, metricName: "Day-one retail sales", metricUnit: "usd_millions",
  asOfDate: "2026-11-19", sourceId: "rockstar-vi-launch", qualifier: "company estimate"
});

for (const row of getDashboardRows()) {
  const anchor = officialSalesEvents.find(event =>
    event.gameId === row.game.id && event.metricName.startsWith("Lifetime ") && event.metricUnit === "million_units"
  );
  assert.equal(row.confirmedUnitsM, anchor?.metricValueM, row.game.id);
  if (anchor) assert.deepEqual(row.game.fieldProvenance.lifetimeUnits.sourceIds, [anchor.sourceId]);
  if (row.game.id === "gta_vi") {
    assert.equal(row.confirmedUnitsM, undefined, "Pre-release units cannot be treated as a lifetime total");
    const latest = viSalesEstimates.at(-1);
    assert.ok(latest && latest.aboveGross);
    assert.equal(row.estimatedUnitsM * 1e6, latest.copies);
    assert.equal(row.estimatedRevenueUsdM * 1e6, latest.grossUsd);
    assert.equal(row.game.fieldProvenance.lifetimeUnits.sourceUrl, latest.url);
    assert.deepEqual(row.game.fieldProvenance.lifetimeUnits.sourceIds, ["alinea-dec-2026"]);
  }
}
console.log(`Verified ${officialSalesEvents.length} official title and franchise milestones with source and unit checks.`);
