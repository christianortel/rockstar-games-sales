import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { LaunchBoard } from "@/components/records/launch-board";
import { SalesHistory } from "@/components/records/sales-history";
import { RecordArchive } from "@/components/records/record-archive";
import { officialSalesEvents } from "@/data/normalized/seed";
import { launchRecords } from "@/data/normalized/launch-records";

export const metadata = { title: "Sales records", description: "Compare launch windows and trace dated publisher milestones for GTA and Red Dead Redemption." };
const series = [
  ["gta_vi", "GTA VI"], ["gta_v", "GTA V"], ["red_dead_redemption_2", "RDR2"],
  ["gta", "GTA series"], ["rdr", "Red Dead series"]
];

export default async function Records({searchParams}: {searchParams: Promise<{series?:string}>}) {
  const params = await searchParams;
  const id = series.some(([key]) => key === params.series) ? params.series! : "gta_v";
  return <>
    <div className="rs-head">
      <span className="rs-label">Sales history</span>
      <h1>Record book</h1>
      <p>Trace sales over time, compare launches or <a className="rs-link" href="#archive">browse the source archive <ArrowDown size={15} /></a></p>
    </div>
    <nav className="rs-filter mb-5 history-series" aria-label="Sales history series">
      {series.map(([key,label]) => <Link key={key} aria-current={id === key} href={"/records?series=" + key} scroll={false}>{label}</Link>)}
    </nav>
    <div className="home-charts">
      <SalesHistory gameId={id}/>
      <LaunchBoard/>
    </div>
    <p className="mt-4 max-w-3xl text-sm leading-6 text-zinc-400">
      {id === "gta_vi" ? "Alinea estimates purchases by players. Dates mark publication, and the latest estimate covers less than a month."
        : "Each dot marks a Take-Two disclosure. Older reports count copies shipped to retailers. The lines connect rounded milestones across gaps in reporting."}
      {id === "gta" && " The November 9 total predates GTA VI."}
    </p>
    <RecordArchive records={launchRecords} events={officialSalesEvents}/>
  </>;
}
