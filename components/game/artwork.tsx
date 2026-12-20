"use client";

import Image from "next/image";
import { Maximize2, X } from "lucide-react";
import { useRef, useState } from "react";
import styles from "./game.module.css";

export function Artwork({ title, src, gallery, year, parentArt, wide }: {
  title: string; src: string; gallery: string[]; year: number; parentArt?: string; wide: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const images = Array.from(new Set([src, ...gallery].filter((path) => !path.endsWith(".svg"))));

  if (failed || !images.length) {
    return (
      <div className={styles.noArt} aria-hidden="true">
        {parentArt && <Image alt="" unoptimized src={parentArt} fill />}
        <span>{title.endsWith(" Online") ? "Online" : year}</span>
      </div>
    );
  }

  return (
    <>
      <button className={wide ? styles.zoom : styles.cover} onClick={() => dialog.current?.showModal()} aria-label={`View ${title} artwork`} type="button">
        {!wide && <Image fill src={images[0]} alt="" sizes="265px" unoptimized onError={() => setFailed(true)} priority />}
        <Maximize2 size={18} />
      </button>
      <dialog className={styles.lightbox} ref={dialog} aria-label={`${title} artwork`}>
        <button className={styles.close} type="button" aria-label="Close artwork" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        <Image src={images[index]} alt={`${title} artwork`} width={950} height={640} unoptimized />
        {images.length > 1 && (
          <div className={styles.artOptions}>
            {images.map((source, i) => (
              <button key={source} type="button" onClick={() => setIndex(i)} aria-pressed={i === index}>
                {i === 0 ? "Cover" : `Artwork ${i}`}
              </button>
            ))}
          </div>
        )}
      </dialog>
    </>
  );
}
