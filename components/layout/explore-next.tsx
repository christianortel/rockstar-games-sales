"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChartNoAxesCombined, Database, Gamepad2, History, Radio, Scale, BookOpen, Boxes } from "lucide-react";
import "./explore-next.css";

const stops = {
  catalog: ["/games?view=timeline", "Release timeline", "Follow Rockstar’s catalog from its earliest releases.", Gamepad2],
  compare: ["/compare?games=gta_vi,gta_v,gta_iv", "Three GTA launches", "Compare opening sales, platforms and release dates.", Scale],
  dashboard: ["/dashboard", "Sales dashboard", "Filter by franchise and see which titles drive sales.", ChartNoAxesCombined],
  records: ["/records?series=gta_vi", "The first month", "Trace GTA VI sales estimates back to dated reports.", History],
  online: ["/online#scenario", "Online spending", "Change the assumptions to test a spending scenario.", Radio],
  query: ["/data-lab", "Query the catalog", "Edit a SQL example and export the results as CSV.", Database],
  sources: ["/methodology", "Behind the numbers", "See how publisher reports and modeled figures differ.", BookOpen],
  game: ["/game/grand-theft-auto-vi", "Inside GTA VI", "Open the artwork and flip the case for a sales summary.", Boxes]
} as const;
const paths: Record<string, (keyof typeof stops)[]> = {
  "/": ["catalog","compare","query"],
  "/games": ["game","compare","dashboard"],
  "/game": ["compare","catalog","sources"],
  "/dashboard": ["compare","sources","query"],
  "/records": ["compare","game","query"],
  "/compare": ["records","dashboard","online"],
  "/online": ["game","records","sources"],
  "/data-lab": ["sources","dashboard","catalog"],
  "/methodology": ["query","records","dashboard"]
};

export function ExploreNext() {
  const path = usePathname();
  const links = paths[path.startsWith("/game/") ? "/game" : path] ?? paths["/methodology"];
  return <nav aria-label="Explore next" className="next-steps site-width">
    <h2>Explore next</h2>
    <div>{links.map(key => {
      const [href,title,detail,Icon] = stops[key];
      return <Link key={key} href={href}>
        <Icon size={24} aria-hidden="true"/>
        <span><strong>{title}</strong>{detail}</span>
        <ArrowUpRight size={18} aria-hidden="true"/>
      </Link>;
    })}</div>
  </nav>;
}
