import { mkdirSync } from "node:fs";
import path from "node:path";

import { chromium, type Page } from "playwright";

const baseUrl = process.env.APP_BASE_URL ?? "http://127.0.0.1:3000";
const outputDir = path.join(process.cwd(), "docs", "screenshots");

const phone = { width: 390, height: 844 };

interface Capture {
  path: string;
  fileName: string;
  viewport: { width: number; height: number };
  prepare?: (page: Page) => Promise<void>;
}

const screenshotTargets: Capture[] = [
  {
    path: "/",
    fileName: "readme-homepage-hero.png",
    viewport: { width: 1440, height: 900 },
    prepare: page => page.locator(".premiere[style]").waitFor()
  },
  {
    path: "/dashboard?tab=sources",
    fileName: "readme-dashboard-sources.png",
    viewport: { width: 1440, height: 960 },
    prepare: page => page.getByRole("searchbox", { name: "Search sources" }).waitFor()
  },
  {
    path: "/compare?games=gta_vi,gta_v",
    fileName: "readme-compare.png",
    viewport: { width: 1440, height: 909 },
    prepare: page => page.getByRole("region", { name: "Sales comparison" }).waitFor()
  },
  {
    path: "/data-lab",
    fileName: "readme-data-lab.png",
    viewport: { width: 1440, height: 975 },
    prepare: page => page.locator("#results tbody tr").first().waitFor()
  },
  {
    path: "/games",
    fileName: "readme-mobile-catalog.png",
    viewport: phone,
    prepare: page => page.locator(".poster-grid img").first().waitFor()
  },
  {
    path: "/game/grand-theft-auto-vi",
    fileName: "readme-mobile-case.png",
    viewport: phone,
    prepare: async page => {
      await page.getByRole("button", { name: "View Grand Theft Auto VI artwork" }).click();
      await page.getByRole("button", { name: "Flip for stats" }).click();
      await page.getByRole("button", { name: "Show front cover" }).waitFor();
    }
  },
  {
    path: "/records?series=gta_v",
    fileName: "readme-mobile-records.png",
    viewport: phone,
    prepare: page => page.getByRole("slider", { name: /GTA V sales/ }).waitFor()
  }
];

async function preparePage(page: Page, target: Capture) {
  const response = await page.goto(new URL(target.path, baseUrl).toString(), { waitUntil: "networkidle" });
  if (!response?.ok()) throw new Error(`Could not load ${target.path} (${response?.status()})`);
  await target.prepare?.(page);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const visible = Array.from(document.images).filter(image => {
      const rect = image.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.top < innerHeight && rect.bottom > 0;
    });
    await Promise.all(visible.map(image => image.decode()));
  });
}

async function main() {
  mkdirSync(outputDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });

  try {
    for (const target of screenshotTargets) {
      const page = await browser.newPage({
        viewport: target.viewport,
        hasTouch: target.viewport === phone,
        reducedMotion: "reduce",
        locale: "en-US",
        timezoneId: "UTC"
      });
      await preparePage(page, target);
      const outputPath = path.join(outputDir, target.fileName);
      await page.screenshot({ path: outputPath, animations: "disabled" });
      await page.close();
      console.log(`captured ${target.path} -> ${outputPath}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
