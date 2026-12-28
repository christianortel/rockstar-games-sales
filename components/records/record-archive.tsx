"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { catalogSeeds } from "@/data/normalized/catalog";
import type { LaunchRecord } from "@/data/normalized/launch-records";
import type { OfficialSalesEvent } from "@/types/domain";
import { formatLongDate } from "@/lib/formatters";
import { recordValue } from "./launch-board";
import "./archive.css";

const gameNames = new Map(catalogSeeds.map(g => [g.id, g.title]));
const metrics = {sold_through: "Consumer copies", shipped:"Shipments", retail_usd: "Retail dollars"};
const distinct = (values:string[]) => [...new Set(values)].sort();

export function RecordArchive({ records, events }: { records: LaunchRecord[]; events: OfficialSalesEvent[] }) {
  const [section, setSection] = useState("Launch records");
  const [title, setTitle] = useState("");
  const [market, setMarket] = useState("");
  const [metric, setMetric] = useState("");
  const [limit, setLimit] = useState(10);
  const launch = section === "Launch records";
  const rows = (launch ? records.map(r => ({
    title: r.title, market: r.territory, metric: metrics[r.metric], date: r.reportedOn,
    label: r.windowLabel, value: recordValue(r), url: r.sourceUrl, source: r.sourceName, note: r.note
  })) : events.map(e => ({
    title: e.gameId ? gameNames.get(e.gameId)! : e.franchise + " series", market: "Worldwide", metric: e.metricName,
    date: e.asOfDate, label: "As of " + formatLongDate(e.asOfDate),
    value: (e.qualifier === "nearly" ? "Nearly " : e.qualifier === "approximately" ? "~" : "") +
      (e.metricUnit === "usd_millions" ? "$" + e.metricValueM / 1000 + "B" : e.metricValueM + "M") + (e.qualifier === "over" ? "+" : ""),
    url: e.sourceUrl, source: e.sourceName, note: e.notes
  }))).sort((a,b) => b.date.localeCompare(a.date));
  const results = rows.filter(row => (!title || row.title === title) && (!market || row.market === market) && (!metric || row.metric === metric));
  function reset() { setTitle(""); setMarket(""); setMetric(""); setLimit(10); }
  return <section className="archive" id="archive">
    <div className="rs-split"><h2 className="rs-title">Source archive</h2>
      <div className="rs-filter">{["Launch records","Publisher milestones"].map(s =>
        <button key={s} aria-pressed={s === section} onClick={() => {setSection(s);reset();}}>{s}</button>
      )}</div>
    </div>
    <div className="archive-filter">
      <select aria-label="Title" value={title} onChange={e => {setTitle(e.target.value);setLimit(10);}}>
        <option value="">All titles</option>{distinct(rows.map(r => r.title)).map(s => <option key={s}>{s}</option>)}
      </select>
      {launch && <select aria-label="Market" value={market} onChange={e => {setMarket(e.target.value);setLimit(10);}}>
        <option value="">All markets</option>{distinct(rows.map(r => r.market)).map(s => <option key={s}>{s}</option>)}
      </select>}
      <select aria-label="Metric" value={metric} onChange={e => {setMetric(e.target.value);setLimit(10);}}>
        <option value="">All measures</option>{distinct(rows.map(r => r.metric)).map(s => <option key={s}>{s}</option>)}
      </select>
      <button disabled={!title && !metric && !market} onClick={reset}>Clear filters</button>
    </div>
    <p aria-live="polite" className="archive-count">
      {results.length ? <>
        <b>Showing {Math.min(limit,results.length)} of {results.length} {results.length === 1 ? "record" : "records"}</b>
        {launch ? "Expand a row to check the reporting window and source." : "These cumulative figures overlap. Select one title to follow its history."}
      </> : <>
        <b>No records match these filters.</b>
        Change the {launch ? "market or " : ""}measure, or clear the filters to see all {rows.length} records.
      </>}
    </p>
    {results.slice(0,limit).map(row => <details key={[row.title,row.label,row.metric,row.market,row.date].join("-")}>
      <summary>
        <span>{row.title}<small>{row.label}</small></span>
        <span>{row.metric}<small>{row.market}</small></span>
        <strong>{row.value}</strong>
      </summary>
      <p>{row.note}</p>
      <a className="rs-link" target="_blank" rel="noreferrer" href={row.url}>{row.source}{launch ? " · " + formatLongDate(row.date) : ""} <ArrowUpRight size={15}/></a>
    </details>)}
    {limit < results.length && <button className="rs-btn secondary" onClick={()=>setLimit(n=>n+20)}>Show more records</button>}
  </section>;
}
