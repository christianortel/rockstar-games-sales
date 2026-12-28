import Link from "next/link";
import { Premiere } from "./premiere";
import { ArrowRight } from "lucide-react";
import { getCatalogView } from "@/lib/data/catalog-view";
import { TopShelf } from "@/components/layout/spotlight";
import { SalesHistory } from "@/components/records/sales-history";
import { LaunchBoard } from "@/components/records/launch-board";
import { WatchHighlights } from "@/components/records/watch-highlights";
import { FanChallenge } from "@/components/records/fan-challenge";

export function UniverseLanding() {
  const games = getCatalogView().filter(game => game.kind === "game").sort((a,b) => (b.units ?? 0) - (a.units ?? 0));
  return (
    <div className="home-page">
      <Premiere games={games} />
      <TopShelf games={games.slice(0, 12)} />
      <section>
        <div className="rs-split">
          <h2 className="rs-title">Launch records</h2>
          <Link href="/records" className="rs-link">All records <ArrowRight size={17}/></Link>
        </div>
        <div className="home-charts">
          <LaunchBoard/>
          <SalesHistory gameId="gta_vi"/>
        </div>
      </section>
      <FanChallenge/>
      <WatchHighlights/>
    </div>
  );
}
