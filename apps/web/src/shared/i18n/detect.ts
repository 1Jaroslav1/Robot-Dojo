/**
 * Locale choice and locale-prefixed paths (pure; safe in server, client and inline scripts).
 * Every page lives under /<locale>/…; unprefixed URLs redirect on the client (static export, no server).
 */
import { DEFAULT_LOCALE, LOCALES, LOCALE_STORAGE_KEY, isLocale, type Locale } from "./config";

/**
 * Self-contained (no outer references) so it can be inlined into the redirect script with `toString()`.
 * Order: saved choice → first browser language with a supported primary tag (pl-PL → pl) → fallback.
 */
function chooseLocaleImpl(saved: unknown, languages: readonly string[], locales: readonly string[], fallback: string): string {
  if (typeof saved === "string" && locales.indexOf(saved) >= 0) return saved;
  for (let i = 0; i < languages.length; i++) {
    const tag = String(languages[i] || "").toLowerCase().split("-")[0];
    if (locales.indexOf(tag) >= 0) return tag;
  }
  return fallback;
}

export function chooseLocale(saved: string | null | undefined, languages: readonly string[] = []): Locale {
  return chooseLocaleImpl(saved, languages, LOCALES, DEFAULT_LOCALE) as Locale;
}

/** "/pl/learn/x/" → "pl"; "/learn/x/" → null */
export function localeFromPath(pathname: string): Locale | null {
  const seg = pathname.split("/")[1];
  return isLocale(seg) ? seg : null;
}

/** "/pl/learn/x/" → "/learn/x/"; "/pl" → "/"; unprefixed paths unchanged */
export function stripLocale(pathname: string): string {
  const loc = localeFromPath(pathname);
  if (!loc) return pathname || "/";
  const rest = pathname.slice(loc.length + 1);
  return rest.startsWith("/") ? rest : `/${rest}`;
}

/** "/learn/x" → "/pl/learn/x"; "/" → "/pl/" */
export function withLocale(locale: Locale, path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return p === "/" ? `/${locale}/` : `/${locale}${p}`;
}

/** Same page in another locale (keeps the rest of the path). */
export function switchLocalePath(pathname: string, to: Locale): string {
  return withLocale(to, stripLocale(pathname));
}

/**
 * Inline script for unprefixed URLs ("/", "/curriculum/", old links): picks the locale and replaces the
 * location with /<locale><path><search><hash>. Runs before paint; <noscript> pages list the links instead.
 */
export const redirectScript = `(function(){try{var s=null;try{s=localStorage.getItem(${JSON.stringify(LOCALE_STORAGE_KEY)})}catch(e){}var n=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||""];var l=(${chooseLocaleImpl.toString()})(s,n,${JSON.stringify(LOCALES)},${JSON.stringify(DEFAULT_LOCALE)});var p=location.pathname||"/";if(p.charAt(0)!=="/")p="/"+p;location.replace("/"+l+(p==="/"?"/":p)+location.search+location.hash)}catch(e){}})();`;

/** Remember an explicit choice (language switcher). */
export function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    /* storage disabled: the URL still carries the locale */
  }
}
