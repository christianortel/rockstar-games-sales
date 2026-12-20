import alasql from "alasql";
import type { sqlLabTables } from "@/lib/data/sql-lab";

type Request = { query: string; tables: typeof sqlLabTables };
type NodeClass = new () => object;
const nodes = alasql.yy as Record<string, NodeClass>;
const functions = new Set([
  "ABS", "CEIL", "CEILING", "COALESCE", "CONCAT", "FLOOR", "IFNULL", "LEN", "LENGTH",
  "LOWER", "MAX", "MIN", "NULLIF", "POWER", "ROUND", "SQRT", "SUBSTR", "SUBSTRING", "TRIM", "UPPER"
]);

// AlaSQL accepts non-SQL extensions. Keep the editor to a single table-reading
// SELECT, including its nested expressions, and disallow output destinations.
function validateSelect(query: string, tables: Request["tables"]) {
  const { statements } = alasql.parse(query) as unknown as { statements: object[] };
  if (statements.length !== 1 || !(statements[0] instanceof nodes.Select)) {
    throw new Error("Run one SELECT statement at a time. This lab is read-only.");
  }
  function visit(node: unknown) {
    if (!node || typeof node !== "object") return;
    if (node instanceof nodes.JavaScript || node instanceof nodes.FromData ||
        node instanceof nodes.VarValue || node instanceof nodes.ParamValue || "into" in node) {
      throw new Error("Use a SELECT query on the tables listed in this lab.");
    }
    if (node instanceof nodes.Table && "tableid" in node &&
        !Object.prototype.hasOwnProperty.call(tables, String(node.tableid))) {
      throw new Error(`Unknown table "${node.tableid}". Choose a table from the schema.`);
    }
    if ("funcid" in node && !functions.has(String(node.funcid).toUpperCase())) {
      throw new Error(`The function ${node.funcid} is unavailable in this lab.`);
    }
    Object.values(node).forEach(visit);
  }
  visit(statements[0]);
}

// A new worker receives an isolated copy on each run. No in-memory changes
// survive a query, and the UI can cancel expensive joins without reloading.
self.onmessage = ({ data: { query, tables } }: MessageEvent<Request>) => {
  try {
    validateSelect(query, tables);
    for (const [name, rows] of Object.entries(tables)) {
      alasql(`CREATE TABLE [${name}]`);
      alasql.tables[name].data = rows;
    }
    const rows = alasql(query);
    if (!Array.isArray(rows) || rows.some(row => !row || typeof row !== "object" || Array.isArray(row))) {
      throw new Error("Select one or more columns to return a table.");
    }
    self.postMessage({ rows });
  } catch (issue) {
    const error = issue instanceof Error ? issue.message : "Check the query and try again.";
    self.postMessage({ error: error.split("\nExpecting ")[0] });
  }
};
