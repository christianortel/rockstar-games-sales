"use client";

import Link from "next/link";
import { ArrowDown, ArrowUpRight, ArrowRight, MousePointer2 } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { launchRecords } from "@/data/normalized/launch-records";
import { recordValue } from "@/components/records/launch-board";
import { Spotlight } from "./spotlight";
import type { CatalogGame } from "@/lib/data/catalog-view";
import "./premiere.css";

const launches = launchRecords.filter(r => r.window === "day_one" && r.territory === "Worldwide" && r.metric === "retail_usd")
  .sort((a,b) => a.year - b.year);
const billions = Math.ceil(Math.max(...launches.map(r => r.valueM)) / 1000);
const tones: Record<string,string> = {gta_iv:"#60e3f3",gta_v:"#ffbc36",gta_vi:"#ff78aa"};
const short = (name: string) => name.replace("Grand Theft Auto", "GTA");

// Distant buildings move with the viewpoint, independently of the data layer.
function Horizon() {
  return <svg className="horizon" viewBox="0 0 900 150" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <pattern id="dusk-windows" width="19" height="14" patternUnits="userSpaceOnUse">
        <rect width="3" height="2" fill="#ffc58b" opacity=".44"/>
        <rect x="7" y="6" width="5" height="2" fill="#e997e0" opacity=".27"/>
      </pattern>
    </defs>
    {[0,1].map(layer => <g key={layer} opacity={layer ? .88 : .42}>
      {Array.from({length:36},(_,i) => {
        const height = 12 + (i * 37 + layer * 23) % 43 + (i % 7 === 0 ? 43 : 0) + (i === 23 ? 70 : 0);
        const width = 16 + (i * 11) % 17;
        return <g key={i} transform={`translate(${25*i + layer*13} ${150 - height * (layer ? .75 : 1)})`}>
          <rect width={width} height={height} fill={layer ? "#170f26" : "#432042"}/>
          {i%3 === 0 && <rect x={4} y={-5} width={width-8} height={5} fill="#281633"/>}
          {height>74 && <><path d="M9 0v-13" stroke="#281633"/><circle cx="9" cy="-13" r="1.4" fill="#ff7373"/></>}
          <rect x={3} y={4} width={width-6} height={height} fill="url(#dusk-windows)"/>
        </g>;
      })}
    </g>)}
  </svg>;
}

export function Premiere({games}: {games: CatalogGame[]}) {
  const root = useRef<HTMLDivElement>(null);
  const [selected, select] = useState(launches.length - 1);
  const row = launches[selected];
  const matchup = [row.gameId, ...launches.filter(r => r !== row).reverse().map(r => r.gameId)];

  useEffect(() => {
    const el = root.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function draw() {
      frame = 0;
      const pin = el.firstElementChild as HTMLElement;
      const range = el.offsetHeight - pin.offsetHeight;
      const t = range > 0 && !motion.matches
        ? Math.min(1, Math.max(0, (pin.getBoundingClientRect().top - el.getBoundingClientRect().top) / range)) : 0;
      el.style.setProperty("--orbit", (t * 54 - 32) + "deg");
      el.style.setProperty("--pitch", (-14 + t * 8) + "deg");
      el.style.setProperty("--sun", (t * -20) + "%");
      el.style.setProperty("--drift", (t * -6) + "%");
    }
    const update = () => { if (!frame) frame = requestAnimationFrame(draw); };
    draw();
    window.addEventListener("scroll", update, {passive:true});
    window.addEventListener("resize", update);
    motion.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      motion.removeEventListener("change", update);
    };
  }, []);

  return <>
  <div className="premiere" ref={root}>
    <div className="premiere-pin">
      <div className="premiere-copy">
        <div className="premiere-tag">Grand Theft Auto / Opening day</div>
        <div aria-live="polite">
          <h2 key={row.gameId} style={{"--tone":tones[row.gameId]} as CSSProperties}>{short(row.title)} <br/><em>{recordValue(row)}</em></h2>
          <p>{row.gameId === "gta_vi" ? "Rockstar’s estimate of worldwide retail sales on November 19, 2026, the day GTA VI launched." : row.note}</p>
          <a href={row.sourceUrl} target="_blank" rel="noreferrer">View launch report · {row.year} <ArrowUpRight size={15}/></a>
        </div>
        <div className="premiere-actions">
          <button type="button" onClick={() => {
            const target = document.getElementById("explore")!;
            target.focus({preventScroll:true});
            target.scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
          }}>Explore the games <ArrowDown size={17}/></button>
          <Link href={"/compare?games=" + matchup.join(",")} aria-label="Compare launches">Compare<span> launches</span> <ArrowRight size={16}/></Link>
        </div>
      </div>
      <div className="skyline" role="group" aria-label="Day one worldwide retail sales in launch-year dollars">
        <div className="sun-disc"/>
        <Horizon />
        <div className="launch-scale" aria-hidden="true">
          {Array.from({length:billions},(_,i) => <span key={i}>${billions-i}B</span>)}
        </div>
        {launches.map((r,i) => <button key={r.gameId} type="button" aria-pressed={selected === i} onClick={() => select(i)}
          style={{"--height": 100 * r.valueM / (billions * 1000) + "%", "--tone":tones[r.gameId]} as CSSProperties}>
          <span className="tower" aria-hidden="true"><i/><i/><i/><i/></span>
          <span className="tower-caption">{short(r.title)} · {r.year}<strong>{recordValue(r)}</strong></span>
        </button>)}
        <small><MousePointer2 size={13}/> Select a launch <span/> Retail sales in launch-year USD</small>
      </div>
    </div>
  </div>
  <div id="explore" tabIndex={-1}><Spotlight key={row.gameId} initialGame={row.gameId} games={games} /></div>
  </>;
}
