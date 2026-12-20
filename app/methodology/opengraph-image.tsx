import { officialSalesEvents } from "@/data/normalized/seed";
import { getLastVerifiedAt } from "@/lib/data/repository";
import { formatLongDate } from "@/lib/formatters";
import { localArt } from "@/lib/og/local-art";
import { contentType, renderRockstarOgImage, size } from "@/lib/og/render-og-image";

export const alt = "Rockstar Sales Universe methodology and sources";
export { contentType, size };

export default async function Image() {
  return renderRockstarOgImage({
    eyebrow: "Methodology",
    title: "Behind the numbers",
    description: "See what Rockstar and Take-Two report, how analysts estimate sales and where the model fills gaps.",
    secondary: "#a92312",
    artwork: await localArt("red_dead_redemption_2"),
    metrics: [
      { label: "Publisher milestones", value: String(officialSalesEvents.length) },
      { label: "Publisher source links", value: String(new Set(officialSalesEvents.map((item) => item.sourceUrl)).size) },
      { label: "Data review", value: formatLongDate(getLastVerifiedAt()) }
    ]
  });
}
