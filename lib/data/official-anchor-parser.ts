import type { OfficialSalesEvent } from "@/types/domain";

export type ParsedOfficialAnchor = Pick<OfficialSalesEvent,
  "id" | "franchise" | "gameId" | "metricValueM" | "asOfDate" | "sourceId" | "qualifier"
>;

const subjects = [
  { key: "gta-series", franchise: "Grand Theft Auto", pattern: /(?:GTA|Grand Theft Auto) (?:series|franchise)\b/i },
  { key: "gta-v", franchise: "Grand Theft Auto", gameId: "gta_v", pattern: /(?:GTA|Grand Theft Auto) V\b/i },
  { key: "rdr-series", franchise: "Red Dead Redemption", pattern: /Red Dead(?: Redemption)? (?:series|franchise)\b/i },
  { key: "rdr2", franchise: "Red Dead Redemption", gameId: "red_dead_redemption_2", pattern: /Red Dead Redemption 2\b/i }
] as const;
const valuePattern = /^(?:\s+(?:lifetime|sell-in|was|sold-in|sold|has)|[:\s])*(over|nearly|approximately|more than)?\s*(\d+(?:\.\d+)?)\s*(?:million|m)\b/i;

// Input is the reviewed, single-deck transcript format in official-anchor-fixtures.json.
// Match the number immediately after its subject. A missing line must never
// borrow the following subject's milestone or confuse GTA VI with GTA V.
export function parseTakeTwoOfficialAnchors(text: string): ParsedOfficialAnchor[] {
  const date = text.match(/as of\s+(\d{4})-(\d{2})-(\d{2})/i);
  if (!date) return [];
  const [, year, month, day] = date;
  const asOfDate = [year, month, day].join("-");
  const instant = new Date(asOfDate);
  if (Number.isNaN(+instant) || instant.toISOString().slice(0, 10) !== asOfDate) return [];
  const quarter = instant.toLocaleString("en-US", { month: "short", timeZone: "UTC" }).toLowerCase();
  return subjects.flatMap((subject): ParsedOfficialAnchor[] => {
    const match = subject.pattern.exec(text);
    if (!match) return [];
    const value = text.slice(match.index + match[0].length).match(valuePattern);
    if (!value) return [];
    const qualifier = value[1]?.toLowerCase() ?? "reported";
    return [{
      id: ["evt", subject.key, year, month].join("-"),
      franchise: subject.franchise,
      gameId: "gameId" in subject ? subject.gameId : undefined,
      metricValueM: Number(value[2]),
      asOfDate,
      sourceId: ["ttwo-investor", quarter, year].join("-"),
      qualifier: (qualifier === "more than" ? "over" : qualifier) as ParsedOfficialAnchor["qualifier"]
    }];
  });
}
