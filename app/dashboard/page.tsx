import type { Metadata } from "next";
import { Suspense } from "react";

import { DashboardClient } from "@/components/dashboard/dashboard-client";

export const metadata: Metadata = {
  title: "Sales dashboard",
  description:
    "Rank Rockstar titles by sales, compare franchises and explore modeled hardware splits. Check original reports and download filtered results."
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="py-12 text-white/70" role="status">Loading sales data…</div>}>
      <DashboardClient />
    </Suspense>
  );
}
