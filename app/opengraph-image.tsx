import { catalogSeeds } from "@/data/normalized/catalog";
import { launchRecords } from "@/data/normalized/launch-records";
import { officialSalesEvents } from "@/data/normalized/seed";
import { localArt } from "@/lib/og/local-art";
import { contentType, renderRockstarOgImage, size } from "@/lib/og/render-og-image";

export const alt = "Rockstar Sales Universe catalog preview";
export { contentType, size };

export default async function Image() {
  const years = catalogSeeds.map((game) => game.year);
  return renderRockstarOgImage({
    eyebrow: `Rockstar Games  /  ${Math.min(...years)} - ${Math.max(...years)}`,
    title: "Rockstar Sales Universe",
    description: "Compare record launches, track GTA VI sales and explore Rockstar games across generations.",
    artwork: await localArt("gta_vi"),
    metrics: [
      { label: "Catalog releases", value: String(catalogSeeds.length) },
      { label: "Launch records", value: String(launchRecords.length) },
      { label: "Publisher milestones", value: String(officialSalesEvents.length) }
    ]
  });
}
