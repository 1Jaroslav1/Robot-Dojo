import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./config";

/** Route param → Locale (404 for anything else; generateStaticParams only emits valid locales). */
export function resolveLocale(value: string): Locale {
  if (!isLocale(value)) notFound();
  return value;
}
