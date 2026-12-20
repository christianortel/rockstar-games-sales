import { createHash } from "node:crypto";

import { officialSalesEvents } from "@/data/normalized/seed";
import type { SourceRecord } from "@/types/domain";

// A content fingerprint of the reviewed observations and citation, not a
// fingerprint of the underlying PDF, HTML or a third-party HTTP response.
export function reviewedSourceHash(source: SourceRecord) {
  const observations = officialSalesEvents.filter(event => event.sourceId === source.id);
  return createHash("sha256").update(JSON.stringify({ source, observations })).digest("hex");
}
