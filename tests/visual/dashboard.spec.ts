import { expect, test } from "@playwright/test";

async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 4);
  expect(hasOverflow).toBe(false);
}

test.describe("sales dashboard", () => {
  test("dashboard keeps publisher figures and GTA VI estimates distinct", async ({ page }) => {
    await page.goto("/dashboard");

    await expect(page.getByRole("heading", { name: /sales dashboard/i })).toBeVisible();
    await expect(page.getByText(/with official unit totals/i)).toBeVisible();
    await expect(page.locator('main a[href="/game/grand-theft-auto-vi"]')).toContainText("Alinea est.");
    await expect(page.getByRole("button", { name: /^sources$/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /model audit/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("dashboard source tab exposes audit context", async ({ page }) => {
    await page.goto("/dashboard?tab=sources");

    await expect(page.getByRole("button", { name: /^sources$/i })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/take-two investor presentation/i).first()).toBeVisible();
    await expect(page.locator("main a").filter({ hasText: /tier 1/i }).first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("dashboard model audit tab exposes versioned methodology", async ({ page }) => {
    await page.goto("/dashboard?tab=model-audit");

    await expect(page.getByRole("button", { name: /model audit/i })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/blend-model-v\d+\.\d+\.\d+/i)).toBeVisible();
    await expect(page.getByText(/known weaknesses/i).first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("filters affect the ranking, chart and URL, including empty results", async ({ page }) => {
    await page.goto("/dashboard");
    const search = page.getByPlaceholder("Find a game or series");
    await search.fill("gta 6");
    await expect(page.getByText(/61\.8M/).first()).toBeVisible();
    await page.getByLabel("Platform", { exact: true }).selectOption("pc");
    await expect(page.getByRole("heading", { name: "No matching sales" })).toBeVisible();
    await expect(page.locator("main dl")).toHaveCount(0);
    await page.getByLabel("Platform", { exact: true }).selectOption("ps5");
    await expect(page.locator('main a[href="/game/grand-theft-auto-vi"]')).toContainText("Modeled");
    await expect(page).toHaveURL(/platform=ps5/);
    await page.getByRole("button", { name: "Est. revenue" }).click();
    await expect(page.getByText(/Modeled gross in 2026/i)).toBeVisible();
    await page.getByRole("button", { name: "Titles", exact: true }).click();
    await page.reload();
    await expect(page.getByLabel("Sales rankings")).toContainText("Modeled");
    await expect(page.locator("main tbody tr")).toHaveCount(1);
    await expectNoHorizontalOverflow(page);
  });

  test("confirmed title scope still marks revenue and allocations as modeled", async ({ page }) => {
    await page.goto("/dashboard?mode=confirmed&tab=titles");
    await expect(page.locator("main tbody tr").first()).toContainText("Official");
    await page.getByRole("button", { name: "Est. revenue" }).click();
    await expect(page.locator("main tbody tr").first()).toContainText("Modeled");
    await page.getByRole("button", { name: "Units", exact: true }).first().click();
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    await page.getByLabel("Region", { exact: true }).selectOption("europe");
    await expect(page.locator("main tbody tr").first()).toContainText("Modeled");
    await expectNoHorizontalOverflow(page);
  });

  test("source review route renders read-only audit queue surface", async ({ page }) => {
    await page.goto("/admin/source-review");

    await expect(page.getByRole("heading", { name: /source review/i })).toBeVisible();
    await expect(page.getByText(/data freshness/i).first()).toBeVisible();
    await expect(page.getByText(/field provenance review/i).first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});
