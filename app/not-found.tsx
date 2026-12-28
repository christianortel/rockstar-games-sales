import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <section className="rs-head">
      <span className="rs-label">404 / Sales Universe</span>
      <h1>Page not found</h1>
      <p className="my-5 max-w-xl text-zinc-300">This link may be out of date. Find a game by title, series or character in the catalog.</p>
      <div className="rs-actions">
        <Link className="rs-btn" href="/games">Browse the catalog <ArrowRight size={18}/></Link>
        <Link className="rs-btn secondary" href="/">Return home</Link>
      </div>
    </section>
  );
}
