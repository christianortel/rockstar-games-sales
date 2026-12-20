import { derivedSalesFacts } from "@/lib/data/repository";
import { launchRecords } from "@/data/normalized/launch-records";
import { rockstarWatch, viSalesEstimates } from "@/data/normalized/rockstar-watch";
import { games, methodologies, officialSalesEvents, platforms, regions, releases, sources } from "@/data/normalized/seed";

function toSnakeCaseRecord<T extends object>(record: T) {
  return Object.fromEntries(
    Object.entries(record as Record<string, unknown>).map(([key, value]) => [
      key.replace(/[A-Z]/g, (match) => `_${match.toLowerCase()}`),
      value
    ])
  );
}

export const sqlLabTables = {
  launch_records: launchRecords.map(toSnakeCaseRecord),
  vi_sales_estimates: viSalesEstimates.map(toSnakeCaseRecord),
  rockstar_watch: rockstarWatch.map(toSnakeCaseRecord),
  official_sales_events: officialSalesEvents.map(toSnakeCaseRecord),
  games: games.map(toSnakeCaseRecord),
  releases: releases.map(toSnakeCaseRecord),
  platforms: platforms.map(toSnakeCaseRecord),
  regions: regions.map(toSnakeCaseRecord),
  derived_sales_facts: derivedSalesFacts.map(toSnakeCaseRecord),
  methodologies: methodologies.map(toSnakeCaseRecord),
  sources: sources.map(toSnakeCaseRecord)
} as const;

export type LabTableName = keyof typeof sqlLabTables;

const tableNotes: Record<LabTableName, string> = {
  launch_records: "Launch milestones in millions. Compare the same metric, territory and time window.",
  vi_sales_estimates: "Alinea’s cumulative GTA VI estimates in individual copies and US dollars. Dates are publication dates.",
  rockstar_watch: "News, projections and reported results. Each row includes a date and a link to its source.",
  official_sales_events: "Publisher disclosures. Values are in millions of copies or dollars. Check each qualifier.",
  games: "One row per catalog entry, including expansions and online services. Unit totals are in millions.",
  releases: "Platform releases. Join game_id to games.id and platform_id to platforms.id.",
  platforms: "Hardware, manufacturer and platform family.",
  regions: "Regions used in the sales model.",
  derived_sales_facts: "Modeled sales in millions by title, platform, region and year. Avoid summing cumulative values.",
  methodologies: "Assumptions and known limitations of the model.",
  sources: "Reference links, publisher names and review dates."
};

// Include optional fields even if they are missing from the first row.
export const sqlLabSchema = (Object.keys(sqlLabTables) as LabTableName[]).map((name) => {
  const data = sqlLabTables[name];
  const fields = new Map<string, string>();
  for (const row of data) {
    for (const [key, value] of Object.entries(row)) {
      if (!fields.has(key) || fields.get(key) === "null") {
        const type = value == null ? "null" : typeof value;
        fields.set(key, type === "object" ? "json" : type === "string" ? "text" : type);
      }
    }
  }
  return { name, count: data.length, fields: [...fields], description: tableNotes[name] };
});

export const sqlLabPresets = [
  {
    label: "Opening day",
    description: "Compare first-day spending on GTA IV, V and VI in millions of US dollars.",
    query: `SELECT title, value_m AS usd_m,
       qualifier, [year]
FROM launch_records
WHERE metric = 'retail_usd'
  AND [window] = 'day_one'
  AND territory = 'Worldwide'
ORDER BY value_m DESC`
  },
  {
    label: "GTA VI estimates",
    description: "Alinea estimates cumulative sales to players. A true above_gross flag marks a lower bound.",
    query: `SELECT [period], copies,
       gross_usd, above_gross,
       [date] AS published
FROM vi_sales_estimates
ORDER BY [date]`
  },
  {
    label: "GTA Online",
    description: "Find GTA Online spending trends, GTA+ membership updates and upcoming events.",
    query: `SELECT [date], category, [status],
       title, [value], label, url
FROM rockstar_watch
WHERE category IN ('GTA Online', 'GTA+')
ORDER BY [date] DESC`
  },
  {
    label: "Sales milestones",
    description: "Track the latest reported GTA V and Red Dead Redemption 2 milestones in millions of copies.",
    query: `SELECT g.title, e.as_of_date, e.qualifier,
       e.metric_value_m AS copies_m, e.source_url
FROM official_sales_events AS e
JOIN games AS g ON e.game_id = g.id
WHERE e.game_id IN ('gta_v', 'red_dead_redemption_2')
  AND e.metric_unit = 'million_units'
ORDER BY e.as_of_date DESC`
  },
  {
    label: "Platforms",
    description: "Count distinct catalog entries released on each platform family.",
    query: `SELECT p.family, COUNT(DISTINCT r.game_id) AS titles
FROM releases AS r
JOIN platforms AS p ON r.platform_id = p.id
GROUP BY p.family
ORDER BY titles DESC`
  },
  {
    label: "Modeled sales",
    description: "Explore estimated GTA V sales by platform. Take-Two does not publish these splits.",
    query: `SELECT p.name, ROUND(SUM(f.estimated_units_sold_m), 2) AS units_m
FROM derived_sales_facts AS f
JOIN platforms AS p ON p.id = f.platform_id
WHERE f.game_id = 'gta_v'
GROUP BY p.name
ORDER BY units_m DESC`
  }
] as const;
