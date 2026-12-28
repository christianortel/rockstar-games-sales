"use client";

import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useState, type CSSProperties } from "react";
import { formatLongDate } from "@/lib/formatters";
import "./history.css";

type Point = { date: string; value: number; label: string; url: string; note: string };

export function HistoryChart({ name, estimated, points, accent }: {
  name: string; estimated: boolean; points: Point[]; accent: string;
}) {
  const [active, setActive] = useState(points.length - 1);
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const point = points[active];
  const min = Date.parse(points[0].date);
  const span = Math.max(1, Date.parse(points[points.length - 1].date) - min);
  const peak = Math.max(...points.map(p => p.value));
  const ceiling = Math.ceil(peak / 20) * 20;
  const dots = points.map(p => ({ ...p, x: (Date.parse(p.date) - min) * 100 / span, y: 100 - p.value * 100 / ceiling }));
  const line = dots.map(p => p.x + "," + p.y).join(" ");
  const selected = dots[active];

  return (
    <section className="rs-panel history-block" style={{ "--plot": accent } as CSSProperties}>
      <div className="rs-split">
        <h3>{name} {estimated ? "sales estimates" : "milestones"}</h3>
        <div className="history-arrows">
          <span>{active + 1} / {dots.length}</span>
          <button aria-label="Earlier report" disabled={!active} onClick={() => setActive(active - 1)}><ChevronLeft size={18}/></button>
          <button aria-label="Later report" disabled={active === dots.length - 1} onClick={() => setActive(active + 1)}><ChevronRight size={18}/></button>
        </div>
      </div>
      <div className="history-reading" aria-live="polite">
        <strong>{point.label}</strong><span>{estimated ? "est. copies sold" : "reported units"}<br/>{formatLongDate(point.date)}</span>
      </div>
      <div className="history-plot" role="slider" tabIndex={0} aria-label={name + " sales by report date"} aria-valuemin={1} aria-valuemax={dots.length}
        aria-describedby={id + "-guide"}
        aria-valuenow={active + 1} aria-valuetext={formatLongDate(point.date) + " " + point.label}
        onKeyDown={e => {
          const next = { ArrowLeft: active - 1, ArrowDown: active - 1, ArrowRight: active + 1, ArrowUp: active + 1, Home: 0, End: dots.length - 1 }[e.key];
          if (next === undefined) return;
          e.preventDefault();
          setActive(Math.max(0, Math.min(dots.length - 1, next)));
        }}
        onPointerMove={scrub} onPointerDown={scrub}>
        {[0, 25, 50, 75, 100].map(y => <div key={y} style={{top: y + "%"}} className="history-grid"><span>{ceiling * (100-y)/100}M</span></div>)}
        <svg preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
          <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.26"/><stop offset="100%" stopColor={accent} stopOpacity=".01"/>
          </linearGradient></defs>
          <polygon points={"0,100 " + line + " 100,100"} fill={`url(#${id})`}/>
          <polyline points={line} fill="none" stroke={accent} strokeWidth="2.7" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
        </svg>
        <i style={{left: selected.x + "%", top: selected.y + "%"}}/>
        {dots.map((dot,i) => <b key={dot.date} data-on={i === active} style={{left: dot.x + "%", top: dot.y + "%"}}/>)}
      </div>
      <div className="history-axis"><span>{formatLongDate(points[0].date)}</span><span>{formatLongDate(points[points.length - 1].date)}</span></div>
      <div className="history-tools">
        <span id={id + "-guide"}>Drag or use arrows to explore</span>
        <button type="button" disabled={active === dots.length - 1} onClick={() => setActive(dots.length - 1)}>Latest report</button>
      </div>
      <p>{point.note}</p>
      <a className="rs-link" target="_blank" rel="noreferrer" href={point.url}>{estimated ? "Alinea Analytics" : "Take-Two"} · {formatLongDate(point.date)} <ArrowUpRight size={15}/></a>
    </section>
  );

  function scrub(e: React.PointerEvent<HTMLDivElement>) {
    if (e.type === "pointermove" && e.buttons !== 1) return;
    if (e.type === "pointerdown" && e.button !== 0) return;
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) * 100 / rect.width;
    setActive(dots.reduce((idx, d, i) => Math.abs(d.x - x) < Math.abs(dots[idx].x - x) ? i : idx, 0));
  }
}
