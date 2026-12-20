import {
  derivedSalesFacts,
  getDashboardRows,
  getOfficialEventsForGame,
  getPlatformOptions,
  getRegionOptions,
} from "@/lib/data/repository";
import { viSalesEstimates } from "@/data/normalized/rockstar-watch";
import { filterDashboardRows, resolveMetricValue } from "@/lib/metrics/aggregations";
import type { DashboardGameRow, DerivedSalesFact, FilterState, MetricMode } from "@/types/domain";

const catalog = getDashboardRows();
const platforms = new Map(getPlatformOptions().map((platform) => [platform.id, platform]));
const regions = new Map(getRegionOptions().map((region) => [region.id, region.name]));
const factsByGame = new Map<string, DerivedSalesFact[]>();
for (const fact of derivedSalesFacts) {
  const facts = factsByGame.get(fact.gameId) ?? [];
  facts.push(fact);
  factsByGame.set(fact.gameId, facts);
}

export const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: date.includes("T") ? "America/New_York" : "UTC"
  }).format(new Date(date));

export function formatSales(value: number, metric: MetricMode) {
  const scale = value >= 1000 ? 1000 : value >= 1 ? 1 : 0.001;
  const suffix = scale === 1000 ? "B" : scale === 1 ? "M" : "K";
  return (metric === "revenue" ? "$" : "") + Number((value / scale).toFixed(scale === 1000 ? 2 : 1)) + suffix;
}

export type SalesRow = DashboardGameRow & {
  value: number;
  rank: number;
  basis: "Official" | "Modeled" | "Alinea est.";
  qualifier: string;
  url?: string;
  asOf?: string;
};

export function displayValue(row: SalesRow, metric: MetricMode) {
  const value = formatSales(row.value, metric);
  if (row.qualifier === "over") return value + "+";
  if (row.qualifier === "nearly") return "Nearly " + value;
  if (row.qualifier === "approximately") return "≈" + value;
  return value;
}

export function byValue(group: Map<string, number>) {
  return Array.from(group, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

function add<K>(group: Map<K, number>, key: K, value: number) {
  group.set(key, (group.get(key) ?? 0) + value);
}

// The year range selects releases. Hardware and region filters narrow actual
// allocations, including in rankings, downloads and all four breakdowns.
export function selectSales(filters: FilterState) {
  const { metricMode: metric, dataMode: mode } = filters;
  const split = [filters.platform, filters.family, filters.generation, filters.region].some((v) => v !== "all");
  const rows: SalesRow[] = [];
  const franchises = new Map<string, number>();
  const devices = new Map<string, number>();
  const generations = new Map<string, number>();
  const markets = new Map<string, number>();
  const years = new Map<number, number>();
  const deviceYears = new Map<number, Map<string, number>>();
  const matching = filterDashboardRows(catalog, filters);
  const services = [];

  for (const row of matching) {
    const { game } = row;
    if (game.kind === "online_service") {
      services.push(game);
      continue;
    }
    if (mode === "confirmed" && row.confirmedUnitsM == null) continue;
    const facts = factsByGame.get(game.id) ?? [];
    const weight = facts.reduce((sum, fact) => sum + fact.estimatedUnitsSoldM, 0);
    if (!weight) continue;

    // Normalize rounded fact weights back to each title's full benchmark.
    const report = game.id === "gta_vi" ? viSalesEstimates.at(-1) : undefined;
    const benchmark = report
      ? (metric === "revenue" ? report.grossUsd : report.copies) / 1_000_000
      : resolveMetricValue(row, metric, mode);
    let selected = 0;
    for (const fact of facts) {
      const platform = platforms.get(fact.platformId);
      if (!platform || (filters.platform !== "all" && platform.id !== filters.platform)
        || (filters.family !== "all" && platform.family !== filters.family)
        || (filters.generation !== "all" && platform.generation !== filters.generation)
        || (filters.region !== "all" && fact.regionId !== filters.region)
        || fact.estimatedUnitsSoldM <= 0) continue;
      const value = benchmark * fact.estimatedUnitsSoldM / weight;
      selected += value;
      add(devices, platform.name, value);
      add(generations, platform.generation.toUpperCase().replace(/^GEN/, "Gen "), value);
      add(markets, regions.get(fact.regionId) ?? fact.regionId, value);
      add(years, fact.year, value);
      const yearMix = deviceYears.get(fact.year) ?? new Map<string, number>();
      add(yearMix, platform.name, value);
      deviceYears.set(fact.year, yearMix);
    }
    const value = split ? selected : benchmark;
    if (value <= 0) continue;
    const event = !split && metric === "units" && mode !== "estimated" && row.confirmedUnitsM != null
      ? getOfficialEventsForGame(game.id).find((item) => item.metricUnit === "million_units" && item.metricValueM === value)
      : undefined;
    const analyst = !split ? report : undefined;
    rows.push({
      ...row,
      value,
      rank: 0,
      basis: event ? "Official" : analyst ? "Alinea est." : "Modeled",
      url: event?.sourceUrl ?? analyst?.url,
      asOf: event?.asOfDate ?? analyst?.date,
      qualifier: event?.qualifier ?? (analyst?.aboveGross && metric === "revenue" ? "over" : ""),
    });
    add(franchises, game.franchise, value);
  }

  rows.sort((a,b) => b.value - a.value);
  rows.forEach((row, i) => { row.rank = i + 1; });
  let cumulative = 0;
  const timeline = [...years].sort(([a], [b]) => a - b).map(([year, value]) => {
    cumulative += value;
    return { year, value, cumulative, devices: byValue(deviceYears.get(year)!) };
  });
  return {
    rows, services, split, timeline,
    total: rows.reduce((sum, row) => sum + row.value, 0),
    franchises: byValue(franchises),
    devices: byValue(devices),
    generations: byValue(generations),
    markets: byValue(markets),
  };
}

export type Selection = ReturnType<typeof selectSales>;
