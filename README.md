# Rockstar Sales Universe

Compare game launches, follow publisher milestones and query the data behind the charts. This independent fan project separates spending at retail, copies sold to players and shipments to retailers.

**December 19, 2026 snapshot** · 55 catalog entries · 121 publisher milestones · 33 launch records across 10 games

[Run locally](#run-locally) · [Reproduce the comparison](#reproduce-the-comparison) · [Browse the screenshots](#explore-the-app) · [How to read the figures](#reading-the-numbers)

![GTA VI and GTA V compared on opening-day retail spending, including source links and exclusions](./docs/screenshots/readme-compare.png)

## Reproduce the comparison

1. [Start the app](#run-locally) and open [GTA VI vs V](http://localhost:3000/compare?games=gta_vi,gta_v). Under **Day one**, follow the source beneath each figure. The GTA V report excludes Brazil and Japan, where the game launched later.
2. Switch to **GTA V vs RDR2** and select **First 3 days**. Both records cover the same window. Each total already includes the opening day.
3. In [Data Lab](http://localhost:3000/data-lab), run **Opening day**. This [built-in query](./lib/data/sql-lab.ts) adds GTA IV to the comparison and preserves each source’s qualifier.

```sql
SELECT title, value_m AS usd_m,
       qualifier, [year]
FROM launch_records
WHERE metric = 'retail_usd'
  AND [window] = 'day_one'
  AND territory = 'Worldwide'
ORDER BY value_m DESC
```

The [launch records](./data/normalized/launch-records.ts) return three rows in nominal millions of U.S. dollars. The qualifier matters. The GTA V row reads “over” and GTA IV reads “about.” Sorting by the recorded figure leaves those distinctions in place.

## Reading the numbers

The snapshot records three different measures for GTA VI. Each refers to a distinct time window or population.

| Figure | What it measures | Source |
| --- | --- | --- |
| 32.5 million copies | Purchases before release | [Rockstar Games, Nov 20](https://www.take2games.com/ir/news/grand-theft-auto-vi-shatters-entertainment-box-office-records) |
| $3.79 billion | Rockstar’s estimate of worldwide retail spending through launch day, November 19 | [Take-Two, Form 8-K exhibit](https://www.sec.gov/Archives/edgar/data/946581/000162828026075217/exhibit9918k.htm) |
| 61.8 million copies | Alinea’s estimate of cumulative sales to players in under a month, including preorders | [Alinea Analytics, Dec 18](https://alineaanalytics.substack.com/p/insights-from-our-pc-and-console) |

**Publisher reports** can count shipments to retailers (sell-in) or purchases by players (sell-through). The archive preserves qualifiers such as “over” and “nearly.” Compare the same market, metric and time window. Adding cumulative milestones together counts the same copies repeatedly.

**Independent estimates** fill gaps between publisher reports. The GTA VI chart plots each Alinea estimate on its publication date. As of December 19, the publisher reports reviewed here gave no post-launch total for copies sold.

**Modeled figures** cover gaps in the catalog, including platform and region breakdowns. For GTA V and RDR2 the model estimates annual changes from each year’s last reported milestone. Report dates vary. Estimated gross sales use units and an assumed average selling price, before fees and other deductions. The blended view uses publisher unit totals where available and estimates elsewhere. Editions and expansions may overlap.

## Explore the app

![Home page with the featured game and the catalog navigation](./docs/screenshots/readme-homepage-hero.png)

- **Home** — Swipe through four game spotlights, open a figure to check its source, or try the five-star trivia challenge. Every answer links to the underlying launch record.
- **Games** — Press `/` to search by title, series or character. Browse the release timeline and save favorites in this browser.
- **[Compare](./docs/screenshots/readme-compare.png)** — Choose two to four games. Try GTA IV, V and VI for opening-day retail sales, then switch to GTA V and RDR2 for their first three days. Copy a link to the matchup.
- **Records** — Follow title and franchise milestones. Filter the source archive by game, market or measure and expand a row to open the original report.
- **[Dashboard](./docs/screenshots/readme-dashboard-sources.png)** — Filter rankings, inspect the model and share a filtered view. Online services are tracked separately from game sales.
- **Online** — Follow GTA Online and GTA+ updates. Try a hypothetical GTA VI multiplayer scenario by changing how many people play, how many pay and what they spend. The sources reviewed give no confirmed multiplayer launch date.
- **[Data Lab](./docs/screenshots/readme-data-lab.png)** — Run a single read-only `SELECT` in a browser worker with AlaSQL. Start with one of six examples, inspect the 11 tables or export results as CSV.

<details>
<summary>View dashboard sources and the SQL workspace</summary>

![Dashboard with the Sources tab selected](./docs/screenshots/readme-dashboard-sources.png)

![Data Lab with the Opening day query and results](./docs/screenshots/readme-data-lab.png)

</details>

### Cover artwork

Every release has its own local image, including digital-only titles and special editions. [The cover index](./config/coverArt.json) maps each game to a file and source. Credits include the Libretro thumbnail archives, LaunchBox Games Database contributors, Rockstar store artwork and the cover collections linked in the index. Artwork belongs to the respective rights holders. Keep each front uncropped and add a matching index entry when adding a new release.

## Run locally

Use Node.js 22 and npm. The Next.js 16 and TypeScript app runs with the checked-in data and needs no database credentials.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For production mode, stop the development server, run `npm run build`, then `npm start`. The [production runbook](./docs/PRODUCTION_RUNBOOK.md) covers optional PostgreSQL setup with Drizzle and Supabase.

## Production Readiness

For a database-backed release, set `DATABASE_URL` in the hosting environment or an untracked `.env.local`. Confirm the target database and review the schema changes before applying them. Follow the [production runbook](./docs/PRODUCTION_RUNBOOK.md) for the migration and import.

| Step | Command |
| --- | --- |
| Check that previewing a metadata refresh preserves the source data | `npm run audit:enrichment-dry-run` |
| Check readiness from a local checkout without a database | `npm run audit:strict-blocker` |
| Apply the reviewed schema to the selected database | `npm run db:push` |
| Import the approved records | `npm run db:import` |
| Check the imported database | `npm run db:smoke` |
| Require production configuration | `npm run audit:readiness:strict` |
| Run release checks with strict readiness enabled | `npm run release:verify:strict` |

## Refresh the data

This is a reviewed snapshot. New reports require a source check and a data edit.

1. Record the publication and review date in [sources.json](./data/raw/sources.json). Add dated publisher figures with their original units and qualifiers to [official-sales-events.json](./data/raw/official-sales-events.json).
2. Update [launch records](./data/normalized/launch-records.ts) or [online news and GTA VI estimates](./data/normalized/rockstar-watch.ts) as appropriate. Check the [model inputs](./data/normalized/seed.ts), [review dates](./lib/data/freshness.ts) and [extraction examples](./data/raw/official-anchor-fixtures.json) when the baseline changes.
3. After reviewing each citation, replace `YYYY-MM-DD` with the matching source review date and run the checks.

```sh
npm run data:ingest -- --record-review=YYYY-MM-DD
npm run data:validate
npm run data:official-anchors
npm run data:official-extraction
npm run data:enrichment:validate
```

The review command hashes local citations and observations. Plain `npm run data:ingest` checks existing source snapshots and fetches eligible references. Neither command discovers new sales figures. To preview a metadata refresh for covers and descriptions, use `npm run data:fetch -- --dry-run --limit=5`.

## Verification

`npm run lint` runs TypeScript checks. For the full local release check, install Chromium with `npx playwright install chromium`, stop the dev server and run `npm run release:verify`. It checks dependencies and data, builds the app, starts a temporary server on port 3020, runs desktop and mobile Playwright tests and refreshes the screenshots.
