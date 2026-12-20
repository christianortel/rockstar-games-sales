"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { SaveGame } from "@/components/ui/save-game";
import type { CatalogGame } from "@/lib/data/catalog-view";
import { compactUnits } from "@/lib/formatters/catalog";
import "./poster.css";

export function BoxArt({ game }: { game: CatalogGame }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="box-art" data-title={game.id}
      style={{ "--art": `url("${game.cover}")` } as CSSProperties}>
      {failed || game.cover.endsWith("no-image.svg") ? (
        <span className="no-cover"><small>{game.releaseYear}</small>{game.title.replace("Grand Theft Auto", "GTA")}</span>
      ) : <Image unoptimized fill alt="" src={game.cover} onError={() => setFailed(true)}/>}
    </div>
  );
}

export function GamePoster({ game, rank }: { game: CatalogGame; rank?: number }) {
  return (
    <article className="game-poster">
      <Link href={"/game/" + game.slug} prefetch={false}>
        <BoxArt game={game} />
        {rank && <span className="box-rank" aria-label={`Rank ${rank}`}>{rank}</span>}
        <h3 title={game.title}>{game.title}</h3>
        <div className="box-data"><strong>{game.units === null ? game.releaseYear : compactUnits(game)}</strong>
          <span>{game.basis}</span></div>
      </Link>
      <SaveGame gameId={game.id}/>
    </article>
  );
}
