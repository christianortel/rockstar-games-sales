"use client";

import { ArrowRightLeft, ArrowUpRight, Check, Copy, Gamepad2, Plus, Search, X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { getDashboardRows } from "@/lib/data/repository";
import { matchesGame } from "@/lib/game-search";
import { getGamePoster } from "@/lib/themes/asset-utils";
import {
  defaultCompareIds, parseCompareFilters, parseCompareGameIds, updateCompareSearchParams,
  type CompareFilterState
} from "@/lib/url-state";
import type { DashboardGameRow } from "@/types/domain";
import { breakdown, colors, descriptions, measure, metricOptions } from "./compare-data";
import styles from "./compare.module.css";

const ComparisonHistory = dynamic(() => import("./comparison-history"), {
  loading: () => <p role="status">Loading sales history…</p>,
  ssr: false
});

const rows = getDashboardRows().slice().sort((a, b) => b.blendedUnitsM - a.blendedUnitsM);
const byId = new Map(rows.map(row => [row.game.id, row]));
const ids = Array.from(byId.keys());
const franchises = Array.from(new Set(rows.map(row => row.game.franchise))).sort();
const kinds = Array.from(new Set(rows.map(row => row.game.kind))).sort();
const presets = [
  { label: "GTA VI vs V", games: defaultCompareIds },
  { label: "GTA V vs RDR2", games: ["gta_v", "red_dead_redemption_2"] },
  { label: "Red Dead", games: ["red_dead_redemption", "red_dead_redemption_2"] },
  { label: "GTA through the years", games: ["san_andreas", "gta_iv", "gta_v", "gta_vi"] }
];

function update(patch: Partial<CompareFilterState> & { games?: string[]; focus?: string }) {
  const next = updateCompareSearchParams(new URLSearchParams(location.search), patch);
  if (patch.focus) next.set("focus", patch.focus);
  else if (patch.games) next.delete("focus");
  // Keep typing and filtering local to the client. Next syncs useSearchParams with replaceState.
  window.history.replaceState(null, "", location.pathname + (next.size ? "?" + next : ""));
}

function changeRoster(games: string[]) {
  const focus = new URLSearchParams(location.search).get("focus");
  const options = metricOptions(games.map(id => byId.get(id)!));
  update({ games, search: "", focus: options.find(option => option.key === focus)?.key });
}

function Poster({ game }: { game: DashboardGameRow["game"] }) {
  const [failed, setFailed] = useState(false);
  const src = getGamePoster(game.id, game.parentGameId);
  return (
    <span className={styles.poster} aria-hidden="true">
      {failed || src.endsWith("no-image.svg") ? <b>{game.releaseYear}</b>
        : <img alt="" loading="lazy" src={src} onError={() => setFailed(true)} />}
    </span>
  );
}

function PlatformOverlap({ games }: { games: DashboardGameRow[] }) {
  const common = games[0].platforms.filter(platform =>
    games.every(game => game.platforms.some(item => item.id === platform.id))
  );
  return (
    <section className={styles.overlap} aria-label="Shared platforms">
      <h3><Gamepad2 size={19} /> {common.length ? "Platforms shared by all games" : "No platform in common"}</h3>
      {common.length > 0 && <ul>{common.map(p => <li key={p.id}>{p.name}</li>)}</ul>}
      <details>
        <summary>See each game’s platforms</summary>
        {games.map(({game, platforms}, index) => (
          <div key={game.id}>
            <strong style={{color:colors[index]}}>{game.title}</strong>
            <p>{platforms.map(p => p.name).join(" · ") || "No platforms recorded"}</p>
          </div>
        ))}
      </details>
    </section>
  );
}

function Picker({ slot, selected, close }: { slot: number; selected: string[]; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const filters = parseCompareFilters(useSearchParams());
  const [query, setQuery] = useState(filters.search);
  const matches = rows.filter(({ game }) =>
    matchesGame(game, query) &&
    (filters.franchise === "all" || game.franchise === filters.franchise) &&
    (filters.kind === "all" || game.kind === filters.kind) &&
    (filters.coverage === "all" || game.analyticsCoverage === filters.coverage)
  );
  const available = matches.filter(({ game }) => !selected.includes(game.id));

  useEffect(() => {
    dialog.current?.showModal();
    search.current?.focus();
  }, []);

  function pick(id: string) {
    const games = [...selected];
    games[slot] = id;
    changeRoster(games);
    dialog.current?.close();
  }

  return (
    <dialog className={styles.picker} ref={dialog} aria-labelledby="picker-heading" onClose={close}
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div className={styles.pickerBody}>
        <div className={styles.line}>
          <h2 id="picker-heading">{slot === selected.length ? "Add a game" : "Swap game"}</h2>
          <button aria-label="Close game picker" onClick={() => dialog.current?.close()}><X size={19} /></button>
        </div>
        <div className={styles.search}>
          <Search size={19} />
          <input ref={search} type="search" aria-label="Search games" placeholder="Search games, e.g. RDR2"
            onKeyDown={event => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing && available.length === 1) {
                event.preventDefault();
                pick(available[0].game.id);
              }
            }}
            value={query} onChange={event => { setQuery(event.target.value); update({ search: event.target.value }); }} />
        </div>
        <div className={styles.filters}>
          <select aria-label="Franchise" value={filters.franchise} onChange={event => update({ franchise: event.target.value })}>
            <option value="all">All franchises</option>
            {franchises.map(name => <option key={name}>{name}</option>)}
          </select>
          <select aria-label="Release type" value={filters.kind} onChange={event => update({ kind: event.target.value })}>
            <option value="all">All release types</option>
            {kinds.map(kind => <option value={kind} key={kind}>{kind.replaceAll("_", " ")}</option>)}
          </select>
          <select aria-label="Coverage" value={filters.coverage}
            onChange={event => update({ coverage: event.target.value as CompareFilterState["coverage"] })}>
            <option value="all">All coverage</option>
            <option value="featured">Featured</option>
            <option value="supported">Supported</option>
          </select>
        </div>
        <div className={styles.line}>
          <small role="status">{available.length} available {matches.length > available.length && "· " + (matches.length - available.length) + " selected"}</small>
          <button className={styles.reset} onClick={() => {
            setQuery("");
            update({ kind: "all", search: "", franchise: "all", coverage: "all" });
          }}>Reset filters</button>
        </div>
        <div className={styles.results} key={JSON.stringify(filters)}>
          {!matches.length && <p>No games match. Try a shorter name or clear a filter.</p>}
          {matches.length > 0 && !available.length && <p>Already in this comparison. Try another title or reset the filters.</p>}
          {matches.map(({ game }) => {
            const active = selected.includes(game.id);
            return (
              <button key={game.id} disabled={active} onClick={() => pick(game.id)}>
                <Poster game={game} />
                <span>{game.title}<small>{game.releaseYear} · {game.kind.replaceAll("_", " ")}</small></span>
                {active ? <Check size={18} aria-label="Already selected" /> : <Plus size={18} />}
              </button>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}

function Share({ selected, metric }: { selected: string[]; metric: string }) {
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState("");
  const key = selected.join(",") + metric;
  useEffect(() => {
    setCopied(false);
    setFallback("");
  }, [key]);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  async function share() {
    const url = new URL(location.href);
    for (const key of ["search","kind","coverage","franchise"]) url.searchParams.delete(key);
    url.searchParams.set("games", selected.join(","));
    url.searchParams.set("focus", metric);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(true);
      setFallback("");
    } catch {
      setFallback(url.href);
    }
  }

  return (
    <>
      <button className={styles.action} onClick={share} aria-live="polite">
        {copied ? <Check size={17} /> : <Copy size={16} />} {copied ? "Link copied" : "Copy link"}
      </button>
      {fallback && <input className={styles.fallback} aria-label="Copy this matchup URL" value={fallback} readOnly
        autoFocus onFocus={event => event.target.select()} />}
    </>
  );
}

export function CompareClient() {
  const params = useSearchParams();
  const [slot, setSlot] = useState<number | null>(null);
  const selected = parseCompareGameIds(params, ids);
  const games = selected.map(id => byId.get(id)!);
  const options = metricOptions(games);
  const metric = (options.find(option => option.key === params.get("focus")) ?? options[0]).key;
  const results = games.map(row => measure(row, metric));
  const max = Math.max(...results.map(result => result?.value ?? 0));
  const services = games.some(({ game }) => game.kind === "online_service");
  const reported = results.filter(Boolean).length;

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <h1>Compare games</h1>
        <div className={styles.actions}>
          <Share selected={selected} metric={metric} />
          {selected.length < 4 &&
            <button className={styles.add} onClick={() => setSlot(selected.length)}><Plus size={19} /> Add game</button>}
        </div>
      </div>
      <div className={styles.presets} role="group" aria-label="Quick matchups">
        {presets.map(preset => (
          <button key={preset.label} aria-pressed={selected.join() === preset.games.join()} onClick={() => update({ games: preset.games })}>
            {preset.label}
          </button>
        ))}
      </div>
      <section aria-label="Selected games" className={styles.roster} data-count={games.length}>
        {games.map(({ game, platforms }, index) => (
          <article key={game.id} className={styles.card} style={{ background: `linear-gradient(110deg, ${colors[index]}20, #171719 79%)` }}>
            <Poster game={game} />
            <div className={styles.cardContent}>
              <span className={styles.meta} style={{ color: colors[index] }}>{game.releaseYear} · {platforms.length} {platforms.length === 1 ? "platform" : "platforms"}</span>
              <h2><Link href={`/game/${game.slug}`}>{game.title} <ArrowUpRight size={18} /></Link></h2>
              <div className={styles.cardControls}>
                <button aria-label={`Swap ${game.title}`} onClick={() => setSlot(index)}><ArrowRightLeft size={15} /> Swap</button>
                {games.length > 2 && <button aria-label={`Remove ${game.title}`} onClick={() => changeRoster(selected.filter(id => id !== game.id))}><X size={17} /></button>}
              </div>
            </div>
          </article>
        ))}
        {games.length === 2 && <span className={styles.versus} aria-hidden="true">VS</span>}
      </section>

      <section className={styles.panel} aria-label="Sales comparison">
        <div className={styles.line}>
          <h2>{metric === "platforms" ? "Platform count" : metric === "gross" ? "Estimated gross" :
            metric === "units" ? "Units to date" : metric === "uk" ? "UK launch copies" : "Opening sales"}</h2>
          <div className={styles.metrics} role="group" aria-label="Comparison metric">
            {options.map(option => (
              <button key={option.key} onClick={() => update({ focus: option.key })} aria-pressed={metric === option.key}>{option.label}</button>
            ))}
          </div>
        </div>
        <div className={styles.scores} aria-live="polite">
          {games.map(({ game }, index) => {
            const result = results[index];
            return (
              <div className={styles.score} key={game.id}>
                <span className={styles.scoreName}>{game.title}</span>
                <div className={styles.track} aria-hidden="true">
                  {result && <div style={{ width: `${max ? result.value / max * 100 : 0}%`, background: colors[index] }} />}
                </div>
                {result ? <>
                  <strong>{result.formatted}</strong>
                  <a href={result.url} className={styles.source} target={result.url.startsWith("https:") ? "_blank" : undefined} rel="noreferrer">
                    {result.source} <ArrowUpRight size={13} />
                  </a>
                </> : <span className={styles.missing}>No matching report</span>}
              </div>
            );
          })}
        </div>
        {metric === "platforms" && <PlatformOverlap games={games}/>}
        {reported < games.length && <p className={styles.coverage} role="status">
          {reported} of {games.length} games have a report for this window. Missing figures are unknown.
        </p>}
        <p>{descriptions[metric]} {services && (metric === "units" || metric === "gross") && "Online services use modeled equivalents and overlap their parent games."}</p>
      </section>

      <section className={styles.panel}>
        <h2>Sales over time</h2>
        <ComparisonHistory games={games} />
      </section>

      <section className={styles.panel}>
        <h2>Inside the estimates</h2>
        <p>Platform and regional shares come from the catalog model. The confidence score reflects the quality of its inputs.</p>
        <div className={styles.splits}>
          {games.map((row, index) => {
            const mix = breakdown(row);
            return (
              <div key={row.game.id} className={styles.split}>
                <Link href={`/game/${row.game.slug}`} style={{ color: colors[index] }}>{row.game.title} <ArrowUpRight size={15} /></Link>
                <div><small>Top platform</small>{mix.platform}</div>
                <div><small>Top region</small>{mix.region}</div>
                <div><small>Model confidence</small>{Math.round(row.confidence * 100)}%</div>
              </div>
            );
          })}
        </div>
        <Link className={styles.method} href="/methodology">How estimates work <ArrowUpRight size={15} /></Link>
      </section>
      {slot !== null && <Picker slot={slot} selected={selected} close={() => setSlot(null)} />}
    </div>
  );
}
