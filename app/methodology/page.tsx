import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { launchRecords } from "@/data/normalized/launch-records";
import { viSalesEstimates, watchAsOf } from "@/data/normalized/rockstar-watch";
import { currentModelVersion, officialSalesEvents } from "@/data/normalized/seed";
import { formatLongDate } from "@/lib/formatters";

export const metadata = {
  title: "Sources & methodology",
  description: "See where Rockstar sales figures come from, what counts as a sale and which numbers are estimates."
};

const launch = launchRecords.find(r => r.gameId === "gta_vi" && r.metric === "retail_usd")!;
const estimate = viSalesEstimates.at(-1)!;
const topics = [
  ["How are the games ranked?", "Top sellers ranks games by worldwide copies. Blended mode uses the latest comparable publisher total when available, then an independent estimate or our model. Confirmed mode limits the list to games with publisher lifetime totals. Platform and regional splits remain estimates in every mode."],
  ["What counts as a copy?", "Sell-in counts units supplied to stores and digital channels. Sell-through counts purchases by players. Unsold stock can put shipments ahead of customer purchases. Players, subscribers and active accounts measure something else, so online services stay out of the rankings."],
  ["Can I add the milestones together?", "Each point in a sales history includes earlier sales. A 50M milestone followed by 60M implies about 10M more copies. Rounded thresholds such as “nearly” and “over” make that difference approximate. Franchise totals can also include editions or add-ons already counted elsewhere."],
  ["Why do sales charts differ?", "The record book plots dated disclosures. Annual charts distribute a total across release years using assumed sales patterns, platform launch dates and market weights. A platform gets no sales before its release. The shapes illustrate one possible sales history. Small differences come from rounding."],
  ["How do you compare launch revenue?", "We match the market, time window and measure. Retail dollars use prices at the time of release, so inflation and changes in edition prices matter. Gross retail sales include money that goes to stores and platforms. Modeled revenue uses an assumed selling price per copy."],
  ["How reliable is each number?", "Tier 1 covers first-party material. Tier 2 includes reporting and independent research. Tier 3 covers model assumptions. Confidence scores reflect evidence quality, age and how much we had to infer. They are editorial judgments and carry no statistical probability."],
  ["What does the Online calculator predict?", "You choose an audience, a share of paying players and average monthly spending. Their product gives hypothetical monthly gross spending. No launch date, recurring revenue or player count is implied by the starting values."]
];

export default function Methodology() {
  return <>
    <div className="rs-head">
      <span className="rs-label">Sources &amp; methodology · {formatLongDate(watchAsOf)}</span>
      <h1>Behind the numbers</h1>
      <p>GTA VI has several headline figures. Each one answers a different question. Choose a source below to check the original report.</p>
    </div>
    <section className="grid gap-4 lg:grid-cols-3" aria-label="GTA VI sales example">
      {[
        ["Publisher report", "$" + launch.valueM / 1000 + "B", "Rockstar’s estimate of worldwide retail sales through launch day. The announcement gives a separate figure for pre-release copies.", "Rockstar Games", launch.sourceUrl, "var(--gold)"],
        ["Independent estimate", estimate.copies / 1e6 + "M copies", "Alinea’s estimate of purchases by players in under a month. Adding the pre-release copies would count those buyers twice.", "Alinea Analytics", estimate.url, "#ff91bf"],
        ["Our model", "Platform splits", "The dashboard allocates sales across consoles and regions using assumptions. A dated analyst breakdown can cover a different period.", "Model audit", "/dashboard?tab=model-audit", "#a5cdfd"]
      ].map(([type,value,body,label,path,color]) => <article className="rs-panel flex flex-col items-start p-6 md:p-7" key={type}>
        <span className="rs-label" style={{color}}>{type}</span>
        <h2 className="rs-title mt-4">{value}</h2>
        <p className="mb-6 mt-3 flex-1 text-[15px] leading-6 text-zinc-300">{body}</p>
        {path.startsWith("/") ? <Link className="rs-link" href={path}>{label} <ArrowRight size={16}/></Link>
          : <a className="rs-link" href={path} target="_blank" rel="noreferrer">{label} <ArrowUpRight size={16}/></a>}
      </article>)}
    </section>
    <section className="my-12 grid gap-8 lg:grid-cols-[1fr_2fr]">
      <div>
        <p className="rs-label mb-3">{currentModelVersion}</p>
        <h2 className="rs-title">Reading the charts</h2>
        <div className="mt-6 flex flex-col items-start gap-4">
          <Link href="/records" className="rs-link">{officialSalesEvents.length} milestones and {launchRecords.length} launch records <ArrowRight size={16}/></Link>
          <Link href="/admin/source-review" className="rs-link">Review source details <ArrowRight size={16}/></Link>
          <Link href="/data-lab" className="rs-link">Run your own SQL query <ArrowRight size={16}/></Link>
        </div>
      </div>
      <div className="divide-y divide-white/15 border-y border-white/15">
        {topics.map(([question, answer]) => <details key={question} className="py-5" open={question === topics[0][0]}>
          <summary className="cursor-pointer text-lg font-semibold hover:text-amber-400">{question}</summary>
          <p className="mt-3 max-w-3xl leading-7 text-zinc-300">{answer}</p>
        </details>)}
      </div>
    </section>
  </>;
}
