import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { catalogSeeds } from "@/data/normalized/catalog";
import { SourceIndex } from "@/components/layout/source-index";
import { officialDataFreshness } from "@/lib/data/freshness";
import { getAllSources, getFieldAudits, getIngestionStatus } from "@/lib/data/repository";
import { formatLongDate } from "@/lib/formatters";

export const metadata = {
  title: "Source review",
  description: "Check source dates, disclosure coverage and the evidence behind each game record."
};

export default function SourceReviewPage() {
  const ingestion = getIngestionStatus();
  const sources = getAllSources();
  const audits = getFieldAudits();
  const snapshots = new Map(ingestion.sourceSnapshots.map(s => [s.sourceId, s]));
  return <>
    <div className="rs-head">
      <span className="rs-label">Data audit · Read only</span>
      <h1>Source review</h1>
      <p>Check which sources support the catalog, when the team reviewed each one and where a figure depends on an assumption.</p>
    </div>
    <section className="rs-panel p-6">
      <h2 className="rs-label">Data freshness</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-3">
        {[
          ["Last publisher milestone", formatLongDate(ingestion.latestOfficialAsOfDate)],
          ["Review by", formatLongDate(officialDataFreshness.reviewBy)],
          ["Last data import", ingestion.latestRun?.id ?? "No import logged"]
        ].map(([name,value]) => <div key={name}>
          <p className="text-sm text-zinc-400">{name}</p>
          <p className="mt-1 break-words text-lg font-semibold">{value}</p>
        </div>)}
      </div>
    </section>
    <section className="mt-12">
      <div className="rs-split">
        <h2 className="rs-title">Catalog sources</h2>
        <Link className="rs-link" href="/methodology">How we use sources <ArrowRight size={16}/></Link>
      </div>
      {[1,2,3].map(tier => {
        const group = sources.filter(s => s.trustTier === tier);
        return <details className="border-t border-white/15" key={tier}>
          <summary className="cursor-pointer py-5 text-lg font-semibold hover:text-amber-400">Tier {tier} · {["Publisher material", "Research and metadata", "Model assumptions"][tier-1]} ({group.length})</summary>
          <ul className="mb-6 grid gap-4 lg:grid-cols-2">
            {group.map(s => {
              const snapshot = snapshots.get(s.id);
              return <li className="rs-panel space-y-3 p-5" key={s.id}>
                <p className="rs-label">{s.sourceType.replaceAll("_"," ")} · {snapshot?.reviewStatus.replaceAll("_"," ") ?? "No snapshot"}</p>
                {/^https?:/.test(s.sourceUrl) ? <a className="rs-link" href={s.sourceUrl} target="_blank" rel="noreferrer">{s.sourceName} <ArrowUpRight size={16}/></a> : <h3>{s.sourceName}</h3>}
                <p className="text-sm leading-6 text-zinc-300">{s.notes}</p>
                <p className="text-xs leading-5 text-zinc-400">Accessed {formatLongDate(s.accessedAt)}. {snapshot?.notes}</p>
              </li>;
            })}
          </ul>
        </details>;
      })}
    </section>
    <section className="mt-10">
      <div className="rs-split">
        <h2 className="rs-title">Field provenance review</h2>
        <span className="text-zinc-400">{audits.length} checks</span>
      </div>
      <p className="mb-5 max-w-2xl text-zinc-300">Find a title to check how individual figures and release details were verified.</p>
      <SourceIndex entries={catalogSeeds.flatMap(game => {
        const fields = audits.filter(a => a.gameId === game.id);
        if (!fields.length) return [];
        return [{ id:game.id, count:fields.length, fields:
          <ul className="mb-5 grid gap-3 lg:grid-cols-2">
            {fields.map(a => <li key={a.id} className="rs-panel p-4">
              <p className="rs-label">{a.fieldName.replaceAll("_"," ")} · {a.reviewStatus.replaceAll("_"," ")}</p>
              <p className="mt-2 text-sm leading-6 text-zinc-300">{a.notes}</p>
            </li>)}
          </ul>
        }];
      })}/>
    </section>
  </>;
}
