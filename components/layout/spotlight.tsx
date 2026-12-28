"use client";

import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Columns2, MapPin, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GamePoster } from "@/components/cards/game-poster";
import { launchRecords } from "@/data/normalized/launch-records";
import type { CatalogGame } from "@/lib/data/catalog-view";
import { compactUnits } from "@/lib/formatters/catalog";
import { formatLongDate } from "@/lib/formatters";
import { viSalesEstimates } from "@/data/normalized/rockstar-watch";
import "./spotlight.css";

const slides = [
  { id: "gta_vi", top: "Grand Theft", bottom: "Auto", suffix: "VI", place: "Vice City, Leonida", compare: "gta_v", platforms: "PS5  /  Xbox Series X|S" },
  { id: "red_dead_redemption_2", top: "Red Dead", bottom: "Redemption", suffix: "2", place: "Valentine, New Hanover", compare: "gta_v", platforms: "PlayStation  /  Xbox  /  PC" },
  { id: "gta_v", top: "Grand Theft", bottom: "Auto", suffix: "V", place: "Los Santos, San Andreas", compare: "gta_vi", platforms: "PlayStation  /  Xbox  /  PC" },
  { id: "gta_iv", top: "Grand Theft", bottom: "Auto", suffix: "IV", place: "Liberty City", compare: "gta_v", platforms: "PS3  /  Xbox 360  /  PC" }
];

function stats(game: CatalogGame) {
  const records = launchRecords.filter(r => r.gameId === game.id && r.territory === "Worldwide");
  const latest = viSalesEstimates.at(-1)!;
  const gross = records.find(r => r.metric === "retail_usd")!;
  const money = gross.valueM >= 1000 ? "$" + gross.valueM / 1000 + "B" : "$" + gross.valueM + "M";
  const opening = [money + (gross.qualifier === "over" ? "+" : ""), gross.window === "three_days" ? "First 3 days" : "Day-one retail", gross.sourceUrl];
  if (game.id === "gta_vi") {
    const pre = records.find(r => r.window === "pre_release")!;
    return [opening, [pre.valueM + "M", "Pre-release copies", pre.sourceUrl], [latest.copies / 1e6 + "M", "Est. copies sold", latest.url]];
  }
  if (game.id === "gta_iv") {
    const copies = records.filter(r => r.metric === "sold_through");
    return [["~" + money, "Day-one retail", gross.sourceUrl], ...["day_one", "first_week"].map(window => {
      const row = copies.find(r => r.window === window)!;
      return ["~" + row.valueM + "M", window === "day_one" ? "Day-one copies" : "Week-one copies", row.sourceUrl];
    })];
  }
  const units = records.find(r => r.metric === "shipped")!;
  return [opening, [(units.qualifier === "nearly" ? "Nearly " : "") + units.valueM + "M" + (units.qualifier === "over" ? "+" : ""), "Early shipments", units.sourceUrl],
    [compactUnits(game), "Reported units", "/records?series=" + game.id]];
}

export function Spotlight({ games, initialGame }: { games: CatalogGame[]; initialGame: string }) {
  const [index, setIndex] = useState(() => Math.max(0, slides.findIndex(s => s.id === initialGame)));
  const touch = useRef<{x:number; y:number} | null>(null);
  const slide = slides[index];
  const game = games.find(g => g.id === slide.id)!;
  const step = (offset: number) => setIndex(n => (n + slides.length + offset) % slides.length);

  return (
    <section className="spotlight" data-game={game.id} aria-label="Featured games" aria-roledescription="carousel"
      onKeyDown={e => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}
      onTouchStart={e => { touch.current = {x:e.touches[0].clientX,y:e.touches[0].clientY}; }}
      onTouchEnd={e => {
        if (!touch.current) return;
        const dx = e.changedTouches[0].clientX - touch.current.x;
        const dy = e.changedTouches[0].clientY - touch.current.y;
        if (Math.abs(dx) > Math.max(55, Math.abs(dy)*1.5)) step(dx > 0 ? -1 : 1);
        touch.current = null;
      }}>
      <div key={game.id} className="scene" aria-hidden>
        <Image src={game.id === "gta_vi" ? "/images/games/leonida.webp" : game.cover} priority unoptimized fill alt=""/>
      </div>
      <div className="scene-copy" aria-live="polite">
        <div className="spot-label rs-label">
          <span aria-hidden>{[1,2,3,4,5].map(n => <Star key={n} fill="currentColor" size={15} strokeWidth={1}/>)}</span> Game spotlight
        </div>
        <h1 key={game.id}>{slide.top} <br/>{slide.bottom} <em>{slide.suffix}</em></h1>
        <p className="spot-meta"><span>{formatLongDate(game.originalReleaseDate, game.releaseDatePrecision)}</span><i/>{slide.platforms}</p>
        <div className="spot-stats">
          {stats(game).map(([value, label, url]) => <a key={label} href={url} target={url.startsWith("http") ? "_blank" : undefined} rel="noreferrer" title={"View source for " + label}>
            <strong>{value}</strong><span>{label}</span>
          </a>)}
        </div>
        <div className="rs-actions">
          <Link href={"/game/" + game.slug} className="rs-btn">Explore game <ArrowUpRight size={19} strokeWidth={2.4}/></Link>
          <Link href={`/compare?games=${game.id},${slide.compare}`} className="rs-btn secondary"><Columns2 size={18}/> Compare</Link>
        </div>
      </div>
      <div className="scene-bottom">
        <div className="scene-place"><MapPin size={15}/>{slide.place}</div>
        <div className="scene-picker">
          <button type="button" onClick={() => step(-1)} className="circle-arrow" aria-label="Previous spotlight"><ChevronLeft size={20}/></button>
          <span className="scene-count">0{index+1}</span>
          <div className="scene-segments">
            {slides.map((s, n) => <button key={s.id} type="button" title={s.place} aria-label={"Feature " + games.find(g => g.id === s.id)?.title} aria-pressed={index === n} onClick={() => setIndex(n)} />)}
          </div>
          <span className="scene-count last">0{slides.length}</span>
          <button type="button" onClick={() => step(1)} className="circle-arrow" aria-label="Next spotlight"><ChevronRight size={20}/></button>
        </div>
      </div>
    </section>
  );
}

export function TopShelf({ games }: { games: CatalogGame[] }) {
  const reel = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState([true, false]);
  function measure() {
    const el = reel.current;
    if (el) setEdges([el.scrollLeft <= 1, el.scrollLeft + el.clientWidth >= el.scrollWidth - 2]);
  }
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    if (reel.current) observer.observe(reel.current);
    return () => observer.disconnect();
  }, []);
  function advance(direction: number) {
    const el = reel.current!;
    el.scrollBy({ left: direction * el.clientWidth * .9, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return (
    <section className="top-shelf" aria-label="Best-selling games">
      <div className="rs-split">
        <h2 className="rs-title">Top sellers</h2>
        <div className="rs-actions">
          <Link className="rs-link" href="/games?sort=units">View all games <ArrowRight size={17}/></Link>
          <button className="circle-arrow" type="button" aria-label="Previous games" disabled={edges[0]} onClick={() => advance(-1)}><ChevronLeft size={19}/></button>
          <button className="circle-arrow" type="button" aria-label="More games" disabled={edges[1]} onClick={() => advance(1)}><ChevronRight size={19}/></button>
        </div>
      </div>
      <div ref={reel} className="cover-reel" onScroll={measure}>
        {games.map((game, i) => <GamePoster game={game} key={game.id} rank={i+1}/>)}
      </div>
      <p className="rank-note">Ranked by copies across platforms. Includes publisher milestones and estimates. <Link href="/methodology">How we rank games</Link></p>
    </section>
  );
}
