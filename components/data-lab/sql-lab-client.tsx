"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown, ChevronDown, ChevronRight, CodeXml, Database, Eye, LockKeyhole, Play, RotateCcw, Search, Square, Table2
} from "lucide-react";

import { sqlLabPresets, sqlLabSchema, sqlLabTables } from "@/lib/data/sql-lab";
import { QueryResults, type QueryResult } from "./query-results";
import styles from "./sql-lab.module.css";

const firstQuery = sqlLabPresets[0].query;
const tokens = /(--[^\n]*|'(?:''|[^'])*'|\b(?:select|from|where|and|or|join|in|as|on|by|order|group|having|desc|asc|limit|distinct|sum|count|avg|min|max|round|null|is|like|case|when|then|else|end)\b)/gi;

function Schema({ preview, insert }: { preview: (sql: string) => void; insert: (column: string) => void }) {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState("");
  const [open, setOpen] = useState(false);
  const needle = search.trim().toLowerCase();
  const tables = sqlLabSchema.filter(({name, fields}) => name.includes(needle) || fields.some(([key]) => key.includes(needle)));

  return (
    <aside className={styles.schema} data-open={open} aria-label="Database schema">
      <div className={styles.bar}>
        <h2><Database size={17} /> Tables <span>{sqlLabSchema.length}</span></h2>
        <div className={styles.shortcuts}>
          <button type="button" onClick={() => setOpen(!open)} className={styles.toggle} aria-expanded={open}>
            {open ? "Close" : "Browse"} <ChevronDown size={15} />
          </button>
          <a href="#results">Results <ArrowDown size={14} /></a>
        </div>
      </div>
      <div className={styles.tables}>
        <label className={styles.search}>
          <Search size={15} />
          <input aria-label="Search tables and columns" value={search} type="search"
            placeholder="Find a table or column" onChange={e => setSearch(e.target.value)} />
        </label>
        <div className={styles.list}>
          {!tables.length && <p>No matching tables or columns.</p>}
          {tables.map(({name, count, fields, description}) => {
            const shown = expanded === name;
            return (
              <div key={name}>
                <button type="button" className={styles.tableName} aria-expanded={shown}
                  onClick={() => setExpanded(shown ? "" : name)}>
                  {shown ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                  <span>{name}</span><small>{count.toLocaleString("en-US")}</small>
                </button>
                {shown && (
                  <div className={styles.fields}>
                    <p>{description}</p>
                    <button type="button" className={styles.preview} onClick={() => {
                      setOpen(false);
                      preview(`SELECT * FROM [${name}]\nLIMIT 25`);
                    }}>
                      <Eye size={14} /> Preview rows
                    </button>
                    {fields.map(([key, type]) => (
                      <button type="button" title={`Insert ${key} into query`} key={key} onClick={() => {
                        setOpen(false);
                        insert(key);
                      }}>
                        <span>{key}</span><small>{type}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

export function SqlLabClient() {
  const [query, setQuery] = useState<string>(firstQuery);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [lastRun, setLastRun] = useState<string>(firstQuery);
  const cancel = useRef<(() => void) | null>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const highlights = useRef<HTMLPreElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const preset = sqlLabPresets.find(item => item.query === query);

  const run = useCallback((sql: string) => {
    cancel.current?.();
    setLastRun(sql);
    setResult(null);
    try {
      const worker = new Worker(new URL("./query.worker.ts", import.meta.url));
      const timer = window.setTimeout(() => finish({ error: "Query timed out. Filter the rows or try a smaller join." }), 12000);
      const stop = () => {
        window.clearTimeout(timer);
        worker.terminate();
        cancel.current = null;
      };
      const finish = (response: QueryResult) => {
        if (cancel.current !== stop) return;
        stop();
        setResult(response);
      };
      cancel.current = stop;
      worker.onmessage = (event: MessageEvent<QueryResult>) => finish(event.data);
      worker.onerror = () => finish({ error: "Couldn’t load the local SQL engine. Try running the query again." });
      worker.postMessage({ query: sql, tables: sqlLabTables });
    } catch {
      cancel.current?.();
      setResult({ error: "The browser couldn’t start the query worker. Check your settings and try again." });
    }
  }, []);

  useEffect(() => {
    run(firstQuery);
    return () => cancel.current?.();
  }, [run]);

  function loadQuery(sql: string) {
    setQuery(sql);
    run(sql);
    editor.current?.scrollTo(0, 0);
  }

  function insert(key: string) {
    const input = editor.current;
    if (!input) return;
    const {selectionStart: start, selectionEnd: end} = input;
    const column = `[${key}]`;
    setQuery(query.slice(0, start) + column + query.slice(end));
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + column.length, start + column.length);
    });
  }

  return (
    <div className={styles.lab}>
      <header className={styles.intro}>
        <div>
          <h1>Data lab</h1>
          <p>Pick a query to see the numbers, then edit the SQL to dig deeper.</p>
        </div>
        <span><LockKeyhole size={14} /> Read-only · Runs in your browser</span>
      </header>
      <div className={styles.presets} role="group" aria-label="Example queries">
        {sqlLabPresets.map(item => (
          <button type="button" key={item.label} aria-pressed={item === preset}
            onClick={() => loadQuery(item.query)}>{item.label}</button>
        ))}
      </div>
      <div className={styles.workspace}>
        <Schema preview={loadQuery} insert={insert} />
        <div className={styles.work}>
          <section className={styles.panel} aria-label="Editor">
            <div className={styles.bar}>
              <h2><CodeXml size={19} />SQL editor</h2>
              <div className={styles.actions}>
                <button type="button" aria-label="Reset query" title="Reset query" onClick={() => loadQuery(firstQuery)}>
                  <RotateCcw size={15} /><span>Reset</span>
                </button>
                {result === null ? (
                  <button type="button" className={styles.run} onClick={() => {
                    cancel.current?.();
                    setResult({error:"Query stopped."});
                  }}>
                    <Square size={12} fill="currentColor" /> Stop
                  </button>
                ) : (
                  <button type="button" className={styles.run} disabled={!query.trim()} onClick={() => run(query)}>
                    <Play size={13} fill="currentColor" /> Run query
                  </button>
                )}
              </div>
            </div>
            <div className={styles.editor}>
              <div className={styles.gutter} ref={gutter} aria-hidden="true">
                {query.split("\n").map((_, index) => index + 1).join("\n")}
              </div>
              <pre aria-hidden="true" ref={highlights}>
                {query.split(tokens).map((part, index) => index % 2 === 0 ? part :
                  <span key={index} className={part.startsWith("'") ? styles.string : part.startsWith("--") ? styles.comment : styles.keyword}>
                    {part}
                  </span>)}
                {"\n"}
              </pre>
              <textarea
                ref={editor}
                aria-label="SQL query"
                aria-keyshortcuts="Control+Enter Meta+Enter"
                value={query}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                wrap="off"
                onChange={e => setQuery(e.target.value)}
                onScroll={e => {
                  const {scrollLeft, scrollTop} = e.currentTarget;
                  highlights.current?.scrollTo(scrollLeft, scrollTop);
                  gutter.current?.scrollTo(0, scrollTop);
                }}
                onKeyDown={e => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && query.trim()) {
                    e.preventDefault();
                    run(query);
                  }
                }}
              />
            </div>
            <div className={styles.hint}>
              <span>{preset?.description ?? "Run one SELECT statement. Use brackets around column names such as [date]."}</span>
              <kbd>Ctrl / ⌘ + Enter</kbd>
            </div>
          </section>
          <section className={styles.panel} id="results" tabIndex={-1} aria-label="Query results" aria-busy={!result}>
            {result && "rows" in result ? <QueryResults rows={result.rows} stale={lastRun !== query} /> : (
              <>
                <div className={styles.bar}><h2><Table2 size={17} />Results</h2></div>
                {result ? <pre role="alert" className={styles.error}>{result.error}</pre> :
                  <p role="status" className={styles.empty}>Running query…</p>}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
