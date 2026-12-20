import { expect, test, type Page } from "@playwright/test";

async function checkWidth(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(2);
}

test("a full five-star round reveals the source and can be replayed", async ({ page }) => {
  await page.goto("/#challenge");
  const quiz = page.getByRole("region", { name: "Five-star challenge" });
  for (const [index, name] of ["8 days","San Andreas","About 8.5M","GTA V","323,000"].entries()) {
    const answer = quiz.getByRole("button", { name, exact: true });
    await answer.click();
    await expect(answer).toBeDisabled();
    await expect(quiz.getByRole("link", { name: "Check the source" })).toHaveAttribute("href", /^https:/);
    if (index < 4) await quiz.getByRole("button", { name:"Next question" }).click();
  }
  await expect(quiz.getByText("Final score 5/5")).toBeVisible();
  await checkWidth(page);
  await quiz.getByRole("button", {name:"Play again"}).click();
  await expect(quiz.getByText("Question 1 of 5")).toBeVisible();
  await expect(quiz.getByRole("img", {name:"0 stars earned"})).toBeVisible();
});

test("featured games rotate, wrap around and link to the right records", async ({ page }) => {
  await page.goto("/");
  const feature = page.getByRole("region", { name: "Featured games" });
  await expect(feature.getByRole("link", { name: /Day-one retail/ })).toHaveAttribute("href", /take2games|sec\.gov/);
  await expect(feature.getByRole("link", { name: /Est. copies sold/ })).toHaveAttribute("href", /alineaanalytics/);
  for (const slug of ["red-dead-redemption-2", "grand-theft-auto-v", "grand-theft-auto-iv", "grand-theft-auto-vi"]) {
    await feature.getByRole("button", { name: "Next spotlight" }).click();
    await expect(feature.getByRole("link", { name: "Explore game" })).toHaveAttribute("href", "/game/" + slug);
    await checkWidth(page);
  }
  await feature.getByRole("link", { name: "Compare" }).click();
  await expect(page).toHaveURL(/compare\?games=gta_vi(,|%2C)gta_v/);
});

test("search distinguishes numbered games and accepts character names", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button", {name: "Search games"}).click();
  const dialog = page.getByRole("dialog", {name: "Search games"});
  const input = dialog.getByRole("searchbox");
  await input.fill("Arthur Morgan");
  await expect(dialog.getByRole("link").first()).toHaveAttribute("href", "/game/red-dead-redemption-2");
  await input.fill("GTA V");
  await expect(dialog.getByRole("link").first()).toHaveAttribute("href", "/game/grand-theft-auto-v");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/game\/grand-theft-auto-v$/);
  await page.keyboard.press("/");
  await expect(input).toBeFocused();
  await input.fill("gta6");
  await expect(dialog.getByRole("link").first()).toHaveAttribute("href", "/game/grand-theft-auto-vi");
  await input.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("catalog saves survive reload and timeline changes", async ({page}) => {
  await page.goto("/games?q=GTA+6");
  await expect(page.getByText("1 release", {exact:true})).toBeVisible();
  await page.getByRole("button", {name: "Save Grand Theft Auto VI", exact:true}).click();
  await page.getByRole("link", {name: "Saved games (1)"}).click();
  await expect(page).toHaveURL(/saved=1/);
  await page.reload();
  await page.getByRole("button", {name:"Timeline"}).click();
  await expect(page.getByRole("heading", {name:"2026"})).toBeVisible();
  await checkWidth(page);
  await page.getByRole("button", {name:/Remove Grand Theft Auto VI/}).click();
  await expect(page.getByText("Save your first game")).toBeVisible();
});

test("direct history links, launch windows and archive filters work independently", async ({page}) => {
  await page.goto("/records?series=gta_vi");
  const plot = page.getByRole("slider", {name:/GTA VI sales/});
  await expect(plot).toHaveAttribute("aria-valuetext", /61.8M/);
  await plot.press("Home");
  await expect(plot).toHaveAttribute("aria-valuetext", /44.9M/);
  const panels = await page.locator(".home-charts > section").evaluateAll(nodes => nodes.map(n=>n.getBoundingClientRect().top));
  expect(panels[0] === panels[1]).toBe((page.viewportSize()?.width ?? 0)>950);
  await page.getByRole("button", {name:"UK day one"}).click();
  await expect(page.getByRole("heading", {name:"Copies sold in the UK"})).toBeVisible();
  await page.getByRole("combobox", {name:"Market"}).selectOption("United Kingdom");
  const row = page.locator(".archive details").first();
  await expect(row).toContainText("United Kingdom");
  await row.locator("summary").click();
  await expect(row.getByRole("link")).toHaveAttribute("href", /^https:/);
  await page.getByRole("button", {name:"Publisher milestones"}).click();
  await expect(page.getByRole("combobox", {name:"Market"})).toHaveCount(0);
  await page.getByRole("combobox", {name:"Title"}).selectOption("Grand Theft Auto V");
  await expect(row).toContainText("Nearly 235M");
  await checkWidth(page);
});
