"use client";

import Link from "next/link";
import { ArrowDown, ArrowDownUp, ArrowUp, Download, Swords } from "lucide-react";

import type { FilterState } from "@/types/domain";
import type { RankingSortKey, SortDirection } from "@/lib/url-state";
import { dateLabel, displayValue, type SalesRow } from "./sales";
import styles from "./dashboard.module.css";

const columns: { label: string; key: RankingSortKey }[] = [
  { label: "Rank", key: "rank" },
  { label: "Title", key: "title" },
  { label: "Franchise", key: "franchise" },
  { label: "Year", key: "year" },
  { label: "Value", key: "metric" },
  { label: "Source", key: "provenance" },
  { label: "Confidence", key: "confidence" },
];

function exportRows(rows: SalesRow[], filters: FilterState) {
  const header = [
    "Sales rank", "Title", "Franchise", "Release year", "Release type",
    filters.metricMode === "revenue" ? "Estimated gross USD (millions)" : "Copies (millions)",
    "Qualifier", "Source type", "Source URL", "Source date", "Data mode", "Model confidence",
    "Release platforms", "Platform filter", "Family filter", "Generation filter", "Region filter",
  ];
  const body = rows.map((row) => [
    row.rank, row.game.title, row.game.franchise, row.game.releaseYear, row.game.kind,
    Number(row.value.toFixed(4)), row.qualifier, row.basis, row.url ?? "", row.asOf ?? "",
    filters.dataMode, Math.round(row.confidence * 100) + "%", row.platforms.map((platform) => platform.name).join(" | "),
    filters.platform, filters.family, filters.generation, filters.region
  ]);
  const csv = [header, ...body].map((line) => line.map((cell) => '"' + String(cell).replaceAll('"', '""') + '"').join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "rockstar-" + filters.metricMode + ".csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function RankingTable({ rows, filters, sort, direction, onSort }: {
  rows: SalesRow[];
  filters: FilterState;
  sort: RankingSortKey;
  direction: SortDirection;
  onSort: (sort: RankingSortKey, direction: SortDirection) => void;
}) {
  const sorted = rows.slice().sort((a, b) => {
    const diff =
      sort === "title" ? a.game.title.localeCompare(b.game.title) :
      sort === "franchise" ? a.game.franchise.localeCompare(b.game.franchise) :
      sort === "year" ? a.game.releaseYear - b.game.releaseYear :
      sort === "confidence" ? a.confidence - b.confidence :
      sort === "provenance" ? a.basis.localeCompare(b.basis) :
      a.value - b.value;
    return direction === "asc" ? diff : -diff;
  });
  const toggle = (key: RankingSortKey) => {
    const first = key === "title" || key === "franchise" || key === "provenance" ? "asc" : "desc";
    onSort(key, key === sort ? (direction === "desc" ? "asc" : "desc") : first);
  };
  const ascending = (direction === "asc") !== (sort === "rank");
  const SortIcon = ascending ? ArrowUp : ArrowDown;

  return (
    <section className={styles.panel}>
      <div className={styles.row}>
        <h2>Title rankings</h2>
        <button className={styles.button} onClick={() => exportRows(sorted, filters)}><Download size={16} /> Export CSV</button>
      </div>
      <p className={styles.note}>Ranks follow the selected sales metric. Confidence is an internal score for the model.</p>
      <div className={styles.mobileSort}>
        <select aria-label="Sort by" value={sort} onChange={(event) => toggle(event.target.value as RankingSortKey)}>
          {columns.map(({ key, label }) => <option key={key} value={key}>Sort by {label.toLowerCase()}</option>)}
        </select>
        <button className={styles.button} onClick={() => toggle(sort)}><SortIcon size={16} />{ascending ? "Ascending" : "Descending"}</button>
      </div>
      <table className={styles.table} aria-label="Sales rankings">
        <thead>
          <tr>
            {columns.map(({ key, label }) => {
              const active = key === sort;
              return (
                <th key={key} scope="col" aria-sort={active ? ascending ? "ascending" : "descending" : undefined}>
                  <button onClick={() => toggle(key)}>
                    {key === "metric" ? filters.metricMode === "revenue" ? "Est. gross" : "Units" : label}
                    {active ? <SortIcon size={13} /> : <ArrowDownUp size={13} />}
                  </button>
                </th>
              );
            })}
            <th scope="col">Compare</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.game.id}>
              <td>#{row.rank}</td>
              <th scope="row">
                <Link href={"/game/" + row.game.slug}><span className={styles.inlineRank}>#{row.rank} </span>{row.game.title}</Link>
                <small>{row.game.kind.replaceAll("_", " ")} · {row.platforms.length} {row.platforms.length === 1 ? "platform" : "platforms"}</small>
              </th>
              <td>{row.game.franchise}</td>
              <td>{row.game.releaseYear}</td>
              <td>{displayValue(row, filters.metricMode)}</td>
              <td>
                {row.url ? <a href={row.url} target="_blank" rel="noopener noreferrer">{row.basis} ↗</a> : row.basis}
                {row.asOf && <small>{dateLabel(row.asOf)}</small>}
              </td>
              <td><span className={styles.mobileOnly}>Confidence </span>{Math.round(row.confidence * 100)}%</td>
              <td>
                <Link className={styles.subtle} aria-label={"Compare " + row.game.title}
                  href={"/compare?games=" + row.game.id + "," + (row.game.id === "gta_v" ? "red_dead_redemption_2" : "gta_v") + "&focus=" + (filters.metricMode === "units" ? "units" : "gross")}>
                  <Swords size={17} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
