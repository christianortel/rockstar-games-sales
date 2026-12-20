import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GameDetail } from "@/components/game/game-detail";
import { getGameBySlug } from "@/lib/data/repository";

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const game = getGameBySlug(slug);

  if (!game) {
    return {
      title: "Game not found"
    };
  }

  return {
    title: game.title,
    description: `Explore ${game.title} sales, release history, platform estimates and sources. Compare its performance with other Rockstar games.`
  };
}

export default async function GameDetailPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = getGameBySlug(slug);

  if (!game) {
    notFound();
  }

  return <GameDetail game={game} />;
}
