import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, Gamepad2, Radio } from "lucide-react";
import { rockstarWatch } from "@/data/normalized/rockstar-watch";
import "./records.css";

const picks = [
  { id: "online-holidays", Icon: CalendarDays },
  { id: "online-support", Icon: Radio },
  { id: "max-payne-remake", Icon: Gamepad2 }
];

export function WatchHighlights() {
  return <section>
    <div className="rs-split">
      <h2 className="rs-title">On the radar</h2>
      <Link className="rs-link" href="/online">All updates <ArrowRight size={17}/></Link>
    </div>
    <div className="radar-grid">{picks.map(({id,Icon}) => {
      const item = rockstarWatch.find(row => row.id === id)!;
      return <Link key={id} className="rs-panel" href={"/online#" + id}>
        <div className="rs-label"><Icon size={18}/> {item.category} <ArrowUpRight size={18}/></div>
        <h3>{item.title}</h3>
        <p>{item.detail}</p>
      </Link>;
    })}</div>
  </section>;
}
