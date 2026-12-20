import { expect, test } from "@playwright/test";

test("GTA VI separates launch figures from cumulative estimates and links to sources", async ({ page }) => {
  await page.goto("/game/grand-theft-auto-vi");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Grand Theft Auto VI");
  await expect(page.getByRole("link", { name: /Day-one retail sales.*\$3\.79B/i })).toHaveAttribute("href", /take2games\.com/);
  await expect(page.getByRole("link", { name: /Pre-release copies.*32\.5M/i })).toHaveAttribute("href", /take2games\.com/);
  const history = page.getByRole("slider", { name: /GTA VI sales by report date/i });
  await history.press("Home");
  await expect(history).toHaveAttribute("aria-valuetext", /44\.9M/);
  await history.press("End");
  await expect(history).toHaveAttribute("aria-valuetext", /61\.8M/);
  await expect(page.getByRole("heading", { name: "Regional launch charts" })).toBeVisible();
  await page.getByRole("button", { name: /View Grand Theft Auto VI artwork/ }).click();
  await expect(page.getByRole("dialog", { name: /VI artwork/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: /VI artwork/ })).toHaveCount(0);
});

test("GTA Online shows spending and membership separately from unit sales", async ({ page }) => {
  await page.goto("/game/grand-theft-auto-online");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Grand Theft Auto Online");
  await expect(page.getByRole("link", { name: /GTA\+ member growth/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Online updates" })).toHaveAttribute("href", "/online");
  await expect(page.getByRole("heading", { name: /Estimated sales by platform/ })).toHaveCount(0);
});

test("selecting PS5 limits the modeled GTA V curve to its release years", async ({ page }) => {
  await page.goto("/game/grand-theft-auto-v");
  await page.getByRole("button", { name: /PlayStation 5/ }).click();
  await page.getByRole("button", { name: "Annual", exact: true }).click();
  const year = page.getByRole("slider", { name: "Inspect modeled year" });
  await year.press("Home");
  await expect(year).toHaveAttribute("aria-valuetext", "2022");
  await page.getByRole("button", { name: "Show all", exact: true }).click();
  await year.press("Home");
  await expect(year).toHaveAttribute("aria-valuetext", "2013");
  await page.getByText("How we estimate the breakdown", { exact: true }).click();
  await expect(page.getByText(/Model score/)).toBeVisible();
  expect(await page.locator("main").evaluate((main) => main.scrollWidth - main.clientWidth)).toBeLessThanOrEqual(2);
});
