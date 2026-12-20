import { currentModelVersion, gameProfiles, games, officialSalesEvents, platforms, releases, salesReviewDate, sources } from "@/data/normalized/seed";
import { launchRecords } from "@/data/normalized/launch-records";
import { rockstarWatch, viSalesEstimates, watchAsOf } from "@/data/normalized/rockstar-watch";
import rawSourceSnapshots from "@/data/raw/source-snapshots.json";
import { derivedSalesFacts, getDashboardRows, getSourceIdsForGame } from "@/lib/data/repository";
import { isOfficialBaselineStale, officialDataFreshness } from "@/lib/data/freshness";
import { SourceSnapshot } from "@/types/domain";
import { reviewedSourceHash } from "@/scripts/reviewed-source";

const errors: string[] = [];
const warnings: string[] = [];
const sourceById = new Map(sources.map((source) => [source.id, source]));
const sourceSnapshots = rawSourceSnapshots as SourceSnapshot[];
const snapshotBySourceId = new Map(sourceSnapshots.map((snapshot) => [snapshot.sourceId, snapshot]));

function isCalendarDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
}

function checkPublication(id: string, date: string, cutoff: string, url: string, fields: string[]) {
  if (!isCalendarDate(date) || date > cutoff) errors.push(`${id} has an invalid publication date for the ${cutoff} review.`);
  if (!URL.canParse(url) || new URL(url).protocol !== "https:") errors.push(`${id} needs a valid HTTPS source link.`);
  if (fields.some(field => !field?.trim())) errors.push(`${id} has a missing label, source or description.`);
}

const launchKeys = new Set<string>();
const windows = ["pre_release", "day_one", "three_days", "first_week"];
for (const record of launchRecords) {
  const { gameId, territory, metric, window, reportedOn, valueM } = record;
  // Early reports can describe different periods even within the same country.
  const key = [gameId, territory, metric, window, window === "early_report" ? record.windowLabel : ""].join("/");
  if (launchKeys.has(key)) errors.push(`Duplicate launch observation ${key}.`);
  launchKeys.add(key);
  checkPublication(key, reportedOn, salesReviewDate, record.sourceUrl, [record.sourceName, record.windowLabel, record.note]);
  const game = games.find(item => item.id === gameId);
  if (!game || game.title !== record.title || game.releaseYear !== record.year) errors.push(`${key} does not match its catalog entry.`);
  if (game && window !== "pre_release" && reportedOn < game.originalReleaseDate) errors.push(`${key} predates the game release.`);
  if (!Number.isFinite(valueM) || valueM <= 0) errors.push(`${key} has an invalid value in millions.`);
  const prior = launchRecords.find(item => item.gameId === gameId && item.territory === territory && item.metric === metric &&
    windows.includes(item.window) && windows.indexOf(item.window) < windows.indexOf(window) && item.valueM > valueM);
  if (prior) errors.push(`${key} is below the earlier cumulative ${prior.window} figure.`);

  // A title's worldwide shipment report can also appear in the sales history.
  // Compare only disclosures that share the same reporting date and measure.
  if (metric === "shipped" && territory === "Worldwide") {
    const matching = officialSalesEvents.find(event => event.gameId === gameId && event.asOfDate === reportedOn &&
      event.metricUnit === "million_units" && event.metricName.endsWith("sell-in"));
    const qualifier = record.qualifier === "about" ? "approximately" : record.qualifier;
    if (matching && (matching.metricValueM !== valueM || matching.qualifier !== qualifier)) {
      errors.push(`${key} conflicts with shipment disclosure ${matching.id}.`);
    }
  }
}

if (!isCalendarDate(watchAsOf)) errors.push("Invalid Rockstar Watch review date.");
const watchById = new Map(rockstarWatch.map(item => [item.id, item]));
if (watchById.size !== rockstarWatch.length) errors.push("Duplicate Rockstar Watch IDs.");
for (const item of rockstarWatch) {
  checkPublication(item.id, item.date, watchAsOf, item.url, [item.id, item.source, item.title, item.label, item.value, item.detail]);
}

const vi = games.find(game => game.id === "gta_vi");
if (!vi || vi.originalReleaseDate !== watchById.get("vi-launch")?.date) errors.push("GTA VI launch date differs from Rockstar Watch.");
for (const [id, window, metric, name, unit] of [
  ["vi-day-one", "day_one", "retail_usd", "Day-one retail sales", "usd_millions"],
  ["vi-presales", "pre_release", "sold_through", "Pre-release sales", "million_units"]
] as const) {
  const launch = launchRecords.find(item => item.gameId === "gta_vi" && item.territory === "Worldwide" &&
    item.window === window && item.metric === metric);
  const event = officialSalesEvents.find(item => item.gameId === "gta_vi" && item.metricName === name);
  const report = watchById.get(id);
  if (!launch || !event || event.metricUnit !== unit || event.metricValueM !== launch.valueM ||
      event.asOfDate !== vi?.originalReleaseDate || report?.status !== "Reported" || report.category !== "GTA VI" ||
      report.date !== launch.reportedOn || report.url !== launch.sourceUrl ||
      report.value !== (unit === "usd_millions" ? `$${launch.valueM / 1000}B` : `${launch.valueM}M`)) {
    errors.push(`${id} must match the Rockstar launch disclosure across sales history, launch records and watch items.`);
  }
}

const estimateIds = new Set<string>();
if (!viSalesEstimates.length) errors.push("Missing GTA VI sell-through estimates.");
for (const [index, item] of viSalesEstimates.entries()) {
  const previous = viSalesEstimates[index - 1];
  const report = watchById.get(item.id);
  checkPublication(item.id, item.date, watchAsOf, item.url, [item.id, item.period, item.title, item.detail]);
  if (estimateIds.has(item.id)) errors.push(`Duplicate GTA VI estimate ${item.id}.`);
  estimateIds.add(item.id);
  if (!Number.isSafeInteger(item.copies) || item.copies <= 0 || !Number.isSafeInteger(item.grossUsd) || item.grossUsd <= 0) {
    errors.push(`${item.id} needs positive whole copies and US dollars.`);
  }
  if ((vi && item.date < vi.originalReleaseDate) || (previous &&
      (item.date < previous.date || item.copies < previous.copies || item.grossUsd < previous.grossUsd))) {
    errors.push(`${item.id} is out of order or reduces a cumulative GTA VI estimate. Check the report and its units.`);
  }
  if (!report || report.status !== "Estimate" || report.category !== "GTA VI" ||
      report.date !== item.date || report.url !== item.url || report.value !== `${item.copies / 1e6}M`) {
    errors.push(`${item.id} must appear as a third-party GTA VI estimate with the correct source, date and copy count.`);
  }
}

for (const event of officialSalesEvents) {
  const source = sourceById.get(event.sourceId);
  if (!source) {
    errors.push(`Official event ${event.id} references missing source ${event.sourceId}.`);
  } else if (event.isOfficial && source.trustTier !== 1) {
    errors.push(`Official event ${event.id} is not backed by a Tier 1 source.`);
  }
}

for (const source of sources) {
  const snapshot = snapshotBySourceId.get(source.id);
  if (!snapshot) {
    errors.push(`Source ${source.id} has no ingestion snapshot.`);
    continue;
  }

  if (source.trustTier === 1 && snapshot.reviewStatus !== "approved") {
    errors.push(`Tier 1 source ${source.id} has unapproved snapshot status ${snapshot.reviewStatus}.`);
  }
  if (snapshot.sourceUrl !== source.sourceUrl ||
      (snapshot.extractionMethod === "reviewed_record_hash" && snapshot.contentHash !== reviewedSourceHash(source))) {
    errors.push(`${source.id} has changed since its source review.`);
  }

  if (snapshot.reviewStatus === "needs_review") {
    warnings.push(`Source ${source.id} needs review: ${snapshot.notes}`);
  }

  if (snapshot.reviewStatus === "documented_exception") {
    warnings.push(`Source ${source.id} has a documented exception: ${snapshot.notes}`);
  }
}

for (const game of games) {
  if (!game.releaseContext.trim()) errors.push(`${game.id} is missing release context.`);
  if (!game.roleContext.trim()) errors.push(`${game.id} is missing Rockstar role context.`);
  if (!Object.keys(game.fieldProvenance).length) errors.push(`${game.id} is missing field provenance.`);

  for (const [field, provenance] of Object.entries(game.fieldProvenance)) {
    if (!provenance.label || !provenance.reason) {
      errors.push(`${game.id}.${field} has incomplete provenance copy.`);
    }

    for (const sourceId of provenance.sourceIds ?? []) {
      if (!sourceById.has(sourceId)) errors.push(`${game.id}.${field} references missing source ${sourceId}.`);
    }
  }

  const sourceIds = getSourceIdsForGame(game.id);
  if (!sourceIds.length) errors.push(`${game.id} has no source trail.`);
}

const platformStarts = new Map(platforms.map(platform => [platform.id, platform.releaseYear]));
const releaseStarts = new Map(releases.map(release => [
  `${release.gameId}/${release.platformId}`,
  Math.max(Number(release.releaseDate.slice(0, 4)), platformStarts.get(release.platformId) ?? Infinity)
]));
const allocated = new Map<string, number>();
const allocatedByPlatform = new Map<string, number>();
const allocatedByYear = new Map<string, number>();
for (const fact of derivedSalesFacts) {
  if (!fact.modelVersion) errors.push(`${fact.id} is missing modelVersion.`);
  if (fact.modelVersion !== currentModelVersion) warnings.push(`${fact.id} uses ${fact.modelVersion}, expected ${currentModelVersion}.`);
  if (!fact.uncertaintyRange) errors.push(`${fact.id} is missing uncertainty range.`);
  if (!fact.isModeled) errors.push(`${fact.id} is a modeled split and cannot be labeled official.`);
  if (fact.year < (releaseStarts.get(`${fact.gameId}/${fact.platformId}`) ?? Infinity)) {
    errors.push(`${fact.id} precedes the tracked platform release.`);
  }
  allocated.set(fact.gameId, (allocated.get(fact.gameId) ?? 0) + fact.estimatedUnitsSoldM);
  const device = `${fact.gameId}/${fact.platformId}`;
  const period = `${fact.gameId}/${fact.year}`;
  allocatedByPlatform.set(device, (allocatedByPlatform.get(device) ?? 0) + fact.estimatedUnitsSoldM);
  allocatedByYear.set(period, (allocatedByYear.get(period) ?? 0) + fact.estimatedUnitsSoldM);
  for (const sourceId of fact.sourceIds) {
    if (!sourceById.has(sourceId)) errors.push(`${fact.id} references missing source ${sourceId}.`);
  }
}

for (const row of getDashboardRows()) {
  if (Math.abs((allocated.get(row.game.id) ?? 0) - row.blendedUnitsM) > 0.0005) {
    errors.push(`${row.game.id} annual allocations do not reconcile to the title benchmark.`);
  }
  const profile = gameProfiles.find(item => item.gameId === row.game.id);
  for (const [id, share] of Object.entries(profile?.platformShares ?? {})) {
    const key = `${row.game.id}/${id}`;
    if (Math.abs((allocatedByPlatform.get(key) ?? 0) - share * row.blendedUnitsM) > 0.0005) {
      errors.push(`${key} allocations do not reconcile to the modeled platform share.`);
    }
  }
  if (row.confirmedUnitsM) {
    const reports = officialSalesEvents.filter(item => item.gameId === row.game.id &&
      item.metricName.startsWith("Lifetime ") && item.metricUnit === "million_units");
    let cumulative = 0;
    for (let year = row.game.releaseYear; year <= Number(reports[0]?.asOfDate.slice(0, 4)); year++) {
      const last = reports.find(item => item.asOfDate.startsWith(String(year)));
      cumulative += allocatedByYear.get(`${row.game.id}/${year}`) ?? 0;
      if (!last || Math.abs(cumulative - last.metricValueM) > 0.0005) {
        errors.push(`${row.game.id} in ${year} does not reconcile to the last published milestone.`);
      }
    }
  }
  if (!row.game.fieldProvenance.lifetimeUnits) errors.push(`${row.game.id} dashboard KPI lacks lifetime provenance.`);
  if (!row.confidenceReasons.length) errors.push(`${row.game.id} lacks confidence reasons.`);
}

if (isOfficialBaselineStale()) {
  errors.push(
    `Review official sources. Internal checkpoint ${officialDataFreshness.reviewBy} has passed.`
  );
}

if (warnings.length) {
  console.warn(warnings.map((warning) => `warning: ${warning}`).join("\n"));
}

if (errors.length) {
  console.error(errors.map((error) => `error: ${error}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Data validation passed for ${games.length} games, ${derivedSalesFacts.length} derived facts, ${sources.length} sources, ${launchRecords.length} launch observations, ${rockstarWatch.length} watch items and ${viSalesEstimates.length} GTA VI estimates.`);
}
