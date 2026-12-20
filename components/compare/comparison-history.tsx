import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { buildGameTrend } from "@/lib/metrics/presenters";
import type { DashboardGameRow } from "@/types/domain";
import { viSalesEstimates } from "@/data/normalized/rockstar-watch";
import { colors, formatValue, milestones, qualified } from "./compare-data";
import styles from "./compare.module.css";

type Point = { value: number; label: string; source?: string };

function yearSeries(row: DashboardGameRow) {
  const points = new Map<number, Point>();
  const events = milestones(row);
  // Disclosures are oldest first. A later update in the same year replaces an earlier one.
  for (const record of events) {
    points.set(Number(record.asOfDate.slice(0, 4)), {
      value: record.metricValueM,
      label: qualified(record.qualifier, formatValue(record.metricValueM)),
      source: record.sourceUrl
    });
  }
  if (row.game.id === "gta_vi") {
    for (const report of viSalesEstimates) {
      const value = report.copies / 1_000_000;
      points.set(Number(report.date.slice(0, 4)), { value, label: formatValue(value), source: report.url });
    }
  } else if (!events.length) {
    for (const record of buildGameTrend(row.game.id)) {
      points.set(record.year, {
        value: record.cumulativeUnitsM,
        label: formatValue(record.cumulativeUnitsM)
      });
    }
  }
  const basis = events.length ? "Take-Two" : row.game.id === "gta_vi" ? "Alinea estimate" : "Model";
  return { game: row.game, points, basis };
}

export default function ComparisonHistory({ games }: { games: DashboardGameRow[] }) {
  const series = games.map(yearSeries);
  const years = Array.from(new Set(series.flatMap(item => Array.from(item.points.keys())))).sort((a, b) => a - b);
  if (!years.length) return <p>No annual data is available for this selection.</p>;
  const data = years.map(year => ({
    year,
    ...Object.fromEntries(series.map(item => [item.game.id, item.points.get(year)?.value]))
  }));
  const hasReported = series.some(item => item.basis === "Take-Two");
  const hasModel = series.some(item => item.basis === "Model");

  return (
    <>
      <p>
        Cumulative units by calendar year.
        {hasReported && " Solid lines join the last published milestone in each available year."}
        {hasModel && " Dashed lines show how the model spreads estimated units across years."}
        {series.some(item => item.points.size === 1) && " A single point means only one year of data."}
      </p>
      <div className={styles.legend}>
        {series.map(({ game, basis }, index) => (
          <span key={game.id}><i style={{ background: colors[index] }} />{game.title} · {basis}</span>
        ))}
      </div>
      <div className={styles.chart}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart data={data} margin={{ left: 0, top: 12, bottom: 0, right: 16 }}>
            <CartesianGrid vertical={false} stroke="#ffffff18" />
            <XAxis dataKey="year" type="number" domain={["dataMin", "dataMax"]} ticks={years}
              axisLine={false} tickLine={false} minTickGap={18} tick={{ fill: "#bdbdc6", fontSize: 12 }} />
            <YAxis tickFormatter={value => formatValue(value)} width={55}
              axisLine={false} tickLine={false} tick={{ fill: "#bdbdc6", fontSize: 12 }} />
            <Tooltip
              content={({ active, label }) => active && (
                <div className={styles.tooltip}>
                  <strong>{label}</strong>
                  {series.map(({ game, points }, index) => {
                    const point = points.get(Number(label));
                    return point && <div key={game.id} style={{ color: colors[index] }}>{game.title} · {point.label}</div>;
                  })}
                </div>
              )}
            />
            {series.map(({ game, basis, points }, index) => (
              <Line key={game.id} dataKey={game.id} name={game.title} type="linear"
                stroke={colors[index]} strokeWidth={2.5} strokeDasharray={basis === "Model" ? "6 5" : undefined}
                connectNulls isAnimationActive={false} dot={{ r: points.size === 1 ? 5 : 2, fill: colors[index] }} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className={styles.table}>
        <summary>View annual figures and sources</summary>
        <div>
          <table>
            <thead><tr><th scope="col">Year</th>{series.map(({ game }) => <th scope="col" key={game.id}>{game.title}</th>)}</tr></thead>
            <tbody>
              {years.map(year => (
                <tr key={year}>
                  <th scope="row">{year}</th>
                  {series.map(({ game, points, basis }) => {
                    const point = points.get(year);
                    return (
                      <td key={game.id}>
                        {point ? <a href={point.source ?? "/methodology"} target="_blank"
                          rel="noreferrer" aria-label={`${point.label}, ${basis}`}>{point.label}</a> : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
