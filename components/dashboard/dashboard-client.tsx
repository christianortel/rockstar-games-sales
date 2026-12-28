"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, Check, Copy } from "lucide-react";

import { getOfficialEventsForFranchise, getPlatformOptions, getYearBounds } from "@/lib/data/repository";
import {
  parseDashboardFilters, parseDashboardViewState, updateDashboardSearchParams, updateDashboardViewSearchParams,
  type DashboardViewState
} from "@/lib/url-state";
import type { FilterState } from "@/types/domain";
import { Leaders, SalesContext, Split, YearChart } from "./charts";
import { DashboardFilterBar } from "./filter-bar";
import { RankingTable } from "./ranking-table";
import { ModelAudit, Sources } from "./references";
import { dateLabel, formatSales, selectSales, type Selection } from "./sales";
import styles from "./dashboard.module.css";

const bounds = getYearBounds();
const platforms = getPlatformOptions();
const tabs = [
  ["overview", "Overview"], ["titles", "Titles"], ["franchises", "Franchises"],
  ["platforms", "Platforms"], ["sources", "Sources"], ["model-audit", "Model audit"]
] as const;

function updateLocation(params: URLSearchParams, push = false) {
  const url = window.location.pathname + (params.size ? "?" + params : "");
  if (push) {
    window.history.pushState(null, "", url);
    if (window.scrollY > 100) window.scrollTo({ top: 0, behavior: "instant" });
  } else window.history.replaceState(null, "", url);
}

function ShareButton() {
  const [status, setStatus] = useState("Copy link");
  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus("Link copied");
    } catch {
      setStatus("Copy the address bar link");
    }
    window.setTimeout(() => setStatus("Copy link"), 2200);
  }
  return (
    <button className={styles.button} onClick={share} aria-live="polite">
      {status === "Link copied" ? <Check size={16} /> : <Copy size={16} />}{status}
    </button>
  );
}

function FranchiseReports({ sales }: { sales: Selection }) {
  const latest = sales.franchises.flatMap(({ name }) => getOfficialEventsForFranchise(name)
    .filter((event) => !event.gameId && event.metricUnit === "million_units")
    .sort((a, b) => b.asOfDate.localeCompare(a.asOfDate))
    .slice(0, 1));
  return (
    <section className={styles.panel}>
      <h2>Official series totals</h2>
      <p className={styles.note}>
        {latest.length ? "Take-Two reports worldwide franchise totals independently of the filters. Its November update predates GTA VI." :
          "No published series totals are available here for the selected franchises."}
      </p>
      {latest.map((event) => (
        <a key={event.id} className={styles.report} href={event.sourceUrl} target="_blank" rel="noopener noreferrer">
          <div>
            <strong>{event.franchise}</strong>
            <small>{dateLabel(event.asOfDate)} · Take-Two ↗</small>
          </div>
          <span>{event.qualifier === "reported" ? "" : event.qualifier + " "}{formatSales(event.metricValueM, "units")}</span>
        </a>
      ))}
      <Link className={styles.link} href="/records">See sales milestones <ArrowRight size={15} /></Link>
    </section>
  );
}

function Scope({ sales, filters }: { sales: Selection; filters: FilterState }) {
  const { rows, total, franchises, split } = sales;
  const confirmed = rows.filter((row) => row.confirmedUnitsM != null).length;
  const { dataMode, metricMode } = filters;
  const estimated = split || metricMode === "revenue" || dataMode === "estimated";
  return (
    <>
      <dl className={styles.stats} aria-live="polite">
        <div>
          <dt>{estimated ? "Est." : confirmed === rows.length ? "Approx." : "Blended"} {metricMode === "units" ? "units" : "gross sales"}</dt>
          <dd>≈{formatSales(total, metricMode)}</dd>
        </div>
        <div><dt>Titles</dt><dd>{rows.length}</dd></div>
        <div><dt>Franchises</dt><dd>{franchises.length}</dd></div>
        <div><dt>With official unit totals</dt><dd>{confirmed} <small>of {rows.length}</small></dd></div>
      </dl>
      <p className={styles.context}>
        {dataMode === "confirmed" && estimated ? "Only titles with publisher unit totals. " : ""}
        {estimated ? (split ? "All regional and hardware splits are modeled." :
          metricMode === "revenue" ? "Gross sales are estimates in US dollars." : "Estimates use reported totals as inputs where available.") :
          dataMode === "confirmed" ? "This sum uses rounded figures from the publisher." :
          "Figures use reported unit totals where available and estimates elsewhere."}
        {rows.some(({game}) => game.parentGameId) && " Add-ons and editions can overlap with base games."}
        {" "}<Link href="/online">Online services are tracked separately.</Link>
      </p>
    </>
  );
}

export function DashboardClient() {
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseDashboardFilters(searchParams, bounds), [searchParams]);
  const { tab, sort, direction } = parseDashboardViewState(searchParams);
  const { metricMode: metric } = filters;
  const sales = useMemo(() => selectSales(filters), [filters]);
  const { rows, services } = sales;
  const references = tab === "model-audit" || tab === "sources";
  const params = () => new URLSearchParams(window.location.search);
  const patch = (change: Partial<FilterState>) => updateLocation(updateDashboardSearchParams(params(), change, bounds));
  const view = (change: Partial<DashboardViewState>) => updateLocation(updateDashboardViewSearchParams(params(), change), !!change.tab);
  const reset = () => updateLocation(updateDashboardViewSearchParams(
    updateDashboardSearchParams(new URLSearchParams(), { metricMode: metric }, bounds), { tab, sort, direction }
  ));
  const drillIn = (change: Partial<FilterState>) => updateLocation(
    updateDashboardViewSearchParams(updateDashboardSearchParams(params(), change, bounds), { tab: "titles", sort: "rank", direction: "desc" }), true
  );

  return (
    <div className={styles.dashboard}>
      <div className={styles.heading}>
        <h1>Sales dashboard</h1>
        <div className={styles.actions}>
          {!references && (
            <div className={styles.switch} role="group" aria-label="Sales metric">
              <button aria-pressed={metric === "units"} onClick={() => patch({ metricMode: "units" })}>Units</button>
              <button aria-pressed={metric === "revenue"} onClick={() => patch({ metricMode: "revenue" })}>Est. revenue</button>
            </div>
          )}
          <ShareButton />
        </div>
      </div>
      <div className={styles.tabs} role="group" aria-label="Dashboard views">
        {tabs.map(([key, label]) => (
          <button key={key} aria-pressed={key === tab} onClick={() => view({ tab: key })}>{label}</button>
        ))}
      </div>

      {tab === "sources" && <Sources />}
      {tab === "model-audit" && <ModelAudit />}
      {!references && (
        <>
          <DashboardFilterBar filters={filters} onChange={patch} onReset={reset} />
          {!rows.length ? (
            <section className={styles.panel} role="status">
              <h2>{services.length && filters.dataMode !== "confirmed" ? "Online services" : "No matching sales"}</h2>
              <p className={styles.note}>
                {services.length && filters.dataMode !== "confirmed" ? "We track online engagement separately from purchases of the base game." :
                  filters.dataMode === "confirmed" ? "No titles in this selection have a publisher unit total. Include estimates to broaden the search." :
                  filters.search ? "Try a shorter game name or remove a filter to see more results." :
                  "Try another platform or a wider release period."}
              </p>
              <div className={styles.actions}>
                {filters.dataMode === "confirmed" && <button className={styles.button} onClick={() => patch({ dataMode: "blended" })}>Include estimates</button>}
                <button className={styles.button} onClick={reset}>Clear filters</button>
                {services.length > 0 && <Link className={styles.link} href="/online">Explore online updates <ArrowRight size={15} /></Link>}
              </div>
            </section>
          ) : (
            <>
              <Scope filters={filters} sales={sales} />
              {tab === "overview" && (
                <div className={styles.overview}>
                  <Leaders sales={sales} metric={metric} onAll={() => view({ tab: "titles" })} />
                  <YearChart sales={sales} metric={metric} />
                  {sales.franchises.length > 1
                    ? <Split title="Top franchises" data={sales.franchises.slice(0, 5)} metric={metric}
                        total={sales.total} onSelect={(franchise) => drillIn({ franchise })} />
                    : <Split title={sales.devices.length > 1 ? "Modeled by platform" : "Modeled by region"}
                        data={sales.devices.length > 1 ? sales.devices : sales.markets} metric={metric} />}
                  <SalesContext sales={sales} metric={metric} />
                </div>
              )}
              {tab === "titles" && (
                <RankingTable filters={filters} rows={rows} sort={sort} direction={direction}
                  onSort={(sort, direction) => view({ sort, direction })} />
              )}
              {tab === "franchises" && (
                <div className={styles.two}>
                  <Split title="By franchise" data={sales.franchises} metric={metric} onSelect={(franchise) => drillIn({ franchise })} />
                  <div className={styles.stack}>
                    <FranchiseReports sales={sales} />
                    <Split title="Modeled by generation" data={sales.generations} metric={metric} />
                  </div>
                </div>
              )}
              {tab === "platforms" && (
                <div className={styles.two}>
                  <Split title="Modeled by platform" data={sales.devices} metric={metric}
                    onSelect={(name) => drillIn({ platform: platforms.find((p) => p.name === name)?.id })} />
                  <div className={styles.stack}>
                    <Split title="Modeled by region" data={sales.markets} metric={metric} />
                    <YearChart sales={sales} metric={metric} hardware />
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
