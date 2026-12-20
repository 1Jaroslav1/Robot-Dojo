"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { mainNav } from "@/shared/config/routes";
import { useLocale, useT, withLocale } from "@/shared/i18n";
import { AuthMenu } from "@/features/auth";
import { ThemeToggle } from "@/features/theme-toggle";
import { LanguageSwitcher } from "@/features/switch-locale";
import { openPalette } from "@/shared/lib/palette-events";
import { cn } from "@/shared/lib/cn";
import { Logo } from "@/shared/ui/logo";

export function SiteHeader() {
  const locale = useLocale();
  const t = useT("nav");
  const path = usePathname() ?? `/${locale}/`;
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-card focus:p-2">
        {t("skipToContent")}
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 px-4 sm:flex-nowrap">
        <Link href={withLocale(locale, "/")} className="flex h-14 shrink-0 items-center gap-2 font-bold tracking-tight">
          <Logo className="h-8 w-8 text-foreground" />
          <span className="max-[26rem]:sr-only">Robot Dojo</span>
        </Link>
        <nav aria-label={t("main")} className="order-last flex basis-full items-center gap-1 overflow-x-auto pb-2 sm:order-none sm:flex-1 sm:basis-auto sm:pb-0">
          {mainNav.map((n) => {
            const href = withLocale(locale, n.path);
            const active = path.startsWith(href);
            return (
              <Link
                key={n.key}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn("rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap hover:bg-muted", active ? "font-semibold text-foreground" : "text-muted-foreground")}
              >
                {t(n.key)}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={openPalette}
            className="hidden h-9 items-center gap-2 rounded-md border border-border px-3 text-sm text-muted-foreground hover:bg-muted sm:inline-flex"
            aria-label={t("searchLabel")}
            data-testid="open-palette"
          >
            {t("search")} <kbd className="rounded border border-border px-1 text-xs">Ctrl K</kbd>
          </button>
          <AuthMenu />
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
