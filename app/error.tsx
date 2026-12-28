"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function ErrorPage({reset}: {reset: () => void}) {
  return <section className="rs-head" role="alert">
    <span className="rs-label">Sales Universe</span>
    <h1>This page couldn’t load</h1>
    <p className="my-5 text-zinc-300">Try loading it again or choose another game.</p>
    <div className="rs-actions">
      <button type="button" className="rs-btn" onClick={reset}><RotateCcw size={18}/>Try again</button>
      <Link className="rs-btn secondary" href="/games">Browse games</Link>
    </div>
  </section>;
}
