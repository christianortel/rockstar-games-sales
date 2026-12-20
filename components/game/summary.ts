import type { LaunchRecord } from "@/data/normalized/launch-records";
import { rockstarWatch, viSalesEstimates } from "@/data/normalized/rockstar-watch";
import { getGameById, getOfficialEventsForGame } from "@/lib/data/repository";
import { formatCompactCurrency, formatLongDate } from "@/lib/formatters";
import type { DashboardGameRow, Game } from "@/types/domain";

const summaries: Record<string, string> = {
  gta_vi: "Jason and Lucia bring GTA back to Vice City. Their first day in Leonida set a new record for an entertainment launch.",
  gta_v: "Michael, Franklin and Trevor first hit Los Santos on PS3 and Xbox 360. Their story has spanned three console generations.",
  red_dead_redemption_2: "Eight days into Arthur Morgan’s ride, Rockstar had shipped more copies than the first Redemption managed in eight years.",
  red_dead_redemption: "John Marston’s story reached PC more than 14 years after its debut on Xbox 360 and PS3.",
  gta_iv: "Niko Bellic’s first week in Liberty City sold about six million copies across PS3 and Xbox 360.",
  vice_city: "Tommy Vercetti landed on PS2 in 2002. Ten years later, Vice City fit in your pocket.",
  san_andreas: "CJ’s return to Los Santos started on PS2. In the UK alone, about half a million copies sold on the first day.",
  bully: "Jimmy Hopkins started at Bullworth Academy on PS2. The Scholarship and Anniversary editions took him from consoles to phones.",
  midnight_club_3: "Street racing went portable when the PSP edition followed the PS2 and Xbox releases in 2005.",
  max_payne_3: "Max traded New York for São Paulo. Take-Two shipped about three million console copies at launch.",
  la_noire: "Cole Phelps started solving cases on PS3 and Xbox 360. Six years later, players could revisit 1940s Los Angeles in VR.",
  gta_online: "The online side of Los Santos has its own economy. Follow player spending, GTA+ membership and the latest events.",
  red_dead_online: "The multiplayer frontier shares its world with Red Dead Redemption 2. Players can own both, so counts can overlap."
};

export function summaryFor(game: Game) {
  if (summaries[game.id]) return summaries[game.id];
  const summary = game.shortDescription;
  if (summary.length > 25 && !summary.endsWith("...") && summary.includes(String(game.releaseYear))) return summary;
  const parent = game.parentGameId && getGameById(game.parentGameId);
  return parent ? `This ${game.kind.replaceAll("_", " ")} followed ${parent.title} in ${game.releaseYear}.` : "";
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
export const metricLabels = { retail_usd: "Retail sales", sold_through: "Copies sold", shipped: "Copies shipped" };

function valueLabel(value: string, qualifier: string) {
  if (qualifier === "over") return value + "+";
  if (qualifier === "nearly") return "Nearly " + value;
  if (qualifier === "about" || qualifier === "approximately") return "≈" + value;
  return value;
}

export function launchValue(record: LaunchRecord) {
  const amount = compact.format(Math.round(record.valueM * 1_000_000));
  const value = record.metric === "retail_usd" ? `$${amount}` : amount;
  return valueLabel(value, record.qualifier);
}

type Headline = { label: string; value: string; note: string; url: string };

export function getHeadlines(row: DashboardGameRow, records: LaunchRecord[]): Headline[] {
  const { game } = row;
  const platforms = {
    label: "Platforms tracked", value: String(row.platforms.length), note: "Release timeline", url: "#release-timeline"
  };

  if (game.id === "gta_vi") {
    const latest = viSalesEstimates[viSalesEstimates.length - 1];
    const note = `Alinea est. · ${formatLongDate(latest.date)}`;
    const opening = records.filter((record) => record.territory === "Worldwide" &&
      ((record.window === "day_one" && record.metric === "retail_usd") || record.window === "pre_release"));
    return [
      ...opening.map((record) => ({
        label: record.window === "pre_release" ? "Pre-release copies" : "Day-one retail sales",
        value: launchValue(record),
        note: record.window === "pre_release" ? "Rockstar reported" : "Rockstar estimate",
        url: record.sourceUrl
      })),
      { label: "Copies sold to players", value: compact.format(latest.copies), note, url: latest.url },
      { label: "Gross sales", value: formatCompactCurrency(latest.grossUsd / 1_000_000) + (latest.aboveGross ? "+" : ""), note, url: latest.url }
    ];
  }

  if (game.kind === "online_service") {
    const ids = game.id === "gta_online" ? ["online-fy26", "online-safehouse", "plus-members"] : ["red-dead-winter"];
    const facts = ids.flatMap((id) => rockstarWatch.filter((item) => item.id === id));
    return [
      ...facts.map(({ id, value, url, label, source }) => ({
        value, url, label: id === "plus-members" ? "GTA+ member growth" : label,
        note: id === "online-safehouse" ? "Take-Two · Oct–Dec 2025" : id === "plus-members" ? "Take-Two · Jul–Sep 2026" : source
      })),
      platforms
    ];
  }

  const official = getOfficialEventsForGame(game.id)
    .filter((event) => event.metricUnit === "million_units" && /^(Lifetime|Historical) /.test(event.metricName))
    .sort((a, b) => b.asOfDate.localeCompare(a.asOfDate))[0];
  const first = records.find((r) => r.territory === "Worldwide") ?? records[0];
  const territory = !first || first.territory === "Worldwide" ? "" : first.territory.replace("United Kingdom", "UK").replace("United States", "US") + " ";
  const copies = {
    label: "Estimated copies", value: compact.format(row.blendedUnitsM * 1_000_000),
    note: "Lifetime model", url: "#provenance-layer"
  };
  const headline = official ? {
    label: official.metricName.replace("sell-in", "shipments"),
    value: valueLabel(official.metricValueM + "M", official.qualifier),
    note: `Take-Two · ${formatLongDate(official.asOfDate)}`,
    url: official.sourceUrl
  } : copies;
  const revenue = {
    label: "Estimated sales", value: formatCompactCurrency(row.estimatedRevenueUsdM), note: "Lifetime model", url: "#provenance-layer"
  };
  const historical = official?.metricName.startsWith("Historical");
  return [
    headline,
    ...(first ? [{ label: territory + metricLabels[first.metric], value: launchValue(first), note: first.windowLabel, url: first.sourceUrl }] : []),
    ...(historical ? [copies] : []),
    revenue,
    ...(!historical || !first ? [platforms] : [])
  ];
}
