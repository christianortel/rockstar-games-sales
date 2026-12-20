import { Suspense } from "react";
import { getCatalogView } from "@/lib/data/catalog-view";
import { Catalog } from "@/components/catalog/catalog";

export const metadata = {
  title: "Games",
  description: "Browse Rockstar releases by series, platform and year. Save your favorites and follow the release timeline."
};

export default function GamesPage() {
  return <Suspense fallback={<p className="rs-head">Loading games…</p>}><Catalog games={getCatalogView()} /></Suspense>;
}
