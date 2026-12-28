import { test, expect } from "@playwright/test";

test("exact title search, arrow navigation and empty result recovery", async ({ page }) => {
  await page.goto("/");
  const open = page.getByRole("button", {name:"Search games"});
  await open.click();
  const dialog = page.getByRole("dialog", {name:"Search games"});
  const input = dialog.getByRole("searchbox");
  await input.fill("Vice City");
  const first = dialog.getByRole("link").first();
  await expect(first).toContainText("Grand Theft Auto: Vice City");
  await expect(first).not.toContainText("Stories");
  await input.press("ArrowDown");
  await expect(first).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(input).toBeFocused();
  await input.fill("Bully");
  await expect(first).toHaveAttribute("href","/game/bully");
  await input.fill("Missing game 09");
  await dialog.getByRole("link",{name:"Browse the catalog"}).click();
  await expect(page).toHaveURL(/\/games$/);
  await expect(page.locator(".poster-grid .box-art")).toHaveCount(55);
});

test("undo only changes the last saved title", async ({page}) => {
  await page.goto("/games");
  await page.getByRole("button",{name:"Save Grand Theft Auto V",exact:true}).click();
  await page.getByRole("button",{name:"Save Grand Theft Auto VI",exact:true}).click();
  await expect(page.getByRole("link",{name:"Saved games (2)"})).toBeVisible();
  await page.getByRole("button",{name:"Undo",exact:true}).click();
  await page.getByRole("link",{name:"Saved games (1)"}).click();
  await expect(page.locator(".poster-grid .game-poster")).toHaveCount(1);
  await expect(page.locator(".poster-grid h3")).toHaveText("Grand Theft Auto V");
});

test("a chosen launch follows through to the spotlight and comparison", async ({page}) => {
  await page.goto("/");
  const study = page.locator(".premiere");
  await study.getByRole("button",{name:/GTA IV/}).click();
  await expect(study.getByRole("link",{name:"Compare launches"})).toHaveAttribute("href",/games=gta_iv,gta_vi,gta_v$/);
  await study.getByRole("button",{name:"Explore the games"}).click();
  await expect(page.getByRole("link",{name:"Explore game",exact:true})).toHaveAttribute("href","/game/grand-theft-auto-iv");
  await expect(page.locator("#explore")).toBeInViewport();
});

test("source review filters by game and recovers from empty results", async ({page}) => {
  await page.goto("/admin/source-review");
  const search = page.getByRole("searchbox",{name:"Find a game to review"});
  await search.fill("gta6");
  await expect(page.locator("details summary").filter({hasText:"Grand Theft Auto VI"})).toHaveCount(1);
  await search.fill("No match here");
  await page.getByRole("button",{name:"Clear search"}).click();
  await expect(search).toHaveValue("");
});

test("a pinned spending scenario shows the difference and resets", async ({page}) => {
  await page.goto("/online");
  const scenario = page.locator("#scenario");
  await scenario.getByRole("button",{name:"Pin to compare"}).click();
  await scenario.getByRole("slider",{name:"Spend per paying player"}).press("ArrowRight");
  await expect(scenario.getByText(/more per month/)).toBeVisible();
  await scenario.getByRole("button",{name:"Reset assumptions"}).click();
  await expect(scenario.getByRole("button",{name:"Pin to compare"})).toHaveAttribute("aria-pressed","false");
});

test("sorting query results cycles back to the original order", async ({page}) => {
  await page.goto("/data-lab");
  const results = page.getByRole("region",{name:"Query results"});
  const column = results.getByRole("button",{name:"usd_m",exact:true});
  const first = results.locator("tbody tr").first();
  await expect(first).toContainText("3,790");
  await column.click();
  await expect(first).toContainText("310");
  await column.click();
  await expect(results.locator("th[aria-sort=descending]")).toContainText("usd_m");
  await column.click();
  await expect(results.locator("th[aria-sort]")).toHaveCount(0);
  await expect(first).toContainText("3,790");
});

test("platform overlap and stepping to a previous year work without hover", async ({page}) => {
  await page.goto("/compare");
  await page.getByRole("button",{name:"Platforms",exact:true}).click();
  await expect(page.getByRole("region",{name:"Shared platforms"})).toContainText("Platforms shared by all games");
  await page.goto("/dashboard");
  const next = page.getByRole("button",{name:"Next available year"});
  await expect(next).toBeDisabled();
  await page.getByRole("button",{name:"Previous available year"}).click();
  await expect(next).toBeEnabled();
  await next.click();
  await expect(next).toBeDisabled();
});
