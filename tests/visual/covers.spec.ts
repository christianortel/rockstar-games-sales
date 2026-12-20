import { expect, test, type Page } from "@playwright/test";
import { catalogSeeds, type CatalogSeed } from "../../data/normalized/catalog";

async function checkCovers(page: Page, view: "grid" | "timeline", expected: CatalogSeed[]) {
  const boxes = page.locator(view === "grid" ? ".poster-grid .box-art" : ".chronology .box-art");
  await expect(boxes).toHaveCount(expected.length);

  // Trigger native lazy loading, including the last cards on narrow screens.
  for (let i = 0; i < expected.length; i++) {
    await boxes.nth(i).scrollIntoViewIfNeeded();
  }

  const covers = await boxes.evaluateAll(async (nodes) => Promise.all(nodes.map(async (box) => {
    const id = box.getAttribute("data-title");
    const image = box.querySelector("img");
    if (!image || box.querySelector(".no-cover")) throw new Error("Missing cover for " + id);
    await image.decode().catch(() => { throw new Error("Undecodable cover for " + id + " at " + image.src); });
    const url = new URL(image.currentSrc);
    if (url.origin !== location.origin) throw new Error("External cover for " + id + " at " + url.href);

    // Detect identical artwork stored under different file names, too.
    const thumbnail = document.createElement("canvas");
    thumbnail.width = thumbnail.height = 16;
    thumbnail.getContext("2d")!.drawImage(image, 0, 0, 16, 16);
    return {
      id, path: url.pathname, thumbnail: thumbnail.toDataURL(),
      width: image.naturalWidth, height: image.naturalHeight,
      href: box.closest("a")?.getAttribute("href"),
    };
  })));

  await expect(page.locator(".catalog .no-cover")).toHaveCount(0);
  expect(covers.map(({ id }) => id).sort()).toEqual(expected.map(({ id }) => id).sort());
  const paths = new Set<string>();
  const thumbnails = new Map<string, string>();
  for (const cover of covers) {
    const game = expected.find(({ id }) => id === cover.id)!;
    expect(cover.href, game.title).toBe("/game/" + game.slug);
    expect(cover.path, game.title).toMatch(/^\/images\/(?!fallbacks\/)/);
    expect(cover.width, game.title).toBeGreaterThanOrEqual(100);
    expect(cover.height, game.title).toBeGreaterThanOrEqual(100);
    expect(paths.has(cover.path), "Repeated cover path " + cover.path).toBe(false);
    expect(thumbnails.get(cover.thumbnail), "Repeated artwork for " + game.title).toBeUndefined();
    paths.add(cover.path);
    thumbnails.set(cover.thumbnail, game.title);
  }
  return Object.fromEntries(covers.map(({ id, path }) => [id, path]));
}

test("every release has distinct local artwork in grid, timeline and filtered views", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const externalImages: string[] = [];
  const origin = new URL(baseURL!).origin;
  await page.route((url) => url.origin !== origin, (route) => {
    if (route.request().resourceType() !== "image") return route.continue();
    externalImages.push(route.request().url());
    return route.abort();
  });

  await page.goto("/games");
  const grid = await checkCovers(page, "grid", catalogSeeds);
  await page.getByRole("button", { name: "Timeline", exact: true }).click();
  expect(await checkCovers(page, "timeline", catalogSeeds)).toEqual(grid);

  const series = "Grand Theft Auto";
  const expansions = catalogSeeds.filter((game) => game.franchise === series && game.kind === "expansion");
  const subset = Object.fromEntries(expansions.map(({ id }) => [id, grid[id]]));
  await page.getByRole("combobox", { name: "Series" }).selectOption(series);
  await page.getByRole("combobox", { name: "Type" }).selectOption("expansion");
  expect(await checkCovers(page, "timeline", expansions)).toEqual(subset);
  await page.getByRole("button", { name: "Grid", exact: true }).click();
  expect(await checkCovers(page, "grid", expansions)).toEqual(subset);
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.locator(".poster-grid .box-art img")).toHaveCount(catalogSeeds.length);
  expect(externalImages).toEqual([]);
});
