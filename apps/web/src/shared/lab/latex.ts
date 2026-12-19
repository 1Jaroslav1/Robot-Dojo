/** Number and matrix formatting for readouts and KaTeX ("show the math"). */

/** Fixed precision, no "-0", "∞"/"NaN" spelled for KaTeX-safe output. */
export function fmt(v: number, precision = 3): string {
  if (Number.isNaN(v)) return "\\text{NaN}";
  if (!Number.isFinite(v)) return v > 0 ? "\\infty" : "-\\infty";
  const abs = Math.abs(v);
  const s = abs !== 0 && (abs >= 1e5 || abs < Math.pow(10, -precision)) ? v.toExponential(Math.max(0, precision - 1)) : v.toFixed(precision);
  const clean = /^-0\.?0*$/.test(s) ? s.slice(1) : s;
  return clean.replace(/e([+-]\d+)$/, (_, e: string) => `\\mathrm{e}{${Number(e)}}`);
}

/** Plain-text number for readouts and aria labels. */
export function fmtPlain(v: number, precision = 3): string {
  if (Number.isNaN(v)) return "NaN";
  if (!Number.isFinite(v)) return v > 0 ? "∞" : "−∞";
  const s = v.toFixed(precision);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s;
}

/** LaTeX bmatrix for a matrix (rows) or a column vector (flat array). */
export function matrixToLatex(M: ArrayLike<number>[] | ArrayLike<number>, precision = 3): string {
  const rows: ArrayLike<number>[] = typeof (M as ArrayLike<number>[])[0] === "number" ? Array.from(M as ArrayLike<number>, (v) => [v]) : (M as ArrayLike<number>[]);
  const body = rows.map((r) => Array.from(r, (v) => fmt(v, precision)).join(" & ")).join(" \\\\ ");
  return `\\begin{bmatrix} ${body} \\end{bmatrix}`;
}

/** Plain-text rendering (screen readers, CSV-like). */
export function matrixToText(M: ArrayLike<number>[], precision = 3): string {
  return M.map((r) => Array.from(r, (v) => fmtPlain(v, precision)).join(", ")).join("; ");
}

const nfCache = new Map<string, Intl.NumberFormat>();
/**
 * Locale-aware fixed-precision number for UI text (readouts, slider boxes, labels): "1,234" in Polish,
 * "1.234" in English. Not for CSV or LaTeX (use fmtPlain / fmt there).
 */
export function fmtLocale(v: number, precision = 3, locale = "en"): string {
  if (Number.isNaN(v)) return "NaN";
  if (!Number.isFinite(v)) return v > 0 ? "∞" : "−∞";
  const key = `${locale}:${precision}`;
  let nf = nfCache.get(key);
  if (!nf) {
    nf = new Intl.NumberFormat(locale, { minimumFractionDigits: precision, maximumFractionDigits: precision, useGrouping: false });
    nfCache.set(key, nf);
  }
  const s = nf.format(v);
  return /^[-−]0([.,]0*)?$/.test(s) ? s.slice(1) : s;
}

export const DEG = 180 / Math.PI;
export const RAD = Math.PI / 180;
