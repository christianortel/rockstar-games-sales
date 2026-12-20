import { launchRecords } from "@/data/normalized/launch-records";
import { viSalesEstimates } from "@/data/normalized/rockstar-watch";
import { officialSalesEvents } from "@/data/normalized/seed";
import { localArt } from "@/lib/og/local-art";
import { contentType, renderRockstarOgImage, size } from "@/lib/og/render-og-image";

export const alt = "Rockstar Sales Universe SQL data lab";
export { contentType, size };

export default async function Image() {
  return renderRockstarOgImage({
    eyebrow: "Browser SQL",
    title: "Data Lab",
    description: "Run a sample query or write your own. Explore the underlying sales data and export your results as CSV.",
    secondary: "#3a689f",
    artwork: await localArt("la_noire"),
    metrics: [
      { label: "Launch records", value: String(launchRecords.length) },
      { label: "Publisher milestones", value: String(officialSalesEvents.length) },
      { label: "GTA VI estimates", value: String(viSalesEstimates.length), note: "Alinea Analytics" }
    ]
  });
}
