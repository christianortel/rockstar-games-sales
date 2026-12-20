"use client";

import { Bookmark } from "lucide-react";
import { useSyncExternalStore } from "react";
import { catalogSeeds } from "@/data/normalized/catalog";

const key = "rockstar.saved.v1";
const changed = "rockstar-saves";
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

export function SaveGame({ gameId }: { gameId: string }) {
  const ids = useSavedGames();
  const saved = ids.includes(gameId);
  const title = catalogSeeds.find((game) => game.id === gameId)?.title ?? "game";
  const label = saved ? `Remove ${title} from saved games` : `Save ${title}`;
  function toggle() {
    const next = (saved ? ids.filter((id) => id !== gameId) : [...ids, gameId]).join(",");
    try { localStorage.setItem(key, next); memory = undefined; }
    catch { memory = next; }
    window.dispatchEvent(new Event(changed));
  }
  return (
    <button type="button" className="save-game" aria-pressed={saved} onClick={toggle} title={label} aria-label={label}>
      <Bookmark size={19} strokeWidth={1.8} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
