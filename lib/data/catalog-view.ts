import { getDashboardRows, getOfficialEventsForGame } from "@/lib/data/repository";
import { getGamePoster } from "@/lib/themes/asset-utils";

export function getCatalogView() {
  return getDashboardRows().map(({ game, platforms, blendedUnitsM, confirmedUnitsM, estimatedRevenueUsdM }) => {
    const { id, title, franchise, slug, kind, releaseYear, originalReleaseDate, releaseDatePrecision } = game;
    const report = getOfficialEventsForGame(id).find(e => e.metricName.startsWith("Lifetime"));
    return {
      id, title, franchise, slug, kind, releaseYear, originalReleaseDate, releaseDatePrecision,
      platforms: platforms.map(p => p.name),
      units: kind === "online_service" ? null : blendedUnitsM,
      gross: kind === "online_service" ? null : estimatedRevenueUsdM,
      basis: kind === "online_service" ? "Online service" : confirmedUnitsM ? "Reported" : id === "gta_vi" ? "Alinea est." : "Modeled",
      qualifier: confirmedUnitsM ? report?.qualifier : undefined,
      cover: getGamePoster(id, game.parentGameId)
    };
  });
}

export type CatalogGame = ReturnType<typeof getCatalogView>[number];
