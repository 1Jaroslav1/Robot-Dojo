"use client";
import { useLocale } from "@/shared/i18n/provider";
import { routesFor, type Routes } from "./routes";

/** Locale-prefixed route builders for client components. */
export function useRoutes(): Routes {
  return routesFor(useLocale());
}
