"use client";

import { useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { matchesGame } from "@/lib/game-search";
import { catalogSeeds } from "@/data/normalized/catalog";

type Entry = { id:string; count:number; fields: ReactNode };

export function SourceIndex({entries}:{entries:Entry[]}) {
  const [filter,setFilter] = useState("");
  const matches = entries.flatMap(entry => {
    const game = catalogSeeds.find(g => g.id === entry.id);
    return game && matchesGame(game,filter) ? [{...entry, title:game.title}] : [];
  }).sort((a,b) => a.title.localeCompare(b.title));
  return <>
    <div className="rs-split">
      <label className="rs-panel flex w-full items-center gap-3 px-4 py-3 focus-within:ring-2 focus-within:ring-amber-400 md:max-w-md">
        <Search size={18} className="shrink-0 text-zinc-400"/>
        <input className="w-full min-w-0 bg-transparent outline-none focus-visible:outline-none" type="search"
          aria-label="Find a game to review" placeholder="Find a game to review" value={filter} onChange={e => setFilter(e.target.value)}/>
      </label>
      <span className="text-sm text-zinc-400" role="status">{matches.length} of {entries.length} titles</span>
    </div>
    {matches.map(game => <details key={game.id} className="border-t border-white/15">
      <summary className="cursor-pointer py-4 font-medium hover:text-amber-400">{game.title} <span className="ml-2 text-sm text-zinc-400">{game.count} checks</span></summary>
      {game.fields}
    </details>)}
    {!matches.length && <div className="rs-panel flex flex-wrap items-center justify-between gap-4 p-5">
      No matching titles. <button type="button" className="rs-btn secondary" onClick={() => setFilter("")}>Clear search</button>
    </div>}
  </>;
}
