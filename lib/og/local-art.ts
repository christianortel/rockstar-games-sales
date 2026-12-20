import { readFile } from "node:fs/promises";
import path from "node:path";

import { gameAssets } from "@/config/gameAssets";

// Read artwork locally during server rendering so preview cards also work offline.
export async function localArt(gameId: string) {
  const wide = gameId === "gta_vi";
  const file = wide ? "/images/games/gta-vi-jason-lucia-01.jpg" : gameAssets[gameId]?.posterImage;
  const read = (name: string) => readFile(path.join(process.cwd(), "public", name)).catch(() => undefined);
  const [font, badge, art] = await Promise.all([
    read("fonts/anton.ttf"),
    read("images/logos/rockstar-rstar-official.svg"),
    file && /\.(png|jpg)$/.test(file) ? read(file) : undefined
  ]);

  return {
    wide,
    font: font && new Uint8Array(font).buffer,
    logo: badge && "data:image/svg+xml;base64," + badge.toString("base64"),
    image: art && `data:image/${file?.endsWith(".png") ? "png" : "jpeg"};base64,${art.toString("base64")}`
  };
}
