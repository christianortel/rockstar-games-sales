import { expect, test } from "@playwright/test";

test("launch study tracks scrolling and links the selected report", async ({page}) => {
  await page.goto("/");
  const intro = page.locator(".premiere");
  await expect(intro).toHaveAttribute("style", /--orbit/);
  const start = await intro.getAttribute("style");
  await page.evaluate(() => window.scrollTo({top:300, behavior:"instant"}));
  await expect.poll(() => intro.getAttribute("style")).not.toBe(start);
  await expect(intro.locator("h2")).toBeInViewport();
  await intro.getByRole("button",{name:/GTA IV/}).click();
  await expect(intro.getByRole("link",{name:/launch report.*2008/})).toHaveAttribute("href",/^https:\/\/ir\.take2games\.com\/static-files\//);
  await intro.getByRole("button",{name:"Explore the games"}).click();
  await expect(page.locator("#explore")).toBeFocused();
});

test("reduced motion removes the pinned interval and case stats remain accessible", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await expect(page.locator(".premiere-pin")).toHaveCSS("position","relative");
  await page.goto("/game/grand-theft-auto-vi");
  await page.getByRole("button",{name:/View Grand Theft Auto VI artwork/}).click();
  const dialog = page.getByRole("dialog",{name:/VI artwork/});
  await dialog.getByRole("button",{name:/Flip for stats/}).click();
  await expect(dialog.getByText("Day-one retail sales",{exact:false})).toBeVisible();
  await dialog.getByRole("button",{name:/Show front cover/}).click();
  await expect(dialog.getByRole("button",{name:/Turn case/})).toBeVisible();
});
