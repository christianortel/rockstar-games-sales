"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Pin, RotateCcw, X } from "lucide-react";
import { rockstarWatch, viSalesEstimates } from "@/data/normalized/rockstar-watch";
import { formatLongDate } from "@/lib/formatters";

const categories = ["All updates", "GTA Online", "GTA+", "GTA VI", "Rockstar", "Take-Two"] as const;
const latest = viSalesEstimates.at(-1)!;
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

export function OnlineFeed() {
  const [filter, setFilter] = useState<string>("All updates");
  const [type, setType] = useState("");
  const [expanded, setExpanded] = useState(false);
  const previewCount = 6;
  useEffect(() => {
    function revealArticle() {
      const id = window.location.hash.slice(1);
      if (!rockstarWatch.some(item => item.id === id)) return;
      setFilter("All updates");
      setType("");
      setExpanded(true);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    }
    revealArticle();
    window.addEventListener("hashchange", revealArticle);
    return () => window.removeEventListener("hashchange", revealArticle);
  }, []);
  const rows = rockstarWatch.filter(item => (filter === "All updates" || filter === item.category) && (!type || item.status === type));
  return <section id="updates">
    <div className="rs-split">
      <h2 className="rs-title">Latest updates</h2>
      <select value={type} aria-label="Update type" onChange={e=>{setType(e.target.value);setExpanded(false);}}>
        <option value="">All types</option>
        {["Announced", "Reported", "Estimate", "Outlook"].map(label=><option key={label}>{label}</option>)}
      </select>
    </div>
    <div className="rs-filter" role="group" aria-label="Update category">
      {categories.map(label => <button key={label} aria-pressed={label === filter} onClick={()=>{setFilter(label);setExpanded(false);}}>{label}</button>)}
    </div>
    {rows.length > 0 && <p className="news-count" aria-live="polite">
      Showing {expanded ? rows.length : Math.min(rows.length,previewCount)} of {rows.length} {rows.length === 1 ? "update" : "updates"}
      {(filter !== "All updates" || type) && <button onClick={() => {setFilter("All updates");setType("");setExpanded(false);}}>Clear filters</button>}
    </p>}
    <div className="news-list">
      {!rows.length && <div className="py-8"><p role="status">No updates match these filters.</p>
        <button className="rs-btn secondary mt-4" onClick={() => { setFilter("All updates"); setType(""); }}>Clear filters</button></div>}
      {rows.slice(0,expanded ? rows.length : previewCount).map(item => <article key={item.id} id={item.id} data-type={item.status}>
        <div className="news-number"><strong>{item.value}</strong><span>{item.label}</span></div>
        <div>
          <div className="news-byline"><b>{item.status}</b><span>{item.category}</span><time dateTime={item.date}>{formatLongDate(item.date)}</time></div>
          <h3>{item.title}</h3>
          <p>{item.detail}</p>
        </div>
        <a className="rs-link" href={item.url} target="_blank" rel="noreferrer">{item.source}<ArrowUpRight size={16}/></a>
      </article>)}
      {rows.length > previewCount && <button className="rs-btn secondary" aria-expanded={expanded}
        onClick={() => {
          if (expanded) document.getElementById("updates")?.scrollIntoView();
          setExpanded(!expanded);
        }}>{expanded ? "Show fewer updates" : "Show all " + rows.length + " updates"}</button>}
    </div>
  </section>;
}

export function Scenario() {
  const [active, setActive] = useState(25);
  const [buyers, setBuyers] = useState(10);
  const [spend, setSpend] = useState(15);
  const [reference, setReference] = useState<{ active: number; buyers: number; spend: number; gross: number } | null>(null);
  const users = latest.copies * active / 100;
  const paying = users * buyers / 100;
  const gross = paying * spend;
  const delta = gross - (reference?.gross ?? gross);
  const inputs = [
    {name:"Share playing online in a month", value: active, max:100, change:setActive},
    {name:"Share of players who spend", value:buyers, max:100, change:setBuyers},
    {name:"Spend per paying player", value:spend, max:100, change:setSpend}
  ];
  return <section className="scenario rs-panel" id="scenario">
    <div>
      <span className="rs-label">Hypothetical scenario</span>
      <h2 className="rs-title">What if GTA VI went online?</h2>
      <p>Use <a href={latest.url} target="_blank" rel="noreferrer">Alinea’s estimate of {compact.format(latest.copies)} copies</a> as a starting point. Assume one potential player per copy and choose what share plays and spends in a month.</p>
      <div className="scenario-totals" aria-live="polite">
        <span><strong>{compact.format(users)}</strong>Active players</span>
        <span><strong>{compact.format(paying)}</strong>Paying players</span>
        <span><strong>${compact.format(gross)}</strong>Monthly spend</span>
      </div>
      {reference && <div className="scenario-baseline">
        <span>Pinned monthly spend · ${compact.format(reference.gross)}</span>
        <div>{reference.active}% active · {reference.buyers}% paying · ${reference.spend} per payer</div>
        <b aria-live="polite">{delta === 0 ? "Adjust a slider to compare" : "$" + compact.format(Math.abs(delta)) + (delta > 0 ? " more" : " less") + " per month"}</b>
      </div>}
      <p>Actual players can own multiple copies or share a copy. Spending is gross, before taxes and platform fees.</p>
    </div>
    <div>
      {inputs.map((item,i) => <label key={item.name}><span>{item.name}<b>{i === 2 ? "$" + item.value : item.value + "%"}</b></span>
        <input type="range" min="0" max={item.max} value={item.value} aria-label={item.name}
          aria-valuetext={i === 2 ? "$" + item.value + " per month" : item.value + "%"}
          onChange={e=>item.change(Number(e.target.value))}/>
      </label>)}
      <div className="scenario-actions">
        <button type="button" aria-pressed={!!reference} onClick={() => setReference(reference ? null : {active,buyers,spend,gross})}>
          {reference ? <><X size={15}/> Clear comparison</> : <><Pin size={15}/> Pin to compare</>}
        </button>
        <button type="button" onClick={()=>{setActive(25);setBuyers(10);setSpend(15);setReference(null);}}><RotateCcw size={15}/> Reset assumptions</button>
      </div>
    </div>
  </section>;
}
