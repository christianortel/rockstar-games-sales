export default function Loading() {
  return <div className="rs-head motion-safe:animate-pulse" role="status">
    <span className="rs-label">Loading…</span>
    <div className="mt-4 h-16 w-3/5 max-w-xl rounded-lg bg-white/10" />
    <div className="mt-10 grid gap-4 md:grid-cols-2">
      <div className="rs-panel h-64"/><div className="rs-panel h-64"/>
    </div>
  </div>;
}
