import { Radio } from "lucide-react";
import { OnlineFeed, Scenario } from "@/components/online/online-feed";
import { rockstarWatch, watchAsOf } from "@/data/normalized/rockstar-watch";
import { formatLongDate } from "@/lib/formatters";
import "./online.css";

export const metadata = {
  title: "Online & upcoming",
  description: "Follow GTA Online and GTA+ updates, check Rockstar’s release plans and try a hypothetical multiplayer scenario."
};

export default function OnlinePage() {
  const support = rockstarWatch.find(item => item.id === "online-support")!;
  const launch = rockstarWatch.find(item => item.id === "vi-launch")!;
  return <>
    <section className="rs-head online-lead">
      <span className="rs-label"><Radio size={17}/> Updated {formatLongDate(watchAsOf)}</span>
      <h1>Online &amp; upcoming</h1>
      <p>Rockstar is still adding events to GTA Online in Los Santos. We haven’t found a confirmed launch date for GTA VI multiplayer.</p>
      <div className="rs-actions">
        <a className="rs-btn" href="#updates">See updates</a>
        <a className="rs-btn secondary" href="#scenario">Try a scenario</a>
      </div>
      <div className="lead-sources">
        <a href={support.url} target="_blank" rel="noreferrer">Take-Two briefing</a>
        <a href={launch.url} target="_blank" rel="noreferrer">Rockstar launch notes</a>
      </div>
    </section>
    <OnlineFeed/>
    <Scenario/>
  </>;
}
