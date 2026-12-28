"use client";

import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  getAllMethodologies, getAllSources, getDashboardRows, getFieldAudits,
  getIngestionStatus, getSourceRecords,
} from "@/lib/data/repository";
import { dateLabel } from "./sales";
import styles from "./dashboard.module.css";

const sources = getAllSources().slice().sort((a, b) => b.accessedAt.localeCompare(a.accessedAt));
const status = getIngestionStatus();
const methods = getAllMethodologies();
const catalog = getDashboardRows().slice().sort((a, b) => a.game.title.localeCompare(b.game.title));
const sourceTypes = ["All sources", "Official", "Research", "Model"];

export function Sources() {
  const [tier, setTier] = useState(0);
  const [query, setQuery] = useState("");
  const matches = sources.filter((source) =>
    (!tier || source.trustTier === tier)
    && (source.sourceName + " " + source.notes).toLowerCase().includes(query.toLowerCase().trim())
  );
  return (
    <>
      <dl className={styles.stats}>
        <div><dt>Official data through</dt><dd>{dateLabel(status.latestOfficialAsOfDate)}</dd></div>
        <div><dt>Registered sources</dt><dd>{sources.length}</dd></div>
        <div><dt>Last import</dt><dd>{status.latestRun?.completedAt ? dateLabel(status.latestRun.completedAt) : "No import"}</dd></div>
        <div><dt>Import status</dt><dd>{status.latestRun?.status ?? "No import"}</dd></div>
      </dl>
      <section className={styles.panel}>
        <div className={styles.row}>
          <h2>Source library</h2>
          <Link className={styles.link} href="/admin/source-review">Review import history <ArrowRight size={15} /></Link>
        </div>
        <div className={styles.sourceSearch}>
          <input aria-label="Search sources" value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder="Search reports, releases and notes" />
          <select value={tier} onChange={(e) => setTier(+e.target.value)} aria-label="Source tier">
            {sourceTypes.map((label, index) => <option key={label} value={index}>{index ? "Tier " + index + " · " : ""}{label}</option>)}
          </select>
        </div>
        {(query || tier > 0) && (
          <div className={styles.sourceStatus}>
            <span role="status">{matches.length ? matches.length + " of " + sources.length + " sources" : "No matching sources. Try another report or tier."}</span>
            <button onClick={() => { setQuery(""); setTier(0); }} className={styles.link}>Show all sources</button>
          </div>
        )}
        {matches.map((source) => {
          const internal = source.sourceType === "manual_model";
          return (
            <a key={source.id} className={styles.source}
              href={internal ? "/methodology" : source.sourceUrl}
              target={internal ? undefined : "_blank"} rel="noopener noreferrer">
              <span>Tier {source.trustTier} · {sourceTypes[source.trustTier]}</span>
              <div><strong>{source.sourceName}</strong><p>{source.notes}</p></div>
              <small>Checked {dateLabel(source.accessedAt)}</small>
              <ArrowUpRight size={17} />
            </a>
          );
        })}
      </section>
    </>
  );
}

export function ModelAudit() {
  const [id, setId] = useState("gta_v");
  const audits = getFieldAudits(id);
  const model = methods.find((method) => method.id === catalog.find((row) => row.game.id === id)?.game.methodologyId);
  return (
    <div className={styles.two}>
      <section className={styles.panel}>
        <p className={styles.eyebrow}>{status.modelVersion}</p>
        <h2>{model?.name}</h2>
        <p className={styles.note}>
          The dashboard uses published sales milestones where available. The model fills gaps with assumptions about a game’s era, release type and platforms.
        </p>
        <h3>Known weaknesses</h3>
        <ul className={styles.list}>
          {model?.knownWeaknesses?.map((weakness) => <li key={weakness}>{weakness}</li>)}
          <li>Some editions can overlap with their parent games. Their sum can overstate sales.</li>
        </ul>
        <details className={styles.details}>
          <summary>Model assumptions and formulas</summary>
          <ul className={styles.list}>{model?.assumptions.map((step) => <li key={step}>{step}</li>)}</ul>
          {model?.formulaNotes.map((step) => <code key={step}>{step}</code>)}
        </details>
        <Link className={styles.link} href="/methodology">Read the methodology <ArrowRight size={15} /></Link>
      </section>
      <section className={styles.panel}>
        <h2>Check a title</h2>
        <select aria-label="Audit a title" className={styles.auditSelect} value={id} onChange={(e) => setId(e.target.value)}>
          {catalog.map(({ game }) => <option key={game.id} value={game.id}>{game.title}</option>)}
        </select>
        {audits.map(({ fieldName, provenance, reviewStatus }) => (
          <div key={fieldName} className={styles.auditItem}>
            <div className={styles.row}>
              <strong>{fieldName.replace(/[A-Z]/g, (letter) => " " + letter.toLowerCase())}</strong>
              <span>{provenance.tag} · {reviewStatus.replaceAll("_", " ")}</span>
            </div>
            <p className={styles.note}>{provenance.reason}</p>
            {provenance.sourceIds?.length ? getSourceRecords(provenance.sourceIds).map((source) => (
              <a key={source.id} className={styles.citation}
                href={source.sourceType === "manual_model" ? "/methodology" : source.sourceUrl}
                target="_blank" rel="noopener noreferrer">{source.sourceName} ↗</a>
            )) : null}
          </div>
        ))}
      </section>
    </div>
  );
}
