import type { ReactNode } from "react";
import type { Locale } from "@/shared/i18n/config";
import { buildCourseIndex } from "@/shared/content/server/course-index";
import { InlineScript } from "@/shared/ui/inline-script";
import { themeInitScript } from "@/features/theme-toggle";
import { Providers } from "./providers";
import "./styles/globals.css";

/** Root layout of every localized page (app/[locale]/layout.tsx): <html lang> follows the URL locale. */
export function RootLayout({ locale, children }: { locale: Locale; children: ReactNode }) {
  const index = buildCourseIndex(locale);
  return (
    <html lang={locale} suppressHydrationWarning className="h-full antialiased">
      <head>
        <InlineScript html={themeInitScript} />
      </head>
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <Providers locale={locale} index={index}>
          {children}
        </Providers>
      </body>
    </html>
  );
}

/** Minimal root layout for the unprefixed redirect pages ("/", old URLs) and the global 404. */
export function BareLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <head>
        <InlineScript html={themeInitScript} />
      </head>
      <body className="flex min-h-full flex-col" suppressHydrationWarning>{children}</body>
    </html>
  );
}
