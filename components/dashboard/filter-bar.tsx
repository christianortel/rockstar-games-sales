"use client";

import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import {
  getDashboardRows, getFranchiseNames, getGameKindOptions, getGenerationOptions,
  getPlatformFamilyOptions, getPlatformOptions, getRegionOptions,
  getRockstarRoleOptions, getStatusOptions, getYearBounds
} from "@/lib/data/repository";
import type { FilterState } from "@/types/domain";
import { parseDashboardFilters } from "@/lib/url-state";
import styles from "./dashboard.module.css";

const bounds = getYearBounds();
const defaults = parseDashboardFilters(new URLSearchParams(), bounds);
const presets: { label: string; filters: Partial<FilterState> }[] = [
  { label: "Official unit totals", filters: { dataMode: "confirmed" } },
  { label: "PS2 games", filters: { platform: "ps2", kind: "game" } },
  { label: "Before 2002", filters: { yearEnd: 2001 } },
  { label: "GTA on PC", filters: { franchise: "Grand Theft Auto", platform: "pc" } }
];
const years = Array.from({ length: bounds.max - bounds.min + 1 }, (_, index) => bounds.min + index);
const labels = (values: string[]) => values.map((id) => ({
  id, name: id.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase())
}));
const franchises = labels(getFranchiseNames());
const platforms = getPlatformOptions();
const kinds = labels(getGameKindOptions());
const families = labels(getPlatformFamilyOptions());
const regions = getRegionOptions();
const generations = getGenerationOptions().map((id) => ({ id, name: id.toUpperCase().replace(/^GEN/, "Gen ") }));
const roles = labels(getRockstarRoleOptions());
const statuses = labels(getStatusOptions());
const hasCatalogOnly = getDashboardRows().some((row) => row.game.analyticsCoverage === "catalog_only");

const moreFields = [
  { key: "family", label: "Platform family", all: "All families", items: families },
  { key: "generation", label: "Hardware generation", all: "All generations", items: generations },
  { key: "region", label: "Region", all: "All regions", items: regions },
  { key: "kind", label: "Release type", all: "Games & add-ons", items: kinds },
  { key: "role", label: "Rockstar’s role", all: "All roles", items: roles },
  { key: "status", label: "Release status", all: "All statuses", items: statuses },
] as const;

type Field = {
  key: keyof Pick<FilterState, "franchise" | "platform" | "family" | "generation" | "kind" | "role" | "region" | "status" | "coverage">;
  label: string;
  all: string;
  items: { id: string; name: string }[];
};

export function DashboardFilterBar({ filters, onChange, onReset }: {
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(filters.search);
  useEffect(() => { setQuery(filters.search); }, [filters.search]);
  const extra: Field[] = [...moreFields];
  if (hasCatalogOnly || filters.coverage !== "all") {
    extra.push({
      key: "coverage", label: "Coverage", all: "Entire catalog",
      items: [{ id: "analytics", name: "Sales data" }, { id: "catalog_only", name: "Catalog only" }]
    });
  }
  const applied = extra.filter(({ key }) => filters[key] !== "all");
  const yearRange = filters.yearStart !== bounds.min || filters.yearEnd !== bounds.max;
  const count = applied.length + Number(yearRange);

  function dropdown({ key, label, all, items }: Field) {
    return (
      <label key={key}>
        <span>{label}</span>
        <select aria-label={label} value={filters[key]} onChange={(event) => onChange({ [key]: event.target.value })}>
          <option value="all">{all}</option>
          {items.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
    );
  }

  return (
    <section aria-label="Sales filters" className={styles.filters}>
      <div className={styles.primaryFilters}>
        <label className={styles.search}>
          <span>Search</span>
          <Search size={17} aria-hidden />
          <input type="search" placeholder="Find a game or series" value={query} onChange={(event) => {
            setQuery(event.target.value);
            onChange({ search: event.target.value });
          }} />
        </label>
        {dropdown({ key: "franchise", label: "Franchise", all: "All franchises", items: franchises })}
        {dropdown({ key: "platform", label: "Platform", all: "All platforms", items: platforms })}
        <label>
          <span>Data mode</span>
          <select aria-label="Data mode" value={filters.dataMode} onChange={(event) => onChange({ dataMode: event.target.value as FilterState["dataMode"] })}>
            <option value="blended">Blended</option>
            <option value="confirmed">Confirmed titles</option>
            <option value="estimated">Estimated</option>
          </select>
        </label>
        <div className={styles.filterActions}>
          <button className={styles.button} aria-controls="advanced-filters" aria-expanded={open} onClick={() => setOpen(!open)}>
            <SlidersHorizontal size={16} /> Filters{count > 0 ? " (" + count + ")" : ""}
          </button>
          <button className={styles.subtle} aria-label="Reset filters" title="Reset filters" onClick={onReset}>
            <RotateCcw size={17} />
          </button>
        </div>
      </div>
      <div className={styles.extra} id="advanced-filters" hidden={!open}>
        <div className={styles.applied}>
          {presets.map(({ label, filters: patch }) => (
            <button key={label} onClick={() => { onChange({ ...defaults, metricMode: filters.metricMode, ...patch }); setOpen(false); }}>{label}</button>
          ))}
          <Link className={styles.link} href="/compare?games=gta_vi,gta_v,red_dead_redemption_2">GTA vs. Red Dead ↗</Link>
        </div>
        {extra.map(dropdown)}
        <label>
          <span>Released from</span>
          <select value={filters.yearStart} onChange={(event) => onChange({ yearStart: +event.target.value })}>
            {years.map((year) => <option key={year} value={year} disabled={year > filters.yearEnd}>{year}</option>)}
          </select>
        </label>
        <label>
          <span>Released through</span>
          <select value={filters.yearEnd} onChange={(event) => onChange({ yearEnd: +event.target.value })}>
            {years.slice().reverse().map((year) => <option key={year} value={year} disabled={year < filters.yearStart}>{year}</option>)}
          </select>
        </label>
      </div>
      {count > 0 && !open && (
        <div className={styles.applied}>
          {applied.map(({ key, items, label }) => (
            <button key={key} aria-label={"Clear " + label} onClick={() => onChange({ [key]: "all" })}>
              {items.find((item) => item.id === filters[key])?.name ?? filters[key]} ×
            </button>
          ))}
          {yearRange && <button onClick={() => onChange({ yearStart: bounds.min, yearEnd: bounds.max })}>{filters.yearStart}–{filters.yearEnd} ×</button>}
        </div>
      )}
    </section>
  );
}
