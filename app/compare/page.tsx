import type { Metadata } from "next";
import { Suspense } from "react";

import { CompareClient } from "@/components/compare/compare-client";

export const metadata: Metadata = {
  title: "Compare",
  description:
    "Match up two to four Rockstar games. Compare opening sales, copies, platforms and sales history with sources for each result."
};

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="py-12 text-white/70" role="status">Loading your matchup…</div>}>
      <CompareClient />
    </Suspense>
  );
}
