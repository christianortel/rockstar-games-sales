"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, Bookmark, Menu, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { siteConfig } from "@/config/site";
import { catalogSeeds } from "@/data/normalized/catalog";
import { matchesGame, searchRank } from "@/lib/game-search";
import { getGamePoster } from "@/lib/themes/asset-utils";
import { useSavedGames } from "@/components/ui/save-game";

const titles = catalogSeeds.slice().sort((a,b) => b.year - a.year);

export function SiteNav() {
  const path = usePathname();
  const router = useRouter();
  const saved = useSavedGames();
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const results = titles.filter((game) => matchesGame(game, query)).sort((a,b) => searchRank(a,query)-searchRank(b,query));
  const term = query.trim();
  function openSearch() {
    setMenu(false);
    setQuery("");
    dialog.current?.showModal();
    if (dialog.current) dialog.current.scrollTop = 0;
    search.current?.focus();
  }
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menu) {
        setMenu(false);
        menuTrigger.current?.focus();
      }
      if (e.key !== "/" || e.altKey || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]")) return;
      if (e.target instanceof HTMLElement && (e.target.matches("input,textarea,select") || e.target.isContentEditable)) return;
      e.preventDefault();
      openSearch();
    };
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [menu]);
  useEffect(() => { setMenu(false); dialog.current?.close(); }, [path]);
  useEffect(() => {
    if (!menu) return;
    const desktop = matchMedia("(min-width:1001px)");
    const collapse = () => setMenu(false);
    desktop.addEventListener("change",collapse);
    document.querySelector<HTMLElement>("#main-nav a")?.focus({preventScroll: true});
    return () => desktop.removeEventListener("change",collapse);
  }, [menu]);

  return (
    <header className="topbar" onBlur={e => {
      if (menu && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) setMenu(false);
    }}>
      <div className="site-width nav-shell">
        <Link href="/" className="wordmark" aria-label="Rockstar Sales Universe home" onClick={() => setMenu(false)}>
          <Image width={42} height={39} src="/images/logos/rockstar-rstar-official.svg" alt="" unoptimized priority />
          <span>Sales Universe</span>
        </Link>
        <nav aria-label="Main" id="main-nav" className={menu ? "nav-items expanded" : "nav-items"}>
          {siteConfig.navigation.map((item) => (
            <Link key={item.href} href={item.href} aria-current={path === item.href || (path.startsWith("/game/") && item.href === "/games") ? "page" : undefined} onClick={() => setMenu(false)}>
              {item.label}
            </Link>
          ))}
          <Link className="mobile-method" href="/methodology" aria-current={path === "/methodology" ? "page" : undefined} onClick={() => setMenu(false)}>Sources &amp; methodology</Link>
        </nav>
        <div className="nav-tools">
          <button className="search-button" type="button" onClick={openSearch} aria-label="Search games" aria-haspopup="dialog">
            <Search size={18}/><span>Search games</span><kbd>/</kbd>
          </button>
          <Link className="saved-link" aria-label={`Saved games (${saved.length})`} title="Saved games" href="/games?saved=1" onClick={() => setMenu(false)}>
            <Bookmark size={21} fill={saved.length ? "currentColor" : "none"} />{saved.length > 0 && <small>{saved.length}</small>}
          </Link>
          <button ref={menuTrigger} type="button" className="menu-button" aria-label={menu ? "Close navigation" : "Open navigation"} aria-expanded={menu} aria-controls="main-nav" onClick={() => setMenu(!menu)}>
            {menu ? <X/> : <Menu/>}
          </button>
        </div>
      </div>
      {menu && <button className="menu-backdrop" aria-label="Dismiss navigation" onClick={() => setMenu(false)}/>}
      <dialog ref={dialog} className="game-finder" aria-label="Search games" onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}
        onKeyDown={e => {
          if (e.isDefaultPrevented() || e.nativeEvent.isComposing || !["ArrowUp","ArrowDown"].includes(e.key)) return;
          const items = Array.from(e.currentTarget.querySelectorAll<HTMLAnchorElement>(".finder-list a"));
          const current = items.findIndex(item => item === e.target);
          if (e.target !== search.current && current < 0) return;
          e.preventDefault();
          const next = current + (e.key === "ArrowDown" ? 1 : -1);
          const target = current === -1 && next < 0 ? items.at(-1) : items[next];
          (target ?? search.current)?.focus({preventScroll:true});
          target?.scrollIntoView({block:"nearest",behavior:"instant"});
          if (!target) e.currentTarget.scrollTop = 0;
        }}>
        <div>
          <div className="finder-input">
            <Search size={22} />
            <input ref={search} type="search" enterKeyHint="go" autoComplete="off" aria-label="Search by name, series or character" placeholder="Game, series or character" value={query} onChange={(e) => {
              setQuery(e.target.value);
              if (dialog.current) dialog.current.scrollTop = 0;
            }} onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Escape") { e.preventDefault(); dialog.current?.close(); }
              if (e.key === "Enter" && results.length) { dialog.current?.close(); router.push("/game/" + results[0].slug); }
            }}/>
            <button aria-label="Close search" onClick={() => dialog.current?.close()}>Close</button>
          </div>
          <div className="finder-list">
            <p className="rs-label" aria-live="polite">{term ? `${results.length} ${results.length === 1 ? "result" : "results"}` : "Recent releases"}
              {results.length > 0 && <small className="finder-keys" aria-hidden="true">↑ ↓ Navigate · Enter to open</small>}</p>
            {!results.length && <p>No matching games. Try GTA 6, RDR2 or Bully.</p>}
            {results.slice(0, 8).map((game) => {
              const src = getGamePoster(game.id, game.parentGameId);
              return <Link key={game.id} href={"/game/" + game.slug} onClick={() => dialog.current?.close()}>
                {src ? <Image src={src} width={36} height={44} alt="" unoptimized /> : <span>{game.year}</span>}
                <strong>{game.title}</strong><small>{game.year}</small><ArrowUpRight size={18}/>
              </Link>;
            })}
            <Link href={term && results.length ? "/games?q=" + encodeURIComponent(term) : "/games"} onClick={() => dialog.current?.close()}>
              {term && results.length ? "View matches in the catalog" : "Browse the catalog"} <ArrowRight size={18} /></Link>
          </div>
        </div>
      </dialog>
    </header>
  );
}
