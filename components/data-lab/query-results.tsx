import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ArrowUpRight, Check, ChevronLeft, ChevronRight, Copy, Download, Table2 } from "lucide-react";
import styles from "./sql-lab.module.css";

type Row = Record<string, unknown>;
export type QueryResult = { rows: Row[] } | { error: string };
const perPage = 25;
const collator = new Intl.Collator("en-US", { numeric: true, sensitivity: "base" });
type Sort = { column: string; direction: "ascending" | "descending" };

function cellText(value: unknown) {
  return value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
}

// Keep strings literal when opened in a spreadsheet, while preserving negative numbers.
function field(value: unknown, separator: string) {
  let text = cellText(value);
  if (typeof value === "string" && /^\s*[=+@-]/.test(text)) text = "'" + text;
  if (separator === "\t") return text.replace(/[\r\n\t]+/g, " ");
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function ResultCell({ column, value }: { column: string; value: unknown }) {
  const text = cellText(value);
  if (typeof value === "number") {
    return <td className={styles.numeric} title={text}>{value.toLocaleString("en-US", {
      maximumSignificantDigits: 15, useGrouping: !/(^|_)year$/i.test(column)
    })}</td>;
  }
  if (/^https:\/\//i.test(text) && URL.canParse(text)) {
    return <td><a href={text} target="_blank" rel="noreferrer">{new URL(text).hostname} <ArrowUpRight size={13} /></a></td>;
  }
  return <td>{text.length > 120 ? <details><summary>{text.slice(0, 80)}…</summary>{text}</details> : text || "—"}</td>;
}

export function QueryResults({ rows, stale }: { rows: Row[]; stale: boolean }) {
  const [page, setPage] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const [sort, setSort] = useState<Sort | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const columns = useMemo(() => Array.from(new Set(rows.flatMap(row => Object.keys(row)))), [rows]);
  const ordered = useMemo(() => {
    if (!sort) return rows;
    return [...rows].sort((a,b) => {
      const left = a[sort.column], right = b[sort.column];
      if (left == null || right == null) return Number(left == null) - Number(right == null);
      const delta = typeof left === "number" && typeof right === "number"
        ? left - right : collator.compare(cellText(left), cellText(right));
      return sort.direction === "ascending" ? delta : -delta;
    });
  }, [sort, rows]);
  const start = page * perPage;
  const total = rows.length.toLocaleString("en-US");

  function changePage(next: number) {
    setPage(next);
    if (grid.current) grid.current.scrollTop = 0;
  }

  function sortBy(column: string) {
    changePage(0);
    setSort(current => current?.column !== column ? {column, direction: "ascending"}
      : current.direction === "ascending" ? {column, direction: "descending"} : null);
  }

  function serialize(separator: string) {
    const header = columns.map(name => field(name, separator)).join(separator);
    const body = ordered.map(row => columns.map(name => field(row[name], separator)).join(separator));
    return [header, ...body].join("\r\n");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(serialize("\t"));
      setCopyStatus("copied");
      setTimeout(() => setCopyStatus("idle"), 2200);
    } catch {
      setCopyStatus("failed");
    }
  }

  function download() {
    const blob = new Blob(["\ufeff", serialize(",")], {type: "text/csv;charset=utf-8"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "rockstar-query-results.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <>
      <div className={styles.bar}>
        <h2><Table2 size={17} />Results
          <span role="status">{total} {rows.length === 1 ? "row" : "rows"}</span>
        </h2>
        <div className={styles.actions}>
          <button type="button" onClick={copy} disabled={!rows.length}
            aria-label={copyStatus === "copied" ? "Copied" : "Copy results"} title="Copy all rows">
            {copyStatus === "copied" ? <Check size={15} /> : <Copy size={15} />}
            <span>{copyStatus === "copied" ? "Copied" : "Copy"}</span>
          </button>
          <button type="button" aria-label="Download CSV" title="Download all rows as CSV" onClick={download} disabled={!rows.length}>
            <Download size={15} />CSV
          </button>
        </div>
      </div>
      {copyStatus === "failed" && <p className={styles.error} role="alert">Clipboard unavailable. Download the CSV to save your results.</p>}
      {stale && <p className={styles.notice}>Showing the previous query. Run your edits to update these results.</p>}
      {!rows.length ? <p className={styles.empty}>No rows matched. Try changing the filters in your query.</p> : (
        <div className={styles.grid} ref={grid} role="region" aria-label="Result table" tabIndex={0}>
          <table>
            <thead><tr>
              {columns.map(name => {
                const direction = sort?.column === name ? sort.direction : undefined;
                const Icon = direction === "ascending" ? ArrowUp : direction === "descending" ? ArrowDown : ArrowUpDown;
                return <th key={name} scope="col" aria-sort={direction}
                  className={typeof rows[0][name] === "number" ? styles.numeric : undefined}>
                  <button type="button" onClick={() => sortBy(name)} title={direction === "descending" ? "Restore query order" : direction ? "Sort descending" : "Sort ascending"}>
                    {name}<Icon size={13} aria-hidden="true"/>
                  </button>
                </th>;
              })}
            </tr></thead>
            <tbody>
              {ordered.slice(start, start + perPage).map((row, index) => (
                <tr key={[sort?.column,sort?.direction,start + index].join("/")}>
                  {columns.map(name => <ResultCell key={name} column={name} value={row[name]} />)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > perPage && (
        <div className={styles.pages}>
          <span aria-live="polite">{start + 1}–{Math.min(start + perPage, rows.length)} of {total}</span>
          <button type="button" aria-label="Previous page" onClick={() => changePage(page - 1)} disabled={page === 0}><ChevronLeft size={17}/></button>
          <button type="button" aria-label="Next page" onClick={() => changePage(page + 1)} disabled={start + perPage >= rows.length}><ChevronRight size={17}/></button>
        </div>
      )}
    </>
  );
}
