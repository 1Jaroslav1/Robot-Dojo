/** Locale-aware formatting through Intl (numbers, units, percents, relative days). Default locale: English. */
type Loc = string;

const unit = (locale: Loc, u: "minute" | "hour", n: number) => new Intl.NumberFormat(locale, { style: "unit", unit: u, unitDisplay: "short", maximumFractionDigits: 1 }).format(n);

export function formatMinutes(min: number, locale: Loc = "en"): string {
  if (min < 60) return unit(locale, "minute", min);
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${unit(locale, "hour", h)} ${unit(locale, "minute", m)}` : unit(locale, "hour", h);
}

/** "≈12 h" / "≈12 godz." */
export function formatHours(h: number, locale: Loc = "en"): string {
  return unit(locale, "hour", h);
}

export function formatPercent(x: number, locale: Loc = "en"): string {
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(x);
}

export function formatNumber(x: number, locale: Loc = "en", maximumFractionDigits = 4): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits }).format(x);
}

/** "in 3 days" / "za 3 dni" */
export function formatInDays(days: number, locale: Loc = "en"): string {
  return new Intl.RelativeTimeFormat(locale, { numeric: "always" }).format(days, "day");
}

/** Timer: mm:ss or h:mm:ss (digits are the same in every supported locale). */
export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(ss)}` : `${pad(m)}:${pad(ss)}`;
}

/** "2 h 30 min" style for the retry lock (hours + minutes). */
export function formatLongDuration(ms: number, locale: Loc = "en"): string {
  const totalMin = Math.max(1, Math.ceil(ms / 60_000));
  return formatMinutes(totalMin, locale);
}
