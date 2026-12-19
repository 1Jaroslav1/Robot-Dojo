"use client";
import { useSyncExternalStore } from "react";
import { useT } from "@/shared/i18n";

import { THEME_KEY } from "./init-script";
export { THEME_KEY, themeInitScript } from "./init-script";

export function ThemeToggle() {
  const t = useT("common");
  const dark = useSyncExternalStore(
    (cb) => {
      const mo = new MutationObserver(cb);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      return () => mo.disconnect();
    },
    () => document.documentElement.classList.contains("dark"),
    () => null,
  );
  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {}
  };
  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border hover:bg-muted"
      aria-label={dark ? t("theme.toLight") : t("theme.toDark")}
      title={t("theme.toggle")}
    >
      <span aria-hidden>{dark ? "☀" : "☾"}</span>
    </button>
  );
}
