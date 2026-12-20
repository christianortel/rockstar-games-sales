# Production Runbook

This is the checklist I use before treating Rockstar Sales Universe as interview-demo or deploy-ready.

The app is designed to run without a database during local development, but production readiness is stricter: Supabase must be connected, imported, smoked, and verified before calling the full-stack version complete.

## 1. Create Supabase Postgres

Create a Supabase project and copy the pooled Postgres connection string.

Use the pooled connection string for hosted environments because Vercel functions can scale horizontally.

Required variable:

```bash
DATABASE_URL="postgres://..."
```

Do not commit `.env.local`.

## 2. Configure Local Environment

Create `.env.local` from `.env.example` and fill in the real database URL.

```bash
cp .env.example .env.local
```

The Node and Drizzle scripts load `.env.local` automatically. Shell-exporting `DATABASE_URL` still works and takes precedence, but it is not required for local script runs once `.env.local` exists.

Required local values:

```bash
DATABASE_URL="postgres://..."
APP_BASE_URL="http://localhost:3000"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
ADMIN_REVIEW_ENABLED="true"
ADMIN_REVIEW_PASSWORD="change-me"
```

## 3. Apply Database Schema

Run the Drizzle migration against the Supabase database.

```bash
npm run db:push
```

This should create the production tables:

- `games`
- `platforms`
- `releases`
- `sales_events`
- `derived_sales_facts`
- `sources`
- `game_enrichment`
- `methodologies`
- `ingestion_runs`
- `source_snapshots`
- `field_provenance`

## 4. Import Current Dataset

Import the normalized local data into Supabase.

```bash
npm run db:import
```

Then smoke-test the database-backed adapter.

```bash
npm run db:smoke
```

## 5. Run Data And Trust Checks

Run the source, model, and audit checks before demoing the app.

```bash
npm run data:ingest
npm run data:validate
npm run data:official-anchors
npm run data:official-extraction
npm run data:enrichment:validate
npm run audit:queue
npm run audit:strict-blocker
npm run audit:health
npm run audit:enrichment-dry-run
npm run audit:readiness:strict
```

`npm run audit:readiness:strict` should pass only after `DATABASE_URL` is configured and the database smoke path is working.

Before Supabase is connected, `npm run audit:strict-blocker` should pass only if the missing `DATABASE_URL` is the sole strict-readiness blocker. After Supabase is connected, the same command should pass because strict readiness has no blockers.

Readiness also performs a lightweight `DATABASE_URL` connection check. A syntactically valid Postgres URL is not enough; the database must be reachable.

For the full standard local verification path, run:

```bash
npm run release:verify
```

The release verifier starts its own production server. If port `3020` is already in use, stop that process or set `RELEASE_VERIFY_PORT` to a free port before running it.

For final production signoff after Supabase is connected, run:

```bash
npm run release:verify:strict
```

## 6. Build And Runtime Verify

```bash
npm run lint
npm run build
```

Start production mode and verify runtime routes.

```bash
npm run start -- -p 3002
```

In a second terminal:

```bash
APP_BASE_URL="http://127.0.0.1:3002" npm run app:verify
```

## 7. Browser Visual Checks

Run these in a local shell or CI environment that allows Chromium to launch.

First check whether the current environment can launch Chromium:

```bash
npm run audit:browser
```

For final signoff, use strict mode:

```bash
npm run audit:browser:strict
```

```bash
npm run app:visual
npm run docs:screenshots
```

If `npm run audit:browser:strict` fails, use CI or another local shell that can launch Chromium before final screenshot refresh.

## 8. Vercel Setup

Set these environment variables in Vercel:

```bash
DATABASE_URL="postgres://..."
NEXT_PUBLIC_SITE_URL="https://your-production-domain"
ADMIN_REVIEW_ENABLED="true"
ADMIN_REVIEW_PASSWORD="strong-password"
```

After deployment, verify:

```bash
curl https://your-production-domain/api/health
```

The health payload should show `database.connected: true` when `DATABASE_URL` is configured. A missing `DATABASE_URL` is acceptable only for local seed-mode development; a configured but unreachable database returns an unhealthy response.

Then run route verification against the deployed app:

```bash
APP_BASE_URL="https://your-production-domain" npm run app:verify
```

## 9. Refresh Checkpoint

The [November 9, 2026 investor deck](https://ir.take2games.com/static-files/c4c4f7f0-6a7c-4159-b97f-089a76580c38#page=11) gives the last pre-launch GTA V and RDR2 milestones. The [November 20 launch release](https://www.sec.gov/Archives/edgar/data/946581/000162828026075217/exhibit9918k.htm) covers GTA VI retail spending through 2026-11-19 and copies sold before launch. The [December 18 Alinea update](https://alineaanalytics.substack.com/p/insights-from-our-pc-and-console) supplies estimates of sell-through and gross sales.

Check [Take-Two's quarterly archive](https://www.take2games.com/ir/quarterly-earnings) by 2027-02-01. This is an internal review reminder. Take-Two had not announced the next call date as of the December 19 review.

For GTA V and Red Dead Redemption 2, the yearly model uses the change between each reporting year's last available cumulative thresholds. Those dates vary, so the change measures growth between updates. The model allocates it to released platforms in proportion to each platform's remaining estimated lifetime units. Validation checks every year against its dated milestone and every platform against its assumed lifetime share. Adjust those shares if a new milestone cannot fit the platforms then available. All regional and platform allocations remain estimates.

1. Check each new disclosure against the linked document. Record the source ID, URL and review date in `data/raw/sources.json`. Keep thresholds such as “nearly” and “over” with the numbers. Use the investor call date for quarterly snapshots.
2. Add observations to `data/raw/official-sales-events.json`. Preserve the difference between units, retail dollars, pre-orders and sales to consumers. Record the four quarterly thresholds in `data/raw/official-anchor-fixtures.json` for the transcript checks. The parser reads reviewed transcripts, not PDFs.
3. Update the review date and reminders in `data/normalized/seed.ts` and `lib/data/freshness.ts`. Update GTA VI estimates in `data/normalized/rockstar-watch.ts` and the catalog benchmark together. Treat each cumulative figure as a replacement for the prior observation in rankings. Never sum observations over time.
4. Run `npm run data:ingest -- --record-review=YYYY-MM-DD` with the date of the review. This records a fingerprint of the reviewed local citation and observations. The regular ingestion command checks those fingerprints and retrieves the remaining HTTP sources. It does not extract or approve new sales figures.

Before writing any refreshed enrichment metadata, prove the live lookup path is non-mutating:

```bash
npm run audit:enrichment-dry-run
```

Only run `npm run data:fetch` after the dry-run passes and the resulting diff can be reviewed.

Minimum refresh path:

```bash
npm run data:ingest
npm run data:official-anchors
npm run data:official-extraction
npm run data:validate
npm run db:import
npm run db:smoke
npm run audit:readiness:strict
```

## Done Criteria

The project is production/demo-ready only when:

- `DATABASE_URL` is configured locally and in Vercel.
- `npm run db:push` has applied the schema.
- `npm run db:import` has loaded the current dataset.
- `npm run db:smoke` passes against Supabase.
- `npm run audit:readiness:strict` passes.
- `npm run build` passes.
- `npm run app:verify` passes against production mode or the deployed URL.
- `npm run audit:browser:strict` passes in CI or a browser-capable local environment.
- `npm run app:visual` passes in CI or a browser-capable local environment.
- README screenshots have been regenerated after final visual changes.
