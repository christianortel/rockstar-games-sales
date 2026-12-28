import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronsUpDown, GitCompare } from "lucide-react";
import type { CSSProperties } from "react";

import { GamePoster } from "@/components/cards/game-poster";
import { Artwork } from "@/components/game/artwork";
import { PlatformExplorer, type Split } from "@/components/game/platform-card";
import { SalesHistory } from "@/components/records/sales-history";
import { SaveGame } from "@/components/ui/save-game";
import { launchRecords, type LaunchRecord } from "@/data/normalized/launch-records";
import { rockstarWatch, viSalesEstimates } from "@/data/normalized/rockstar-watch";
import { getCatalogView } from "@/lib/data/catalog-view";
import {
  getAssetForGame,
  getDashboardRows,
  getFactsForGame,
  getMethodology,
  getRegionOptions,
  getReleasesForGame,
  getSourceIdsForGame,
  getSourceRecords,
  getThemeForGame
} from "@/lib/data/repository";
import { formatLongDate, formatPercent } from "@/lib/formatters";
import { aggregateByRegion } from "@/lib/metrics/aggregations";
import { getGamePoster } from "@/lib/themes/asset-utils";
import type { DashboardGameRow, DerivedSalesFact, Game } from "@/types/domain";
import { getHeadlines, launchValue, metricLabels, summaryFor } from "./summary";
import styles from "./game.module.css";

// Keep the raw modeled facts out of the browser, with a compact series per platform.
function buildSplit(name: string, facts: DerivedSalesFact[]): Split {
  const regions = aggregateByRegion(facts);
  const byYear = new Map<number, number>();
  for (const fact of facts) {
    byYear.set(fact.year, (byYear.get(fact.year) ?? 0) + fact.estimatedUnitsSoldM);
  }
  let total = 0;
  const years = Array.from(byYear.entries()).sort(([a], [b]) => a - b).map(([year, annual]) => {
    total += annual;
    return { year, annual, cumulative: total };
  });

  return {
    name, total, years,
    regions: getRegionOptions()
      .map(({ id, name }) => ({ name, units: regions.get(id) ?? 0 }))
      .sort((a, b) => b.units - a.units)
  };
}

function ReleaseTimeline({ row }: { row: DashboardGameRow }) {
  const { game, platforms } = row;
  const releases = getReleasesForGame(game.id);
  const dated = releases.filter((item) => item.releaseDatePrecision === "day");
  const unknown = releases.filter((item) => item.releaseDatePrecision !== "day");
  const dates = Array.from(new Set(dated.map((item) => item.releaseDate)));
  const platformName = (id: string) => platforms.find((platform) => platform.id === id)?.name ?? id;
  const start = dates[0];

  return (
    <section id="release-timeline">
      <h2>Release timeline</h2>
      <ol className={styles.timeline}>
        {dates.map((date) => {
          const group = dated.filter((release) => release.releaseDate === date);
          const days = (Date.parse(date) - Date.parse(start)) / 86_400_000;
          return (
            <li key={date}>
              <time dateTime={date}>{formatLongDate(date)}</time>
              <div>
                <h3>{group.map((item) => platformName(item.platformId)).join(" · ")}</h3>
                <p>{Array.from(new Set(group.map((item) => item.notes))).join(" ")}</p>
              </div>
              <span>{days === 0 ? "Launch" : `+${days.toLocaleString("en-US")} days`}</span>
            </li>
          );
        })}
        {unknown.length > 0 && (
          <li>
            <time>{game.releaseYear}</time>
            <div>
              <h3>{unknown.map((item) => platformName(item.platformId)).join(" · ")}</h3>
              <p>The catalog tracks the original release year. Individual platform dates are unverified.</p>
            </div>
          </li>
        )}
      </ol>
    </section>
  );
}

function SourceNotes({ row, records }: { row: DashboardGameRow; records: LaunchRecord[] }) {
  const { game } = row;
  const sources = getSourceRecords(getSourceIdsForGame(game.id)).filter((source) =>
    source.sourceType !== "manual_model" && source.sourceUrl.startsWith("https://") && !source.sourceUrl.includes("example.com"));
  const metadata = game.fieldProvenance.metadata;
  const method = getMethodology(game.methodologyId);
  const allSources = new Map(sources.map((item) => [item.sourceUrl, item.sourceName]));
  if (metadata.sourceUrl?.includes("wikipedia.org/")) allSources.set(metadata.sourceUrl, "Title metadata on Wikipedia");
  for (const record of records) allSources.set(record.sourceUrl, record.sourceName);
  if (game.kind === "online_service") {
    for (const item of serviceUpdates(game)) allSources.set(item.url, `${item.source} · ${formatLongDate(item.date)}`);
  } else if (game.id === "gta_vi") {
    for (const estimate of viSalesEstimates) allSources.set(estimate.url, `Alinea Analytics · ${formatLongDate(estimate.date)}`);
  }

  return (
    <section id="provenance-layer" className={styles.notes}>
      <div className={styles.sectionTop}>
        <h2>Sources &amp; estimates</h2>
        <Link href="/methodology">Methodology <ArrowRight size={16} /></Link>
      </div>
      <p>
        {game.kind === "online_service"
          ? "Service activity can overlap with the base game. We track spending and updates separately from copies sold."
          : game.id === "gta_vi"
            ? "Rockstar disclosed pre-release copies and launch-day spending. Alinea estimates later consumer purchases and gross sales. These totals overlap."
            : `${game.fieldProvenance.lifetimeUnits.reason} The sales model assumes $${game.averageSellingPriceUsd} per copy.`}
      </p>
      {game.kind !== "online_service" && <details>
        <summary>How we estimate the breakdown <ChevronsUpDown size={17} /></summary>
        <p>
          The model divides a title’s units among platforms, years and four regions. The regional shares are the same
          across platforms. Rounding can cause small differences in the totals.
        </p>
        <p>Model score {formatPercent(row.confidence)} · {method?.name} {method?.version}. This score describes source coverage and assumptions. It is not a probability.</p>
        <ul>{row.confidenceReasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
        <dl>
          {Object.entries(game.fieldProvenance).map(([field, item]) => (
            <div key={field}><dt>{item.label}</dt><dd>{item.reason}</dd></div>
          ))}
        </dl>
      </details>}
      <details>
        <summary>View {allSources.size} references <ChevronsUpDown size={17} /></summary>
        <div className={styles.sourceLinks}>
          {Array.from(allSources.entries()).map(([url, label]) => (
            <a key={url} href={url} rel="noreferrer" target="_blank">{label}<ArrowUpRight size={16} /></a>
          ))}
        </div>
      </details>
    </section>
  );
}

function serviceUpdates(game: Game) {
  const ids = game.id === "gta_online"
    ? ["plus-winter", "online-holidays", "online-support", "plus-members", "online-fy26", "online-safehouse"]
    : ["red-dead-winter"];
  return rockstarWatch.filter((item) => ids.includes(item.id));
}

function RelatedGames({ game }: { game: Game }) {
  const catalog = getCatalogView().filter((item) => item.id !== game.id && item.kind === "game");
  const related = catalog.filter((item) => item.cover.startsWith("/images/covers/") || item.id === game.parentGameId)
    .sort((a, b) =>
      Number(b.id === game.parentGameId) - Number(a.id === game.parentGameId) ||
      Number(b.franchise === game.franchise) - Number(a.franchise === game.franchise) ||
      Math.abs(a.releaseYear - game.releaseYear) - Math.abs(b.releaseYear - game.releaseYear)
    ).slice(0, 4);

  return (
    <section>
      <div className={styles.sectionTop}>
        <h2>More to explore</h2>
        <Link href="/games">All games <ArrowRight size={16} /></Link>
      </div>
      <div className={styles.related}>
        {related.map((item) => <GamePoster game={item} key={item.id} />)}
      </div>
    </section>
  );
}

function LaunchDetails({ records, regional }: { records: LaunchRecord[]; regional: boolean }) {
  const entries = records.filter((record) => !regional || record.territory !== "Worldwide").map((record) => (
    <a key={[record.windowLabel, record.territory, record.metric].join("-")} href={record.sourceUrl} rel="noreferrer" target="_blank">
      <div>
        <strong>{launchValue(record)}</strong>
        <span>{metricLabels[record.metric]}</span>
      </div>
      <div>
        <h3>{record.windowLabel} · {record.territory}</h3>
        <p>{record.note}</p>
      </div>
      <ArrowUpRight size={18} />
    </a>
  ));
  if (!entries.length) return null;

  return (
    <section>
      <div className={styles.sectionTop}>
        <h2>{regional ? "Regional launch charts" : "Launch records"}</h2>
        <Link href="/records">Compare launches <ArrowRight size={16} /></Link>
      </div>
      <div className={styles.records}>
        {entries.slice(0, 3)}
        {entries.length > 3 && (
          <details>
            <summary>More launch records ({entries.length - 3}) <ChevronsUpDown size={17} /></summary>
            {entries.slice(3)}
          </details>
        )}
      </div>
    </section>
  );
}

export function GameDetail({ game }: { game: Game }) {
  const { id } = game;
  const rows = getDashboardRows();
  const row = rows.find((item) => item.game.id === id);
  if (!row) return null;
  const theme = getThemeForGame(id);
  const asset = getAssetForGame(id);
  const poster = getGamePoster(id, game.parentGameId);
  const parentArt = game.parentGameId ? getAssetForGame(game.parentGameId)?.posterImage : undefined;
  const hero = asset?.heroImage && !asset.heroImage.endsWith(".svg") ? asset.heroImage : undefined;
  const summary = summaryFor(game);
  const records = launchRecords.filter((record) => record.gameId === id);
  const headlines = getHeadlines(row, records);
  const hasHistory = ["gta_v", "gta_vi", "red_dead_redemption_2"].includes(id);
  const service = game.kind === "online_service";
  const counterpart = game.parentGameId ?? (id === "gta_v" ? "gta_vi" : id === "red_dead_redemption_2" ? "red_dead_redemption" : "gta_v");
  const facts = getFactsForGame(id);
  const split = buildSplit("All platforms", facts);
  const platforms = row.platforms.map((platform) => ({
    id: platform.id,
    split: buildSplit(platform.name, facts.filter((fact) => fact.platformId === platform.id))
  })).sort((a, b) => b.split.total - a.split.total);

  return (
    <article className={styles.game} style={{ "--accent": asset?.accentColor ?? theme.accent, "--tone": theme.accentStrong } as CSSProperties}>
      <header className={styles.hero} data-wide={!!hero}>
        {hero && <Image className={styles.heroImage} src={hero} alt="" priority fill sizes="(max-width: 800px) 100vw, 65vw" />}
        <Link className={styles.back} href="/games"><ChevronLeft size={17} /> All games</Link>
        <div className={styles.intro}>
          <Artwork title={game.title} year={game.releaseYear} src={poster} parentArt={parentArt} gallery={asset?.galleryImages ?? []} wide={!!hero} stats={headlines} />
          <div className={styles.identity}>
            <div className={styles.eyebrow}>
              <span>{game.kind.replaceAll("_", " ")}</span>
              <span>{formatLongDate(game.originalReleaseDate, game.releaseDatePrecision)}</span>
              {game.analyticsCoverage === "featured" && <span>{game.developer}</span>}
            </div>
            <h1>{game.title}</h1>
          </div>
          {summary && <p className={styles.summary}>{summary}</p>}
          <div className={styles.actions}>
            {service ? (
              <Link className={styles.compare} href="/online">Online updates <ArrowRight size={17} /></Link>
            ) : (
              <Link className={styles.compare} href={`/compare?games=${id},${counterpart}`}><GitCompare size={18} /> Compare games</Link>
            )}
            <SaveGame gameId={id} />
            <a href="#provenance-layer">Sources</a>
          </div>
        </div>
      </header>

      <div className={styles.headlines}>
        {headlines.map(({ label, note, url, value }) => {
          const external = url.startsWith("https://");
          return (
            <a key={label} href={url} rel={external ? "noreferrer" : undefined} target={external ? "_blank" : undefined}>
              <span>{label}</span><strong>{value}</strong>
              <span>{note} {external && <ArrowUpRight size={14} />}</span>
            </a>
          );
        })}
      </div>
      {hasHistory && <SalesHistory gameId={id} />}
      {service && (
        <section>
          <div className={styles.sectionTop}>
            <h2>Online updates</h2>
            <Link href="/online">All updates <ArrowRight size={16} /></Link>
          </div>
          <div className={styles.records}>
            {serviceUpdates(game).map((item) => (
              <a key={item.id} href={item.url} rel="noreferrer" target="_blank">
                <div><time dateTime={item.date}>{formatLongDate(item.date)}</time><span>{item.source}</span></div>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </div>
                <ArrowUpRight size={18} />
              </a>
            ))}
          </div>
        </section>
      )}

      <LaunchDetails records={records} regional={id === "gta_vi"} />
      {!service && facts.length > 0 && (
        <section id="platform-breakdown">
          <h2>Estimated sales by platform</h2>
          <p className={styles.explainer}>
            {id === "gta_vi" ? (
              <>We apply the <a target="_blank" rel="noreferrer" href="https://www.vice.com/en/article/gta-6-sales-so-far-december-2026/">Dec 14 estimated console split</a> to the latest sales estimate.</>
            ) : hasHistory
              ? "Annual growth uses each year’s last reported milestone. Reporting dates vary. The model allocates growth to platforms available that year."
              : "The model estimates copies sold for each platform, region and year."}
          </p>
          <PlatformExplorer all={split} platforms={platforms} />
        </section>
      )}
      <ReleaseTimeline row={row} />
      <SourceNotes row={row} records={records} />
      <RelatedGames game={game} />
    </article>
  );
}
