"use client";

import { Bookmark, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { catalogSeeds } from "@/data/normalized/catalog";

const key = "rockstar.saved.v1";
const changed = "rockstar-saves";
type SaveChange = {id:string; saved:boolean};
let memory: string | undefined;
const read = () => {
  try { return memory ?? localStorage.getItem(key) ?? ""; }
  catch { return memory ?? ""; }
};
function subscribe(handler: () => void) {
  window.addEventListener(changed, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(changed, handler);
    window.removeEventListener("storage", handler);
  };
}

export function useSavedGames() {
  const value = useSyncExternalStore(subscribe, read, () => "");
  return value.split(",").filter((id) => catalogSeeds.some((game) => game.id === id));
}

function setSaved(id: string, saved: boolean, notify = true) {
  const values = new Set(read().split(",").filter(Boolean));
  if (saved) values.add(id);
  else values.delete(id);
  const next = Array.from(values).join(",");
  try { localStorage.setItem(key, next); memory = undefined; }
  catch { memory = next; }
  window.dispatchEvent(new CustomEvent(changed,{detail: notify ? {id, saved} : null}));
}

export function SaveNotice() {
  const [change,setChange] = useState<SaveChange | null>(null);
  const [paused,pause] = useState(false);
  useEffect(() => {
    const handle = (event: Event) => {
      setChange((event as CustomEvent<SaveChange | null>).detail);
      pause(false);
    };
    window.addEventListener(changed, handle);
    return () => window.removeEventListener(changed, handle);
  }, []);
  useEffect(() => {
    if (!change || paused) return;
    const timer = window.setTimeout(() => setChange(null), 5500);
    return () => window.clearTimeout(timer);
  }, [change,paused]);
  const game = catalogSeeds.find(g => g.id === change?.id);
  return <div className="save-notice" role="status" aria-atomic="true">
    {change && game && <div onMouseEnter={() => pause(true)} onMouseLeave={() => pause(false)}
      onFocus={() => pause(true)} onBlur={() => pause(false)}>
      <Bookmark size={19} fill={change.saved ? "currentColor" : "none"}/>
      <span><strong>{game.title}</strong>{change.saved ? (memory === undefined ? "Saved to your games" : "Saved for this session") : "Removed from saved games"}</span>
      <button type="button" onClick={() => setSaved(game.id,!change.saved,false)}>Undo</button>
      <button type="button" aria-label="Dismiss confirmation" onClick={() => setChange(null)}><X size={16}/></button>
    </div>}
  </div>;
}

export function SaveGame({ gameId }: { gameId: string }) {
  const ids = useSavedGames();
  const saved = ids.includes(gameId);
  const title = catalogSeeds.find((game) => game.id === gameId)?.title ?? "game";
  const label = saved ? `Remove ${title} from saved games` : `Save ${title}`;
  function toggle() {
    setSaved(gameId,!saved);
  }
  return (
    <button type="button" className="save-game" aria-pressed={saved} onClick={toggle} title={label} aria-label={label}>
      <Bookmark size={19} strokeWidth={1.8} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
