/** CSV export for plotted series (RFC 4180 quoting, "." decimal point, empty cell for missing values). */

export interface CsvColumn {
  name: string;
  values: ArrayLike<number | string | null | undefined>;
}

function cell(v: number | string | null | undefined): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** Columns of possibly different length → CSV text with a header row; short columns get empty cells. */
export function toCsv(columns: CsvColumn[]): string {
  if (!columns.length) return "";
  const n = Math.max(...columns.map((c) => c.values.length));
  const lines = [columns.map((c) => cell(c.name)).join(",")];
  for (let i = 0; i < n; i++) lines.push(columns.map((c) => cell(i < c.values.length ? c.values[i] : undefined)).join(","));
  return lines.join("\n") + "\n";
}

/** Same, from a header and row-major data. */
export function rowsToCsv(header: string[], rows: Array<Array<number | string | null | undefined>>): string {
  return [header.map(cell).join(","), ...rows.map((r) => r.map(cell).join(","))].join("\n") + "\n";
}
