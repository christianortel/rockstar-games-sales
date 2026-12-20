import type { CatalogGame } from "@/lib/data/catalog-view";

export function compactUnits(game: CatalogGame) {
  if (game.units === null) return "";
  const value = game.units >= 1 ? Number(game.units.toFixed(1)) + "M" : Math.round(game.units * 1000) + "K";
  if (game.qualifier === "nearly") return "Nearly " + value;
  if (game.qualifier === "over") return value + "+";
  return value;
}

