import type { Game } from "@/types/domain";

const aliases: Record<string, string> = {
  gta_1: "gta 1 gta i grand theft auto 1",
  gta_iii: "gta 3 grand theft auto 3",
  gta_iv: "gta 4 grand theft auto 4 niko bellic liberty city",
  gta_v: "gta 5 grand theft auto 5 franklin michael trevor los santos",
  gta_vi: "gta 6 grand theft auto 6 jason lucia vice city leonida",
  vice_city: "gta vc tommy vercetti",
  san_andreas: "gta sa cj los santos",
  red_dead_redemption: "rdr 1 john marston",
  red_dead_redemption_2: "rdr 2 rdr ii red dead redemption ii arthur morgan",
  red_dead_online: "rdo",
  midnight_club_3: "mc 3"
};

const normalize = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "");

// Keep a title ahead of sequels, spin-offs and matches on location or character.
export function searchRank(game: Pick<Game,"title"|"id">, query: string) {
  const q = normalize(query);
  const title = normalize(game.title);
  if (!q) return 0;
  if (title === q || normalize(game.id) === q) return 0;
  if (title.includes(q) || title.replace("grandtheftauto","gta").replace("reddeadredemption","rdr").includes(q)) return 1;
  return 2;
}

const numberedGta: Record<string, string> = {
  i: "gta_1", ii: "gta_2", iii: "gta_iii", iv: "gta_iv", v: "gta_v", vi: "gta_vi",
  1: "gta_1", 2: "gta_2", 3: "gta_iii", 4: "gta_iv", 5: "gta_v", 6: "gta_vi"
};

export function matchesGame(game: Pick<Game, "title" | "id" | "franchise">, query: string) {
  const needle = normalize(query);
  // A full title such as GTA V would otherwise open GTA VI or Vice City.
  const number = /^(?:gta|grandtheftauto)([iv]+|[1-6])$/.exec(needle)?.[1];
  if (number && numberedGta[number]) return game.id === numberedGta[number];
  if (!needle) return !query.trim();
  return [game.title, game.id, game.franchise, aliases[game.id] ?? "",
    game.title.replace("Grand Theft Auto", "GTA").replace("Red Dead Redemption", "RDR")
  ].some((s) => normalize(s).includes(needle));
}
