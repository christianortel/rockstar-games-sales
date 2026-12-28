"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

import { viSalesEstimates } from "@/data/normalized/rockstar-watch";
import { getGamePoster } from "@/lib/themes/asset-utils";
import type { MetricMode } from "@/types/domain";
import { dateLabel, displayValue, formatSales, type Selection } from "./sales";
import styles from "./dashboard.module.css";

interface ChartProps {
  sales: Selection;
  metric: MetricMode;
}

export function Leaders({ sales, metric, onAll }: ChartProps & { onAll: () => void }) {
  const top = sales.rows.slice(0, 6);
  return (
    <section className={styles.panel}>
      <div className={styles.row}>
        <h2>Top sellers</h2>
        <button className={styles.link} onClick={onAll}>All titles <ArrowRight size={15} /></button>
      </div>
      <ol className={styles.leaders}>
        {top.map((row) => {
          const cover = getGamePoster(row.game.id, row.game.parentGameId);
          return (
            <li key={row.game.id}>
              <Link className={styles.leader} href={"/game/" + row.game.slug}>
                <span className={styles.rank}>{String(row.rank).padStart(2, "0")}</span>
                <span className={styles.cover}>
                  {cover ? <img src={cover} alt="" width={44} height={54} /> : row.game.releaseYear}
                </span>
                <span className={styles.title}>
                  <strong>{row.game.title}</strong>
                  <span className={styles.track} aria-hidden>
                    <span style={{ width: row.value / top[0].value * 100 + "%" }} />
                  </span>
                </span>
                <span className={styles.figure}>
                  {displayValue(row, metric)}
                  <small>{row.basis}</small>
                </span>
                <ChevronRight size={16} className={styles.right} />
              </Link>
            </li>
          );
        })}
      </ol>
      {top.length > 1 && (
        <Link className={styles.link} href={"/compare?games=" + top[0].game.id + "," + top[1].game.id + "&focus=" + (metric === "units" ? "units" : "gross")}>
          Compare the top two <ArrowRight size={15} />
        </Link>
      )}
    </section>
  );
}

export function Split({ title, data, metric, onSelect, total = data.reduce((sum, item) => sum + item.value, 0) }: {
  title: string;
  data: Selection["devices"];
  metric: MetricMode;
  onSelect?: (name: string) => void;
  total?: number;
}) {
  return (
    <section className={styles.panel}>
      <h2>{title}</h2>
      <ol className={styles.breakdown}>
        {data.map(({ name, value }) => {
          const share = value / total * 100;
          return (
            <li key={name}>
              <div className={styles.row}>
                {onSelect ? <button onClick={() => onSelect(name)}>{name} <ChevronRight size={14} /></button> : <span>{name}</span>}
                <strong>{formatSales(value, metric)} <small>{share < 0.1 ? "<0.1" : Number(share.toFixed(1))}%</small></strong>
              </div>
              <span className={styles.track} aria-hidden><span style={{ width: share + "%" }} /></span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function YearChart({ sales, metric, hardware = false }: ChartProps & { hardware?: boolean }) {
  const { timeline } = sales;
  const [cumulative, setCumulative] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number>();
  const series = cumulative && !hardware ? "cumulative" : "value";
  const current = timeline.findIndex(({year}) => year === selectedYear);
  const position = current < 0 ? timeline.length - 1 : current;
  const point = timeline[position];
  const max = Math.max(...timeline.map((year) => year[series]));

  if (!hardware && !sales.split && sales.rows.length === 1 && sales.rows[0].game.id === "gta_vi") {
    return (
      <section className={styles.panel}>
        <h2>GTA VI launch month</h2>
        <p className={styles.note}>Alinea’s cumulative {metric === "units" ? "copy" : "gross sales"} estimates. Each update includes earlier sales.</p>
        {viSalesEstimates.map((report) => (
          <a key={report.id} href={report.url} target="_blank" rel="noopener noreferrer" className={styles.report}>
            <div><strong>{report.period}</strong><small>{dateLabel(report.date)} ↗</small></div>
            <span>{formatSales((metric === "units" ? report.copies : report.grossUsd) / 1_000_000, metric)}
              {metric === "revenue" && report.aboveGross ? "+" : ""}</span>
          </a>
        ))}
      </section>
    );
  }

  return (
    <>
      <section className={styles.panel}>
        <div className={styles.row}>
          <h2>{hardware ? "Hardware by year" : "Sales by year"}</h2>
          {!hardware && timeline.length > 1 && (
            <div className={styles.switch}>
              <button aria-pressed={!cumulative} onClick={() => setCumulative(false)}>Annual</button>
              <button aria-pressed={cumulative} onClick={() => setCumulative(true)}>Cumulative</button>
            </div>
          )}
        </div>
        <p className={styles.note}>
          {hardware ? "Select a year to see its modeled platform mix. " : ""}
          {sales.rows.some((row) => row.confirmedUnitsM != null)
            ? "GTA V and RDR2 use changes between each year’s last reported milestones. Cutoff dates vary. Other games use estimates."
            : "Annual estimates use release dates and sales patterns assumed for each game."}
        </p>
        <div className={styles.yearReadout}>
          <div aria-live="polite" aria-atomic="true">
            <strong>{formatSales(point[series], metric)}</strong>
            <span>Modeled {metric === "units" ? "units" : "gross"} {series === "value" ? "in" : "through"} {point.year}</span>
          </div>
          {timeline.length > 1 && (
            <div role="group" aria-label="Browse years" className={styles.yearControls}>
              <button className={styles.subtle} aria-label="Previous available year" disabled={position === 0}
                onClick={() => setSelectedYear(timeline[position - 1].year)}><ChevronLeft size={18}/></button>
              <button className={styles.subtle} aria-label="Next available year" disabled={position === timeline.length - 1}
                onClick={() => setSelectedYear(timeline[position + 1].year)}><ChevronRight size={18}/></button>
            </div>
          )}
        </div>
        <div className={styles.graph}>
          <div className={styles.scale} aria-hidden>
            <span>{formatSales(max, metric)}</span>
            <span>{formatSales(max / 2, metric)}</span>
            <span>0</span>
          </div>
          <div className={styles.bars} role="group" aria-label="Modeled sales by year">
            {timeline.map((item, index) => (
              <button key={item.year} type="button"
                aria-label={item.year + ", " + formatSales(item[series], metric)}
                aria-pressed={point.year === item.year}
                tabIndex={point.year === item.year ? 0 : -1}
                onKeyDown={(event) => {
                  const target = event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 :
                    event.key === "Home" ? 0 : event.key === "End" ? timeline.length - 1 : undefined;
                  if (target == null) return;
                  event.preventDefault();
                  event.currentTarget.parentElement?.querySelectorAll("button")[target]?.focus();
                }}
                onFocus={() => setSelectedYear(item.year)}
                onPointerEnter={(event) => { if (event.pointerType === "mouse") setSelectedYear(item.year); }}
                onClick={() => setSelectedYear(item.year)}>
                <span style={{ height: item[series] / max * 100 + "%" }} />
              </button>
            ))}
          </div>
          <div className={styles.years} aria-hidden>
            <span>{timeline[0].year}</span>
            {timeline.length > 4 && <span>{timeline[Math.floor(timeline.length / 2)].year}</span>}
            {timeline.length > 1 && <span>{timeline[timeline.length - 1].year}</span>}
          </div>
        </div>
        {!hardware && (
          <Link className={styles.link} href="/records">See reported milestones <ArrowRight size={15} /></Link>
        )}
      </section>
      {hardware && <Split title={point.year + " platform mix"} data={point.devices} metric={metric} />}
    </>
  );
}

export function SalesContext({ sales, metric }: ChartProps) {
  const isModel = sales.split || metric === "revenue";
  const sourced = sales.rows.filter((row) => row.url);
  return (
    <section className={styles.panel}>
      <h2>Behind the numbers</h2>
      <p className={styles.note}>
        {sales.split ? (metric === "revenue" ? "The model applies one average price across each game’s platforms and regions. Actual spending can differ by market." :
          "Hardware and regional shares are modeled for each title, including games with reported sales.") :
          isModel ? "Estimated gross uses average prices per game. For GTA VI, the dashboard uses Alinea’s gross sales estimate." :
          "Publisher shipments and estimated purchases measure different stages of a sale. Each game appears once, using its latest figure."}
      </p>
      {sourced.map((row) => (
        <a className={styles.citation} key={row.game.id} href={row.url} target="_blank" rel="noopener noreferrer">
          {row.game.title} <span>{row.asOf && dateLabel(row.asOf)} ↗</span>
        </a>
      ))}
      <Link className={styles.link} href="/methodology">How estimates work <ArrowRight size={15} /></Link>
    </section>
  );
}
