"use client";

import { Bookmark, CalendarDays, LayoutGrid, Search, Shuffle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BoxArt, GamePoster } from "@/components/cards/game-poster";
import { SaveGame, useSavedGames } from "@/components/ui/save-game";
import type { CatalogGame } from "@/lib/data/catalog-view";
import { formatCompactCurrency, formatLongDate } from "@/lib/formatters";
import { compactUnits } from "@/lib/formatters/catalog";
import { matchesGame } from "@/lib/game-search";
import "./catalog.css";

const kindLabels = { game: "Games", mission_pack: "Mission packs", expansion: "Expansions", variant: "Editions", online_service: "Online services" };
const distinct = (labels: string[]) => Array.from(new Set(labels)).sort();

export function Catalog({ games }: { games: CatalogGame[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const saved = useSavedGames();
  const onlySaved = params.get("saved") === "1";
  const timeline = params.get("view") === "timeline";
  const query = params.get("q") ?? "";
  const series = params.get("series") ?? "";
  const kind = params.get("kind") ?? "";
  const platform = params.get("platform") ?? "";
  const sort = params.get("sort") ?? "units";
  const cleared = new URLSearchParams(params.toString());
  for (const key of ["q", "kind", "platform", "series"]) cleared.delete(key);
  const clearHref = "/games" + (cleared.size ? "?" + cleared : "");
  const rows = games.filter(g => (!onlySaved || saved.includes(g.id)) && matchesGame(g,query)
    && (!series || series === g.franchise) && (!kind || kind === g.kind) && (!platform || g.platforms.includes(platform)));
  rows.sort((a,b) => {
    if (!timeline && sort === "units") return (b.units ?? 0) - (a.units ?? 0);
    if (!timeline && sort === "name") return a.title.localeCompare(b.title);
    const chrono = a.releaseYear - b.releaseYear || a.originalReleaseDate.localeCompare(b.originalReleaseDate);
    return sort === "oldest" || timeline ? chrono : -chrono;
  });
  const eras = timeline ? rows.filter((game, i) => !i ||
    Math.floor(game.releaseYear / 10) !== Math.floor(rows[i - 1].releaseYear / 10)) : [];
  function set(field: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(field,value); else next.delete(field);
    window.history.replaceState(null, "", "/games" + (next.size ? "?" + next : ""));
  }
  return (
    <section className="catalog">
      <div className="rs-head rs-split">
        <h1>{onlySaved ? "Saved games" : "Game catalog"}</h1>
        <button className="rs-btn secondary" disabled={!rows.length} onClick={() => router.push("/game/" + rows[Math.floor(Math.random()*rows.length)].slug)}>
          <Shuffle size={17}/> Surprise me
        </button>
      </div>
      <div className="catalog-filters">
        <label><Search size={18}/><input value={query} type="search" aria-label="Filter games" placeholder="Search games or characters" onChange={e=>set("q",e.target.value)}/></label>
        <select value={series} aria-label="Series" onChange={e => set("series",e.target.value)}>
          <option value="">All series</option>{distinct(games.map(g=>g.franchise)).map(s => <option key={s}>{s}</option>)}
        </select>
        <select value={platform} aria-label="Platform" onChange={e => set("platform",e.target.value)}>
          <option value="">All platforms</option>{distinct(games.flatMap(g=>g.platforms)).map(s => <option key={s}>{s}</option>)}
        </select>
        <select value={kind} aria-label="Type" onChange={e=>set("kind",e.target.value)}>
          <option value="">All types</option>{Object.entries(kindLabels).map(([id,label]) => <option value={id} key={id}>{label}</option>)}
        </select>
        <button className="rs-link" aria-pressed={onlySaved} onClick={()=>set("saved",onlySaved ? "" : "1")}><Bookmark fill={onlySaved ? "currentColor" : "none"} size={17}/>Saved ({saved.length})</button>
      </div>
      <div className="rs-split catalog-summary">
        <div className="rs-actions">
          <span aria-live="polite">{rows.length} {rows.length === 1 ? "release" : "releases"}</span>
          {(query || series || kind || platform) && <Link href={clearHref} scroll={false}>Clear filters</Link>}
        </div>
        <div className="rs-actions">
          {!timeline && <select aria-label="Sort games" value={sort} onChange={e=>set("sort",e.target.value)}>
            <option value="latest">Newest first</option><option value="oldest">Oldest first</option><option value="units">Top sellers</option><option value="name">A to Z</option>
          </select>}
          <div className="rs-filter">
            <button aria-label="Grid" title="Grid" aria-pressed={!timeline} onClick={()=>set("view","")}><LayoutGrid size={17}/><span>Grid</span></button>
            <button aria-label="Timeline" title="Timeline" aria-pressed={timeline} onClick={()=>set("view", "timeline")}><CalendarDays size={17}/>Timeline</button>
          </div>
        </div>
      </div>
      {!rows.length && <div className="rs-panel empty-catalog">
        <h2 className="rs-title">{onlySaved && !saved.length ? "Save your first game" : "No matches"}</h2>
        <p>{onlySaved && !saved.length ? "Choose the bookmark on a game to keep it on this device." : "Try another name or clear your filters."}</p>
        <Link className="rs-btn" href="/games">All games</Link>
      </div>}
      {timeline ? <div className="chronology">
        {eras.length > 1 && <nav className="chron-eras" aria-label="Jump to a decade">
          <span>Jump to</span>
          {eras.map(game => <button type="button" key={game.id} onClick={() => {
            const heading = document.getElementById("year-" + game.releaseYear);
            heading?.focus({preventScroll:true});
            heading?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
          }}>{Math.floor(game.releaseYear / 10) * 10}s</button>)}
        </nav>}
        {!!rows.length && <p>Original release dates and estimated gross sales. A year alone means the exact release day is unknown.</p>}
        {rows.map((game,i) => <div key={game.id} className="chron-row">
          {game.releaseYear !== rows[i-1]?.releaseYear && <h2 id={"year-" + game.releaseYear} tabIndex={-1}>{game.releaseYear}</h2>}
          <Link href={"/game/" + game.slug} prefetch={false}>
            <BoxArt game={game}/>
            <div><small>{formatLongDate(game.originalReleaseDate, game.releaseDatePrecision)}</small><h3>{game.title}</h3>
              <p>{game.platforms.join(" · ")}</p></div>
            <div>{game.gross !== null && <strong>{formatCompactCurrency(game.gross)}{game.id === "gta_vi" ? "+" : ""} est.</strong>}
              <p>{compactUnits(game)} {game.basis}</p></div>
          </Link>
          <SaveGame gameId={game.id}/>
        </div>)}
      </div> : <div className="poster-grid">
        {rows.map((game,i) => <GamePoster key={game.id} game={game} rank={sort === "units" && game.units !== null ? i+1 : undefined}/>)}
      </div>}
      {!!rows.length && <p className="rank-note">Copies include publisher reports and estimates. <Link href="/methodology">About these numbers</Link></p>}
    </section>
  );
}
