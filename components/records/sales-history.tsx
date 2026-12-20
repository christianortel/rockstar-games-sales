import { officialSalesEvents } from "@/data/normalized/seed";
import { viSalesEstimates } from "@/data/normalized/rockstar-watch";
import { HistoryChart } from "./history-chart";

const series = {
  gta_vi: "GTA VI",
  gta_v: "GTA V",
  red_dead_redemption_2: "Red Dead Redemption 2",
  gta: "Grand Theft Auto",
  rdr: "Red Dead Redemption"
};

export function SalesHistory({ gameId }: { gameId: string }) {
  if (!(gameId in series)) return null;
  const name = series[gameId as keyof typeof series];
  const franchise = gameId === "gta" || gameId === "rdr";
  const estimated = gameId === "gta_vi";
  const points = estimated
    ? viSalesEstimates.map(row => ({
        date: row.date, value: row.copies / 1e6, label: row.copies / 1e6 + "M", url: row.url,
        note: row.period + " · $" + row.grossUsd / 1e9 + "B" + (row.aboveGross ? "+" : "") + " estimated gross"
      }))
    : officialSalesEvents
        .filter(e => e.metricUnit === "million_units" && (franchise ? !e.gameId && e.franchise === name : e.gameId === gameId))
        .sort((a,b) => a.asOfDate.localeCompare(b.asOfDate))
        .map(e => ({
          date: e.asOfDate, value: e.metricValueM, url: e.sourceUrl,
          label: (e.qualifier === "nearly" ? "Nearly " : e.qualifier === "approximately" ? "About " : "") + e.metricValueM + "M" + (e.qualifier === "over" ? "+" : ""),
          note: e.notes || e.metricName + " · " + e.sourceName
        }));
  if (!points.length) return null;
  return <HistoryChart key={gameId} name={name} points={points} estimated={estimated} accent={estimated ? "#ff91bf" : gameId.startsWith("r") ? "#ff7668" : "#ffbd29"} />;
}
