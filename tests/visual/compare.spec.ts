import { expect, test } from "@playwright/test";

test("a matchup keeps launch figures separate from unit estimates and shares the selected view", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text: string) => { document.body.dataset.copied = text; } }
    });
  });
  await page.goto("/compare");
  const scores = page.getByRole("region", { name: "Sales comparison" });
  await expect(scores).toContainText("$3.79B");
  await expect(scores).toContainText("$800M+");
  await scores.getByRole("button", { name: "Units" }).click();
  await expect(scores).toContainText("61.8M");
  await expect(scores).toContainText("Alinea estimate");
  await expect(scores).toContainText("Nearly 235M");
  await scores.getByRole("button", { name: "Est. sales" }).click();
  await expect(scores).toContainText("$5.4B+");

  await page.getByRole("button", { name: "GTA V vs RDR2" }).click();
  await expect(scores).toContainText("$725M+");
  await expect(scores.getByRole("button", { name: "Day one" })).toHaveCount(0);
  await page.getByRole("button", { name: "Add game" }).click();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByRole("searchbox");
  await input.pressSequentially("GTA 6");
  await expect(input).toHaveValue("GTA 6");
  await dialog.getByRole("button", { name: /Grand Theft Auto VI\b/ }).click();
  await expect(dialog).toHaveCount(0);
  await scores.getByRole("button", { name: "First 3 days" }).click();
  await expect(scores).toContainText("No matching report");
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-copied", /focus=three_days/);
  const shared = new URL((await page.locator("body").getAttribute("data-copied"))!);
  expect(shared.searchParams.get("games")).toEqual("gta_v,red_dead_redemption_2,gta_vi");
  await page.goto(shared.pathname + shared.search);
  await expect(scores.getByRole("button", { name: "First 3 days" })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Remove Grand Theft Auto VI" }).click();
  await page.getByRole("button", { name: "Swap Red Dead Redemption 2" }).click();
  await dialog.getByRole("button", { name: "Reset filters" }).click();
  await input.fill("Bully");
  await dialog.getByRole("button", { name: /Bully\s*2006/ }).click();
  await expect(page.getByRole("button", { name: "Swap Bully" })).toBeVisible();
  await expect(scores).toContainText("Catalog model");
});

test("four-game presets compare matching UK windows and expose the annual sources", async ({ page }) => {
  await page.goto("/compare?games=gta_vi,gta_vi,bad_id");
  await expect(page.getByRole("button", { name: /^Swap / })).toHaveCount(2);
  await page.getByRole("button", { name: "GTA through the years" }).click();
  await expect(page.getByRole("button", { name: /^Swap / })).toHaveCount(4);
  await page.getByRole("button", { name: "UK day one" }).click();
  const scores = page.getByRole("region", { name: "Sales comparison" });
  await expect(scores).toContainText("1.57M");
  await expect(scores).toContainText("631K");
  await expect(scores).toContainText("No matching report");
  await page.getByText("View annual figures and sources").click();
  await expect(page.getByRole("table").getByRole("link", { name: /61\.8M/ })).toHaveAttribute("href", /alineaanalytics/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
