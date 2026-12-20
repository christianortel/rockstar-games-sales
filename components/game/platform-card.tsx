"use client";

import Image from "next/image";
import { useState } from "react";

import { platformAssets } from "@/config/platformAssets";
import { formatPercent } from "@/lib/formatters";
import styles from "./game.module.css";

type Year = { year: number; annual: number; cumulative: number };
export type Split = {
  name: string;
  total: number;
  years: Year[];
  regions: { name: string; units: number }[];
};

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const units = (millions: number) => compact.format(Math.round(millions * 1_000_000));

function PlatformCard({ id, split, share, selected, onToggle }: {
  id: string;
  split: Split;
  share: number;
  selected: boolean;
  onToggle: () => void;
}) {
  const brand = platformAssets[id];
  return (
    <button
      aria-pressed={selected}
      className={styles.platform}
      onClick={onToggle}
      type="button"
    >
      {brand && <Image alt="" unoptimized src={brand.image} width={23} height={23} />}
      <span>
        <span className={styles.row}>
          <strong>{split.name}</strong>
          <span>{units(split.total)}</span>
        </span>
        <span className={styles.track}><span style={{ width: formatPercent(share, 2) }} /></span>
      </span>
      <span className={styles.percent}>{formatPercent(share, 1)}</span>
    </button>
  );
}

function RegionChart({ split }: { split: Split }) {
  return (
    <div className={styles.regions}>
      {split.regions.map(({ name, units: value }) => {
        const share = split.total ? value / split.total : 0;
        return (
          <div key={name}>
            <div className={styles.row}>
              <span>{name}</span>
              <span>{units(value)} <strong>{formatPercent(share, 1)}</strong></span>
            </div>
            <div className={styles.track}><div style={{ width: formatPercent(share, 2) }} /></div>
          </div>
        );
      })}
    </div>
  );
}

function YearChart({ years, field }: { years: Year[]; field: "annual" | "cumulative" }) {
  const [active, setActive] = useState(years.length - 1);
  const max = Math.max(...years.map((entry) => entry[field]), 0.001);
  const chosen = years[active];

  return (
    <div className={styles.yearChart}>
      <div className={styles.row} aria-live="polite">
        <span>{field === "annual" ? "In" : "Through"} {chosen.year}</span>
        <strong>{units(chosen[field])}</strong>
      </div>
      <div className={styles.plot} role="group" aria-label="Modeled units by year">
        {years.map((entry, index) => (
          <button
            type="button"
            aria-label={`${entry.year}, ${units(entry[field])} ${field} units`}
            aria-pressed={active === index}
            key={entry.year}
            onMouseEnter={() => setActive(index)}
            onClick={() => setActive(index)}
            onFocus={() => setActive(index)}
          >
            <span style={{ height: formatPercent(entry[field] / max, 2) }} />
          </button>
        ))}
      </div>
      <div className={styles.row}>
        <span>{years[0].year}</span>
        <span>{years[years.length - 1].year}</span>
      </div>
      <input
        aria-label="Inspect modeled year"
        type="range" min={0} max={years.length - 1} value={active}
        aria-valuetext={String(chosen.year)}
        onChange={(e) => setActive(Number(e.target.value))}
      />
    </div>
  );
}

const views = { regions: "Regions", annual: "Annual", cumulative: "Cumulative" };

export function PlatformExplorer({ platforms, all }: {
  platforms: { id: string; split: Split }[];
  all: Split;
}) {
  const [selection, setSelection] = useState("");
  const [view, setView] = useState<keyof typeof views>("regions");
  const split = platforms.find(({ id }) => id === selection)?.split ?? all;
  const activeView = split.years.length > 1 ? view : "regions";

  return (
    <div className={styles.columnGrid}>
      <div className={styles.panel}>
        <div className={styles.row}>
          <h3>Platform share</h3>
          {selection && <button type="button" className={styles.clear} onClick={() => setSelection("")}>Show all</button>}
        </div>
        <p>Pick a platform to explore its estimated breakdown.</p>
        <div className={styles.platforms}>
          {platforms.map(({ id, split }) => (
            <PlatformCard
              key={id}
              id={id}
              split={split}
              selected={selection === id}
              onToggle={() => setSelection(selection === id ? "" : id)}
              share={all.total ? split.total / all.total : 0}
            />
          ))}
        </div>
      </div>
      <div className={styles.panel} id="analytics-world">
        <div className={styles.row}>
          <h3 aria-live="polite">{split.name}</h3>
          <span>{units(split.total)} est.</span>
        </div>
        {split.years.length > 1 ? (
          <div className={styles.switcher} role="group" aria-label="Breakdown">
            {(Object.keys(views) as (keyof typeof views)[]).map((key) => (
              <button type="button" aria-pressed={key === view} key={key} onClick={() => setView(key)}>
                {views[key]}
              </button>
            ))}
          </div>
        ) : <p>Estimated units by region</p>}
        {activeView === "regions" ? (
          <RegionChart split={split} />
        ) : (
          <YearChart key={selection} field={activeView} years={split.years} />
        )}
      </div>
    </div>
  );
}
