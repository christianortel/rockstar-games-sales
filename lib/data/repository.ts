import { gameAssets } from "@/config/gameAssets";
import { gameThemes } from "@/config/gameThemes";
import rawIngestionRuns from "@/data/raw/ingestion-runs.json";
import rawSourceSnapshots from "@/data/raw/source-snapshots.json";
import {
  annualMilestones,
  currentModelVersion,
  gameProfiles,
  games,
  methodologies,
  officialSalesEvents,
  platforms,
  regions,
  releases,
  salesReviewDate,
  sources,
  buildUncertaintyRange
} from "@/data/normalized/seed";
import {
  DashboardGameRow,
  DerivedSalesFact,
  Game,
  GameProfile,
  Methodology,
  Platform,
  Region,
  Release,
  SourceRecord,
  DashboardSummary,
  FieldAudit,
  IngestionRun,
  SourceSnapshot
} from "@/types/domain";
import { filterDashboardRows } from "@/lib/metrics/aggregations";
import { officialDataFreshness } from "@/lib/data/freshness";

const lastVerifiedAt = salesReviewDate;
const ingestionRuns = rawIngestionRuns as IngestionRun[];
const sourceSnapshots = rawSourceSnapshots as SourceSnapshot[];

function getProfile(gameId: string) {
  return gameProfiles.find((profile) => profile.gameId === gameId);
}

function platformAllocations(game: Game, profile: GameProfile, weights: number[]) {
  const devices = Object.entries(profile.platformShares).map(([platformId, share]) => {
    const release = releases.find(item => item.gameId === game.id && item.platformId === platformId);
    if (!release) throw new Error(`No release for ${game.id} on ${platformId}`);
    const start = Math.max(
      Number(release.releaseDate.slice(0, 4)),
      platforms.find(platform => platform.id === platformId)?.releaseYear ?? game.releaseYear
    );
    const offset = Math.max(0, start - game.releaseYear);
    return { platformId, offset, remaining: share * game.estimatedLifetimeUnitsM, amounts: [] as number[] };
  });

  if (game.confirmedLifetimeUnitsM) {
    // Preserve both the chronological milestones and our assumed lifetime
    // device totals. A later port only draws from changes after its release.
    for (const [index, weight] of weights.entries()) {
      const available = devices.filter(device => device.offset <= index);
      const capacity = available.reduce((sum, device) => sum + device.remaining, 0);
      const change = weight * game.confirmedLifetimeUnitsM;
      if (change > capacity + 1e-8) throw new Error(`Review platform shares for ${game.id} in ${game.releaseYear + index}.`);
      const fraction = capacity > 0 ? Math.min(1, change / capacity) : 0;
      for (const device of available) {
        const allocation = device.remaining * fraction;
        device.amounts.push(allocation);
        device.remaining -= allocation;
      }
    }
  } else {
    for (const device of devices) {
      const eligible = weights.slice(device.offset);
      const total = eligible.reduce((sum, weight) => sum + weight, 0);
      device.amounts = eligible.map(weight => device.remaining * (total > 0 ? weight / total : 1 / eligible.length));
    }
  }
  return devices;
}

function buildDerivedSalesFacts(): DerivedSalesFact[] {
  const rows: DerivedSalesFact[] = [];

  for (const game of games) {
    const profile = getProfile(game.id);
    if (!profile) continue;

    const reports = annualMilestones(game.id);
    const duration = reports.size || Number(lastVerifiedAt.slice(0, 4)) - game.releaseYear + 1;
    if (reports.size && !reports.has(game.releaseYear)) throw new Error(`Missing first-year milestone for ${game.id}`);
    const weights = Array.from({ length: duration }, (_, index) => profile.yearlyWeights[index] ?? 0);
    const sourcesByYear = weights.map((_, index) => {
      const year = game.releaseYear + index;
      const endpoints = [reports.get(year - 1), reports.get(year)].flatMap(report => report ? [report.sourceId] : []);
      return Array.from(new Set([
        ...endpoints,
        ...(game.fieldProvenance.lifetimeUnits.sourceIds ?? []),
        ...(game.id === "gta_vi" ? ["vice-vi-platforms"] : []),
        "manual-model-v1"
      ]));
    });

    for (const { platformId, offset, amounts } of platformAllocations(game, profile, weights)) {
      for (const [regionId, regionShare] of Object.entries(profile.regionShares)) {
        let cumulative = 0;

        amounts.forEach((amount, index) => {
          const year = game.releaseYear + offset + index;
          const units = amount * regionShare;
          const confidenceValue =
            profile.confidenceBase *
            (game.confirmedLifetimeUnitsM ? 1 : 0.82) *
            (year < 2010 ? 0.95 : 1);
          cumulative += units;

          rows.push({
            id: `${game.id}-${platformId}-${regionId}-${year}`,
            gameId: game.id,
            platformId,
            regionId,
            year,
            estimatedUnitsSoldM: Number(units.toFixed(6)),
            cumulativeUnitsSoldM: Number(cumulative.toFixed(6)),
            estimatedRevenueUsdM: Number((units * game.averageSellingPriceUsd).toFixed(6)),
            confidenceScore: Number(confidenceValue.toFixed(2)),
            methodologyId: game.methodologyId,
            modelVersion: currentModelVersion,
            uncertaintyRange: buildUncertaintyRange(units, confidenceValue),
            sourceIds: sourcesByYear[offset + index],
            isModeled: true,
            lastVerifiedAt
          });
        });
      }
    }
  }

  return rows;
}

export const derivedSalesFacts = buildDerivedSalesFacts();

const dashboardRowsCache: DashboardGameRow[] = games.map((game) => {
  const facts = getFactsForGame(game.id);
  const confidence =
    facts.reduce((sum, item) => sum + item.confidenceScore, 0) / Math.max(facts.length, 1);

  return {
    game,
    estimatedUnitsM: game.estimatedLifetimeUnitsM,
    confirmedUnitsM: game.confirmedLifetimeUnitsM,
    blendedUnitsM: game.confirmedLifetimeUnitsM ?? game.estimatedLifetimeUnitsM,
    estimatedRevenueUsdM: Number((game.estimatedLifetimeUnitsM * game.averageSellingPriceUsd).toFixed(1)),
    platforms: getPlatformsForGame(game.id),
    confidence: Number(confidence.toFixed(2)),
    confidenceReasons: game.confidenceReasons
  };
});

function rowsByCoverage(coverage: Game["analyticsCoverage"][]) {
  return dashboardRowsCache.filter((row) => coverage.includes(row.game.analyticsCoverage));
}

export function getAllGames() {
  return games;
}

export function getGameBySlug(slug: string) {
  return games.find((game) => game.slug === slug);
}

export function getGameDetail(slug: string) {
  const game = getGameBySlug(slug);
  if (!game) return undefined;

  return {
    game,
    row: getDashboardRows().find((item) => item.game.id === game.id),
    releases: getReleasesForGame(game.id),
    sources: getSourceRecords(getSourceIdsForGame(game.id)),
    officialEvents: getOfficialEventsForGame(game.id),
    modelAudit: getModelAudit(game.id)
  };
}

export function getGameById(gameId: string) {
  return games.find((game) => game.id === gameId);
}

export function getPlatformsForGame(gameId: string): Platform[] {
  const ids = releases.filter((release) => release.gameId === gameId).map((release) => release.platformId);
  return platforms.filter((platform) => ids.includes(platform.id));
}

export function getReleasesForGame(gameId: string) {
  return releases
    .filter((release) => release.gameId === gameId)
    .sort((a, b) => new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime());
}

export function getAllReleases(): Release[] {
  return releases.slice().sort((a, b) => new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime());
}

export function getFactsForGame(gameId: string) {
  return derivedSalesFacts.filter((fact) => fact.gameId === gameId);
}

export function getThemeForGame(gameId: string) {
  const game = getGameById(gameId);
  return game ? gameThemes[game.themeKey] : gameThemes.heist_gold;
}

export function getAssetForGame(gameId: string) {
  return gameAssets[gameId];
}

export function getMethodology(methodologyId: string) {
  return methodologies.find((item) => item.id === methodologyId);
}

export function getAllMethodologies(): Methodology[] {
  return methodologies;
}

export function getSourceRecords(sourceIds?: string[]) {
  return sourceIds?.length ? sources.filter((source) => sourceIds.includes(source.id)) : sources;
}

export function getAllSources(): SourceRecord[] {
  return sources;
}

export function getOfficialEventsForGame(gameId: string) {
  return officialSalesEvents.filter((event) => event.gameId === gameId);
}

export function getOfficialEventsForFranchise(franchise: string) {
  return officialSalesEvents.filter((event) => event.franchise === franchise);
}

export function getSourceIdsForGame(gameId: string) {
  const factSourceIds = getFactsForGame(gameId).flatMap((fact) => fact.sourceIds);
  const eventSourceIds = getOfficialEventsForGame(gameId).map((event) => event.sourceId);
  const game = getGameById(gameId);
  const provenanceSourceIds = game
    ? Object.values(game.fieldProvenance).flatMap((item) => item.sourceIds ?? [])
    : [];

  return Array.from(new Set([...factSourceIds, ...eventSourceIds, ...provenanceSourceIds]));
}

export function getSourcesForField(gameId: string, fieldName: keyof Game["fieldProvenance"]) {
  const game = getGameById(gameId);
  const sourceIds = game?.fieldProvenance[fieldName]?.sourceIds ?? [];
  return getSourceRecords(sourceIds);
}

export function getFieldAudits(gameId?: string): FieldAudit[] {
  return games
    .filter((game) => !gameId || game.id === gameId)
    .flatMap((game) =>
      Object.entries(game.fieldProvenance).map(([fieldName, provenance]) => ({
        id: `${game.id}-${fieldName}`,
        gameId: game.id,
        fieldName: fieldName as FieldAudit["fieldName"],
        provenance,
        modelVersion: provenance.tag === "modeled" || provenance.tag === "inherited" ? currentModelVersion : undefined,
        reviewedAt: getLastVerifiedAt(),
        reviewStatus: provenance.tag === "modeled" ? "pending" : "approved",
        notes:
          provenance.tag === "official"
            ? "Official field-level anchor is backed by a primary source."
            : "Field is documented for review and can be upgraded as stronger sourcing becomes available."
      }))
    );
}

export function getModelAudit(gameId: string) {
  const game = getGameById(gameId);
  const profile = getProfile(gameId);
  const facts = getFactsForGame(gameId);
  const methodology = game ? getMethodology(game.methodologyId) : undefined;

  return {
    gameId,
    modelVersion: currentModelVersion,
    methodology,
    profile,
    fieldAudits: getFieldAudits(gameId),
    derivedFactCount: facts.length,
    modeledFactCount: facts.filter((fact) => fact.isModeled).length,
    averageConfidence: facts.length
      ? Number((facts.reduce((sum, fact) => sum + fact.confidenceScore, 0) / facts.length).toFixed(2))
      : 0,
    sourceIds: getSourceIdsForGame(gameId)
  };
}

export function getIngestionStatus() {
  const latestRun = ingestionRuns.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];

  return {
    latestRun,
    runs: ingestionRuns,
    sourceSnapshots,
    latestOfficialAsOfDate: officialDataFreshness.latestOfficialAsOfDate,
    nextOfficialReportDate: officialDataFreshness.nextOfficialReportDate,
    modelVersion: currentModelVersion,
    databaseConfigured: Boolean(process.env.DATABASE_URL)
  };
}

function buildDashboardKpiValue(
  value: number,
  unit: string,
  row: DashboardGameRow | undefined,
  field: keyof Game["fieldProvenance"]
) {
  const provenance =
    row?.game.fieldProvenance[field] ??
    games[0].fieldProvenance[field];
  const confidence = row?.confidence ?? 0.5;

  return {
    value: Number(value.toFixed(2)),
    unit,
    provenance,
    confidence,
    sourceIds: provenance.sourceIds ?? [],
    modelVersion: currentModelVersion,
    range: buildUncertaintyRange(value, confidence)
  };
}

export function getDashboardSummary(filters?: Parameters<typeof filterDashboardRows>[1]): DashboardSummary {
  // GTA Online and Red Dead Online reach includes owners of the base
  // game. Counting that reach as additional purchases would double-count.
  const rows = (filters ? filterDashboardRows(getDashboardRows(), filters) : getDashboardRows())
    .filter(row => row.game.kind !== "online_service");
  const officialRows = rows.filter((row) => row.confirmedUnitsM);
  const modeledRows = rows.filter((row) => !row.confirmedUnitsM);
  const totalUnits = rows.reduce((sum, row) => sum + row.blendedUnitsM, 0);
  const totalRevenue = rows.reduce((sum, row) => sum + row.estimatedRevenueUsdM, 0);
  const averageConfidence = rows.reduce((sum, row) => sum + row.confidence, 0) / Math.max(rows.length, 1);
  const strongestOfficialAnchor = officialRows.slice().sort((a, b) => b.blendedUnitsM - a.blendedUnitsM)[0];
  const highestUncertaintyTitle = rows.slice().sort((a, b) => a.confidence - b.confidence)[0];
  const latestRun = getIngestionStatus().latestRun;
  const salesTotal = (value: number, field: "lifetimeUnits" | "revenueEstimate") => {
    const unit = field === "lifetimeUnits" ? "million_units" : "usd_millions";
    const sourceIds = Array.from(new Set(rows.flatMap(row => row.game.fieldProvenance[field].sourceIds ?? [])));
    return {
      ...buildDashboardKpiValue(value, unit, rows[0], field),
      sourceIds,
      confidence: Number(averageConfidence.toFixed(2)),
      range: buildUncertaintyRange(value, averageConfidence),
      provenance: {
        tag: "modeled" as const,
        label: "Catalog estimate",
        reason: "The total combines title benchmarks and model estimates. Standalone online services are excluded.",
        sourceIds
      }
    };
  };

  return {
    totalUnits: salesTotal(totalUnits, "lifetimeUnits"),
    totalRevenue: salesTotal(totalRevenue, "revenueEstimate"),
    officialAnchorCount: buildDashboardKpiValue(officialRows.length, "titles", strongestOfficialAnchor ?? rows[0], "lifetimeUnits"),
    modeledTitleCount: buildDashboardKpiValue(modeledRows.length, "titles", highestUncertaintyTitle ?? rows[0], "metadata"),
    averageConfidence: buildDashboardKpiValue(averageConfidence, "score", highestUncertaintyTitle ?? rows[0], "metadata"),
    strongestOfficialAnchor,
    highestUncertaintyTitle,
    latestOfficialAsOfDate: officialDataFreshness.latestOfficialAsOfDate,
    latestEnrichmentRunDate: latestRun?.completedAt ?? lastVerifiedAt,
    latestModelRunDate: latestRun?.completedAt ?? lastVerifiedAt
  };
}

export function getDashboardRows(): DashboardGameRow[] {
  return dashboardRowsCache;
}

export function getAnalyticsDashboardRows() {
  return rowsByCoverage(["featured", "supported"]);
}

export function getFeaturedDashboardRows() {
  return rowsByCoverage(["featured"]);
}

export function getFranchiseNames() {
  return Array.from(new Set(games.map((game) => game.franchise))).sort();
}

export function getGameKindOptions() {
  return Array.from(new Set(games.map((game) => game.kind))).sort();
}

export function getRegionOptions(): Region[] {
  return regions;
}

export function getPlatformOptions() {
  return platforms;
}

export function getPlatformFamilyOptions() {
  return Array.from(new Set(platforms.map((platform) => platform.family))).sort();
}

export function getGenerationOptions() {
  return Array.from(new Set(platforms.map((platform) => platform.generation)));
}

export function getRockstarRoleOptions() {
  return Array.from(new Set(games.map((game) => game.rockstarRole))).sort();
}

export function getStatusOptions() {
  return Array.from(new Set(games.map((game) => game.status))).sort();
}

export function getYearBounds() {
  return {
    min: Math.min(...games.map((game) => game.releaseYear)),
    max: new Date(lastVerifiedAt).getFullYear()
  };
}

export function getLastVerifiedAt() {
  return lastVerifiedAt;
}

export function getUniverseSummary() {
  const dashboardRows = getAnalyticsDashboardRows().filter(row => row.game.kind !== "online_service");
  const totalTrackedLifetimeUnits = dashboardRows.reduce((sum, row) => sum + row.blendedUnitsM, 0);
  const totalEstimatedRevenue = dashboardRows.reduce((sum, row) => sum + row.estimatedRevenueUsdM, 0);
  const totalPlatformsTracked = platforms.length;
  const bestSellingTitle = dashboardRows.slice().sort((a, b) => b.blendedUnitsM - a.blendedUnitsM)[0];
  const franchiseTotals = Object.entries(
    dashboardRows.reduce<Record<string, number>>((acc, row) => {
      acc[row.game.franchise] = (acc[row.game.franchise] ?? 0) + row.blendedUnitsM;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  return {
    totalTrackedLifetimeUnits: Number(totalTrackedLifetimeUnits.toFixed(1)),
    totalEstimatedRevenue: Number(totalEstimatedRevenue.toFixed(0)),
    totalGamesTracked: games.length,
    totalPlatformsTracked,
    bestSellingTitle: bestSellingTitle.game.title,
    bestSellingFranchise: franchiseTotals[0]?.[0] ?? "Grand Theft Auto"
  };
}
