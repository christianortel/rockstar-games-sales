"use client";

import Image from "next/image";
import { Maximize2, Rotate3D, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import styles from "./game.module.css";

export function Artwork({ title, src, gallery, year, parentArt, wide, stats }: {
  stats: { label: string; value: string; note: string }[];
  title: string; src: string; gallery: string[]; year: number; parentArt?: string; wide: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const flip = useRef<HTMLButtonElement>(null);
  const description = useId();
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [reverse, setReverse] = useState(false);
  const images = Array.from(new Set([src, ...gallery].filter((path) => !path.endsWith(".svg"))));
  const position = reverse ? 1 : index ? index + 1 : 0;
  const caption = reverse ? "Sales summary" : index ? "Artwork " + index : "Front cover";
  const highlights = stats.slice(0,3);

  function step(direction: number) {
    const count = images.length + 1;
    const next = (position + direction + count) % count;
    flip.current?.focus({ preventScroll: true });
    setReverse(next === 1);
    setIndex(Math.max(0, next - 1));
  }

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
        <Maximize2 size={18} aria-hidden="true" />{wide && <span>View case</span>}
      </button>
      <dialog className={styles.lightbox} ref={dialog} aria-label={`${title} artwork`}
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
        onKeyDown={e => {
          if (e.altKey || e.metaKey || e.ctrlKey || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
          e.preventDefault();
          step(e.key === "ArrowRight" ? 1 : -1);
        }}
        onClose={() => { setIndex(0); setReverse(false); }}>
        <div className={styles.artHeader}>
          <div><strong>{title}</strong><p role="status">{year} &middot; {caption}</p></div>
          <button className={styles.close} type="button" aria-label="Close artwork" onClick={() => dialog.current?.close()}>
            <X size={20}/>
          </button>
        </div>
        <div className={styles.stage}>
          {index === 0 ? <button className={styles.caseView} type="button"
            aria-label={reverse ? "Show front cover" : "Turn case to see stats"}
            aria-describedby={reverse ? description : undefined} onClick={() => setReverse(!reverse)}>
            <span className={styles.box} data-back={reverse}>
              <Image src={images[0]} alt={`${title} artwork`} width={480} height={640} unoptimized />
              <span className={styles.spine}>{year}</span>
              <span className={styles.caseBack} id={description} aria-hidden={!reverse}>
                <strong>{title}</strong>
                {highlights.map(s => <span key={s.label}>{s.label} <b>{s.value}</b> {s.note}</span>)}
              </span>
            </span>
          </button> : <Image src={images[index]} alt={`${title} artwork`} width={950} height={640} unoptimized />}
        </div>
        <div className={styles.artOptions}>
          <button ref={flip} type="button" aria-describedby={reverse ? description : undefined}
            onClick={() => { setIndex(0); setReverse(!reverse); }}>
            <Rotate3D size={18} aria-hidden="true"/>{reverse ? "Show cover" : index ? "Case stats" : "Flip for stats"}
          </button>
          {images.map((source, i) => (i > 0 || index > 0) && (
            <button key={source} type="button" onClick={() => {
              if (i === 0) flip.current?.focus({preventScroll:true});
              setIndex(i);
              setReverse(false);
            }} aria-pressed={i === index}>
              {i === 0 ? "Cover" : `Artwork ${i}`}
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
