import { launchRecords } from "@/data/normalized/launch-records";
import { viSalesEstimates } from "@/data/normalized/rockstar-watch";
import { getOfficialEventsForGame } from "@/lib/data/repository";
import { formatPercent } from "@/lib/formatters";
import { buildGamePlatformBreakdown, buildGameRegionBreakdown } from "@/lib/metrics/presenters";
import type { DashboardGameRow } from "@/types/domain";

export const colors = ["#ff80ac", "#ffc34b", "#72cbff", "#80e7b1"];

const windows = [
  { key: "day_one", label: "Day one" },
  { key: "three_days", label: "First 3 days" },
  { key: "uk", label: "UK day one" }
] as const;

type WindowKey = (typeof windows)[number]["key"];
type Metric = WindowKey | "units" | "gross" | "platforms";

function opening(id: string, period: WindowKey) {
  return launchRecords.find(record => record.gameId === id && (period === "uk"
    ? record.metric === "sold_through" && record.window === "day_one" && record.territory === "United Kingdom"
    : record.metric === "retail_usd" && record.window === period && record.territory === "Worldwide"));
}

export function metricOptions(rows: DashboardGameRow[]) {
  // A missing disclosure is never a zero. Offer only windows with a real comparison.
  const common = windows.filter(({ key }) => rows.filter(row => opening(row.game.id, key)).length >= 2);
  return [
    ...common,
    { key: "units", label: "Units" },
    { key: "gross", label: "Est. sales" },
    { key: "platforms", label: "Platforms" }
  ] as const;
}

export function formatValue(millions: number, currency = false) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact", maximumFractionDigits: 2,
    ...(currency ? { style: "currency", currency: "USD", minimumFractionDigits: 0 } : {})
  }).format(millions * 1_000_000);
}

export function qualified(qualifier: string, value: string) {
  if (qualifier === "over") return value + "+";
  if (qualifier === "nearly") return "Nearly " + value;
  if (qualifier === "about" || qualifier === "approximately") return "≈" + value;
  return value;
}

export function month(date: string) {
  return new Date(date).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function milestones(row: DashboardGameRow) {
  // Historical checkpoints can be charted even if today's unit total is modeled.
  // Exclude pre-release orders, which are part of later consumer sales.
  return getOfficialEventsForGame(row.game.id)
    .filter(record => record.metricUnit === "million_units" && /^(Lifetime|Historical) /.test(record.metricName))
    .sort((a, b) => a.asOfDate.localeCompare(b.asOfDate));
}

type Measure = { value: number; formatted: string; source: string; url: string };

export function measure(row: DashboardGameRow, metric: Metric): Measure | undefined {
  const { game } = row;
  if (metric === "day_one" || metric === "three_days" || metric === "uk") {
    const record = opening(game.id, metric);
    return record && {
      value: record.valueM,
      formatted: qualified(record.qualifier, formatValue(record.valueM, record.metric === "retail_usd")),
      source: record.sourceName,
      url: record.sourceUrl
    };
  }
  if (metric === "platforms") {
    return {
      value: row.platforms.length,
      formatted: String(row.platforms.length),
      source: "Release history",
      url: `/game/${game.slug}#release-timeline`
    };
  }
  const gross = metric === "gross";
  const value = gross ? row.estimatedRevenueUsdM : row.blendedUnitsM;
  const formatted = formatValue(value, gross);
  if (!gross && row.confirmedUnitsM) {
    const event = milestones(row).at(-1);
    if (event) return {
      value,
      formatted: qualified(event.qualifier, formatted),
      source: "Take-Two · " + month(event.asOfDate),
      url: event.sourceUrl
    };
  }
  if (game.id === "gta_vi") {
    const report = viSalesEstimates[viSalesEstimates.length - 1];
    const estimate = (gross ? report.grossUsd : report.copies) / 1_000_000;
    return {
      value: estimate,
      formatted: formatValue(estimate, gross) + (gross && report.aboveGross ? "+" : ""),
      source: "Alinea estimate · " + month(report.date),
      url: report.url
    };
  }
  return {
    value, formatted,
    source: game.kind === "online_service" ? "Modeled equivalent" : "Catalog model",
    url: "/methodology"
  };
}

export function breakdown(row: DashboardGameRow) {
  const platforms = buildGamePlatformBreakdown(row.game.id);
  const regions = buildGameRegionBreakdown(row.game.id).sort((a, b) => b.value - a.value);
  const regionTotal = regions.reduce((sum, item) => sum + item.value, 0);
  return {
    platform: platforms[0]?.platform ? platforms[0].platform.name + " · " + formatPercent(platforms[0].share, 1) : "Unavailable",
    region: regionTotal ? regions[0].name + " · " + formatPercent(regions[0].value / regionTotal, 1) : "Unavailable"
  };
}

export const descriptions: Record<Metric, string> = {
  day_one: "Worldwide launch-day retail estimates in nominal US dollars. GTA V excluded Brazil and Japan, where it launched later.",
  three_days: "Worldwide retail sales over the first three days, in US dollars at the time. A plus sign marks a reported minimum.",
  uk: "Copies bought on launch day in the UK, according to Chart-Track. This panel covers UK retail only.",
  units: "Title totals use publisher figures or estimates where current figures are unavailable. Shipments and purchases can cover different periods.",
  gross: "Estimated gross sales in nominal US dollars. The catalog model multiplies units by average price. GTA VI uses Alinea’s estimate.",
  platforms: "Each tracked platform counts once, including ports and later generations. Hardware coverage spans the full release history."
};
