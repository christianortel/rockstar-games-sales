"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { launchRecords, type LaunchRecord } from "@/data/normalized/launch-records";
import "./records.css";

export function recordValue(record: LaunchRecord) {
  const v = record.valueM;
  const currency = record.metric === "retail_usd";
  const amount = currency ? "$" + (v >= 1000 ? v / 1000 + "B" : v + "M")
    : v >= 1 && Number.isInteger(v * 1000) ? v + "M" : Math.round(v * 1e6).toLocaleString("en-US");
  if (record.qualifier === "about") return "~" + amount;
  if (record.qualifier === "over") return amount + "+";
  if (record.qualifier === "nearly") return "Nearly " + amount;
  return amount;
}

const groups = [
  { label: "Day one", metric: "retail_usd", window: "day_one", market: "Worldwide", note: "GTA V launched later in Brazil and Japan. Its first-day figure excludes those markets." },
  { label: "Three days", metric: "retail_usd", window: "three_days", market: "Worldwide", note: "GTA V opened on a Tuesday. Red Dead Redemption 2 opened on a Friday. Both totals include launch day." },
  { label: "UK day one", metric: "sold_through", window: "day_one", market: "United Kingdom", note: "Chart-Track counted UK consumer purchases at launch. These figures cover the UK alone." }
];

export function LaunchBoard() {
  const [index, setIndex] = useState(0);
  const group = groups[index];
  const rows = launchRecords.filter(r => r.metric === group.metric && r.window === group.window && r.territory === group.market).sort((a,b) => b.valueM - a.valueM);
  return <section className="rs-panel launch-board">
    <h3>{index === 2 ? "Copies sold in the UK" : "Worldwide retail sales"}</h3>
    <div className="rs-filter">{groups.map((item, i) =>
      <button key={item.label} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>{item.label}</button>
    )}</div>
    <div className="launch-bars" aria-live="polite">
      {rows.map(row => <a key={row.gameId} data-game={row.gameId} href={row.sourceUrl} target="_blank" rel="noreferrer" title={row.note}>
        <span>{row.title} <small>{row.year}</small></span>
        <strong>{recordValue(row)} <ArrowUpRight size={15}/></strong>
        <i><b style={{width: row.valueM * 100 / rows[0].valueM + "%"}}/></i>
      </a>)}
    </div>
    <p>{group.note} {index !== 2 && "Dollar figures use prices at launch."}</p>
  </section>;
}
