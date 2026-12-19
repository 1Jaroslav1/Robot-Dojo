"use client";
import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useT } from "@/shared/i18n";

export interface GlossaryTableRow {
  id: string;
  en: string;
  pl: string;
  uk: string | null;
  symbol: string | null;
  definition: string;
  topics: { id: string; label: string; href: string }[];
}

const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Searchable glossary table (EN | PL | UK | symbol | definition | topics). Diacritics are ignored when searching. */
export function GlossaryTable({ rows }: { rows: GlossaryTableRow[] }) {
  const t = useT("glossary");
  const locale = useLocale();
  const [q, setQ] = useState("");
  // alphabetical by the term in the reader's language (Polish collation puts "ł" after "l", etc.)
  const sorted = useMemo(() => {
    const coll = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
    const key = (r: GlossaryTableRow) => (locale === "pl" ? r.pl : r.en);
    return [...rows].sort((a, b) => coll.compare(key(a), key(b)));
  }, [rows, locale]);
  const inputId = useId();
  const index = useMemo(() => sorted.map((r) => norm([r.en, r.pl, r.uk ?? "", r.symbol ?? "", r.definition, ...r.topics.map((x) => x.label)].join(" "))), [sorted]);
  const shown = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    return sorted.filter((_, i) => words.every((w) => index[i].includes(w)));
  }, [sorted, index, q]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label htmlFor={inputId} className="flex flex-col text-sm">
          {t("search")}
          <input
            id={inputId}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("placeholder")}
            className="mt-1 h-9 w-72 rounded-md border border-border bg-background px-2"
            data-testid="glossary-search"
          />
        </label>
        <p className="text-sm text-muted-foreground" role="status">
          {t("count", { count: shown.length })}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[56rem] text-left text-sm" data-testid="glossary-table">
          <thead className="text-muted-foreground">
            <tr>
              <th scope="col" className="py-1 pr-3 font-medium">
                <abbr title="English">EN</abbr>
              </th>
              <th scope="col" className="py-1 pr-3 font-medium">
                <abbr title="Polski">PL</abbr>
              </th>
              <th scope="col" className="py-1 pr-3 font-medium">
                <abbr title="Українська">UK</abbr>
              </th>
              <th scope="col" className="py-1 pr-3 font-medium">
                {t("symbol")}
              </th>
              <th scope="col" className="py-1 pr-3 font-medium">
                {t("definition")}
              </th>
              <th scope="col" className="py-1 font-medium">
                {t("topics")}
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} id={`term-${r.id}`} className="border-t border-border align-top" data-term={r.id}>
                <td className="py-2 pr-3 font-medium" lang="en">
                  {r.en}
                </td>
                <td className="py-2 pr-3" lang="pl">
                  {r.pl}
                </td>
                <td className="py-2 pr-3" lang="uk">
                  {r.uk ?? "—"}
                </td>
                <td className="py-2 pr-3 font-mono">{r.symbol ?? ""}</td>
                <td className="min-w-[16rem] py-2 pr-3">{r.definition}</td>
                <td className="min-w-[14rem] py-2">
                  <ul className="space-y-0.5">
                    {r.topics.map((tp) => (
                      <li key={tp.id}>
                        <Link className="text-primary underline" href={tp.href}>
                          {tp.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="py-4 text-sm text-muted-foreground">{t("noMatches")}</p>}
      </div>
    </div>
  );
}
