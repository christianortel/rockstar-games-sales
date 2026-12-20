import { readFileSync } from "node:fs";
import { join } from "node:path";
import coverArt from "@/config/coverArt.json";
import { catalogSeeds } from "@/data/normalized/catalog";
import rawGameEnrichment from "@/data/raw/game-enrichment.json";
import { validateGameEnrichment } from "@/lib/data/enrichment-validation";
import { GameEnrichment } from "@/types/domain";

const enrichment = rawGameEnrichment as Record<string, GameEnrichment>;
const { errors, warnings } = validateGameEnrichment(enrichment);

const covers: Record<string, {path: string; source: string}> = coverArt;
const seen = new Map<string, string>();
for (const { id } of catalogSeeds) {
  const cover = covers[id];
  if (!cover || !/^\/images\/covers\/[\w-]+\.(png|jpg|webp)$/.test(cover.path)) {
    errors.push(`${id} needs a local front cover.`);
    continue;
  }
  if (!cover.source.startsWith("https://") || !URL.canParse(cover.source)) {
    errors.push(`${id} needs an artwork source link.`);
  }
  if (seen.has(cover.path)) errors.push(`${id} reuses the cover for ${seen.get(cover.path)}.`);
  seen.set(cover.path, id);
  try {
    const file = readFileSync(join("public", cover.path));
    const header = file.subarray(0, 12).toString("hex");
    if (!/^(89504e470d0a1a0a|ffd8ff|52494646.{8}57454250)/.test(header)) {
      errors.push(`${id} has an invalid cover image header.`);
    }
  } catch {
    errors.push(`${id} is missing ${cover.path}.`);
  }
}

if (warnings.length) {
  console.warn(warnings.map((warning) => `warning: ${warning}`).join("\n"));
}

if (errors.length) {
  console.error(errors.map((error) => `error: ${error}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log(`enrichment validation passed for ${Object.keys(enrichment).length} records.`);
}
