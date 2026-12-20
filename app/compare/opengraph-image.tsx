import { launchValue } from "@/components/game/summary";
import { launchRecords } from "@/data/normalized/launch-records";
import { localArt } from "@/lib/og/local-art";
import { contentType, renderRockstarOgImage, size } from "@/lib/og/render-og-image";

export const alt = "Rockstar Sales Universe compares opening-day GTA retail sales";
export { contentType, size };

export default async function Image() {
  const opening = launchRecords.filter((item) =>
    item.window === "day_one" && item.territory === "Worldwide" && item.metric === "retail_usd"
  );
  return renderRockstarOgImage({
    eyebrow: "Compare games",
    title: "Opening day",
    description: "Compare launch sales, lifetime copies and platform releases for up to four Rockstar titles.",
    artwork: await localArt("gta_vi"),
    metrics: opening.map((item) => ({
      label: item.title,
      value: launchValue(item),
      note: item.gameId === "gta_v" ? "Excludes Brazil and Japan" : "Estimated retail sales"
    }))
  });
}
