import { getDashboardRows } from "@/lib/data/repository";
import { localArt } from "@/lib/og/local-art";
import { contentType, renderRockstarOgImage, size } from "@/lib/og/render-og-image";

export const alt = "Rockstar Sales Universe sales dashboard";
export { contentType, size };

export default async function Image() {
  const rows = getDashboardRows().filter((row) => row.game.kind !== "online_service");
  return renderRockstarOgImage({
    eyebrow: "Rankings",
    title: "Sales dashboard",
    description: "Rank games by copies sold or estimated gross sales. Break down a series by region, platform and release year.",
    secondary: "#328466",
    artwork: await localArt("gta_v"),
    metrics: [
      { label: "Titles", value: String(rows.length), note: "Excludes online services" },
      { label: "Franchises", value: String(new Set(rows.map((row) => row.game.franchise)).size) },
      { label: "Platforms", value: String(new Set(rows.flatMap((row) => row.platforms.map((device) => device.id))).size) }
    ]
  });
}
