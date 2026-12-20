import { notFound } from "next/navigation";

import { getHeadlines, summaryFor } from "@/components/game/summary";
import { launchRecords } from "@/data/normalized/launch-records";
import { getAssetForGame, getDashboardRows, getThemeForGame } from "@/lib/data/repository";
import { localArt } from "@/lib/og/local-art";
import { contentType, renderRockstarOgImage, size } from "@/lib/og/render-og-image";

export const alt = "Rockstar Sales Universe title preview";
export { contentType, size };

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const row = getDashboardRows().find(({ game }) => game.slug === slug);
  if (!row) notFound();
  const { game } = row;
  const theme = getThemeForGame(game.id);

  return renderRockstarOgImage({
    eyebrow: `${game.kind.replaceAll("_", " ")} / ${game.releaseYear}`,
    title: game.title,
    description: summaryFor(game) || "Explore platform releases, sales estimates and sources.",
    accent: getAssetForGame(game.id)?.accentColor ?? theme.accent,
    secondary: theme.accentStrong,
    artwork: await localArt(game.id),
    metrics: getHeadlines(row, launchRecords.filter((item) => item.gameId === game.id))
  });
}
