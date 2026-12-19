"use client";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCourse } from "@/entities/course";
import { fuzzyFilter } from "@/shared/lib/fuzzy";
import { cn } from "@/shared/lib/cn";
import { OPEN_PALETTE_EVENT } from "@/shared/lib/palette-events";
import { useT } from "@/shared/i18n";

/** Ctrl/Cmd+K jump-to-lesson palette: type to fuzzy-filter, arrows to move, Enter to open, Esc to close. */
export function CommandPalette() {
  const { search } = useCourse();
  const t = useT("search");
  const kind = useCallback((k: string) => t(`kinds.${k}`), [t]);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const listId = useId();

  const results = useMemo(() => fuzzyFilter(search, query, (s) => `${s.title} ${s.subtitle} ${kind(s.kind)}`, 40), [search, query, kind]);

  const show = useCallback(() => {
    restoreRef.current = document.activeElement as HTMLElement | null;
    setQuery("");
    setActive(0);
    setOpen(true);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    restoreRef.current?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) close();
        else show();
      }
    };
    const onOpen = () => show();
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, [open, show, close]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    document.getElementById(`${listId}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  if (!open) return null;

  const go = (i: number) => {
    const r = results[i];
    if (!r) return;
    setOpen(false);
    router.push(r.href);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-label={t("dialogLabel")} className="w-full max-w-xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl" data-testid="command-palette">
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results.length ? `${listId}-opt-${active}` : undefined}
          aria-label={t("inputLabel")}
          placeholder={t("placeholder")}
          className="h-12 w-full border-b border-border bg-transparent px-4 text-base outline-none"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              go(active);
            } else if (e.key === "Escape") {
              e.preventDefault();
              close();
            } else if (e.key === "Tab") {
              e.preventDefault();
            }
          }}
        />
        <ul id={listId} role="listbox" aria-label={t("results")} className="max-h-[50vh] overflow-y-auto p-1">
          {results.length === 0 && <li className="p-4 text-sm text-muted-foreground">{t("noMatches")}</li>}
          {results.map((r, i) => (
            <li
              key={r.href}
              id={`${listId}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className={cn("flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2", i === active && "bg-accent")}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                go(i);
              }}
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{r.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{r.subtitle}</span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{kind(r.kind)}</span>
            </li>
          ))}
        </ul>
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">{t("help")}</p>
      </div>
    </div>
  );
}
