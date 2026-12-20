import type { Metadata } from "next";

import { SqlLabClient } from "@/components/data-lab/sql-lab-client";

export const metadata: Metadata = {
  title: "Data Lab",
  description:
    "Compare GTA launches, explore sales milestones and export Rockstar data as CSV. Run SQL queries in your browser."
};

export default function DataLabPage() {
  return <SqlLabClient />;
}
