# Rockstar Sales Universe

[![Quality Gate](https://github.com/christianortel/rockstar-games-sales/actions/workflows/quality-gate.yml/badge.svg?branch=main)](https://github.com/christianortel/rockstar-games-sales/actions/workflows/quality-gate.yml) · [Run locally](#run-locally) · [Explore the app](#explore-the-app) · [Reproduce the comparison](#reproduce-the-comparison) · [Data sources](#reading-the-numbers)

**How did GTA VI’s opening day compare with GTA V and GTA IV?** Scroll through three launches, pick a game and follow the numbers back to the original report. This independent fan project also covers Red Dead, Max Payne, Midnight Club and the wider Rockstar catalog.

![The interactive chart rotates, then selects each GTA launch to show its first-day retail sales and source](./docs/screenshots/launch-study.webp)

**December 19, 2026 snapshot** · 55 catalog entries · 121 publisher milestones · 33 launch records across 10 games

## Explore the app

| Browse the catalog | Flip a game case | Trace a milestone |
| :---: | :---: | :---: |
| ![Mobile catalog with game covers, sales figures and filters](./docs/screenshots/readme-mobile-catalog.png) | ![Back of the GTA VI case with the sales summary](./docs/screenshots/readme-mobile-case.png) | ![GTA V sales history with dated publisher milestones](./docs/screenshots/readme-mobile-records.png) |

- **Home and Games** · Press `/` and try “Vice City” or “Arthur Morgan.” Use the arrow keys to choose a result. Jump between decades on the timeline, bookmark games in this browser or try the five-star trivia challenge.
- **Compare and Records** · Choose two to four games, check which platforms they share and copy a link to the matchup. Filter the archive by market, title or measure to inspect the original reports.
- **Dashboard** · Explore rankings by series or platform. Step through the annual chart and switch between reported totals and the blended view. The Sources and Model audit tabs explain the figures.
- **Online** · Follow GTA Online and GTA+ updates. Pin a monthly spending scenario, change an assumption and see the difference. These scenarios are hypothetical.
- **Data Lab** · Choose one of six example queries or write a read-only `SELECT` against 11 tables. The browser runs SQL in a worker using AlaSQL. Sort results or export them as CSV.

<details>
<summary>View full-size desktop screenshots</summary>

### Opening day

![3D comparison of worldwide retail sales on the first day of three Grand Theft Auto releases](./docs/screenshots/readme-homepage-hero.png)

### Source review

![Dashboard showing source dates and review status](./docs/screenshots/readme-dashboard-sources.png)

### SQL workspace

![Opening-day query with three results in Data Lab](./docs/screenshots/readme-data-lab.png)

</details>

## Run locally

Use Node.js 22 and npm. The Next.js and TypeScript app runs from the checked-in data without a database or API key.

```sh
git clone https://github.com/christianortel/rockstar-games-sales.git
cd rockstar-games-sales
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For production mode, stop the development server, run `npm run build`, then `npm start`.

**Portable demo** · After installing dependencies, run `node scripts/export-preview.cjs` and open `out/Rockstar-Sales-Universe.html` in a desktop browser. The single file includes the artwork, fonts, data and SQL worker. External citations need internet access. Share the file itself, since links to a local copy work only on that device.

## Reproduce the comparison

![GTA VI and GTA V first-day retail sales with sources and market exclusions](./docs/screenshots/readme-compare.png)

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

### Artwork and credits

The [cover index](./config/coverArt.json) maps every release to its local artwork and source. Credits include the Libretro thumbnail archives, LaunchBox Games Database contributors and Rockstar store artwork. The [screenshot guide](./docs/screenshots/README.md) explains how to refresh the gallery.

This independent project has no affiliation with Rockstar Games or Take-Two Interactive. Game artwork and trademarks belong to their respective owners.

## Verification

Run `npm run lint` for TypeScript checks and `npm run audit:queue` to validate the source review queue and README assets. To run the browser suite against a local development server, start it with `npm run dev -- -p 3002` in one terminal, then run the following commands in a second terminal.

```sh
npx playwright install chromium
npm run app:visual
```

The suite defaults to port **3002**. Set `APP_BASE_URL` to the running server URL to use another port. For the full local release check, stop the development server and run `npm run release:verify`. It checks dependencies and data, builds the app, starts a temporary server on port 3020, runs desktop and mobile Playwright tests and refreshes the screenshots.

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
