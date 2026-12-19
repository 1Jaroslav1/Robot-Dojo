import Link from "next/link";
import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { getContent } from "@/shared/content/server/load";
import { routesFor } from "@/shared/config/routes";
import { Card } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { labRegistry } from "@/widgets/labs";
import { LabHost } from "@/widgets/lab-host";
import type { WidgetId } from "@/shared/lab/contract";

/** Topic/module id → "T1.1" / "M1" label for the "used in" line. */
function usedInLabels(locale: Locale, ids: string[]): string {
  const c = getContent(locale);
  const label = new Map<string, string>();
  for (const s of c.subjects)
    for (const { module: m, topics } of s.modules) {
      label.set(m.id, `M${m.number}`);
      for (const t of topics) label.set(t.id, t.code);
    }
  return ids.map((id) => label.get(id) ?? id).join(", ");
}

export function PlaygroundView({ locale }: { locale: Locale }) {
  const { labs } = getContent(locale);
  const routes = routesFor(locale);
  const t = getT(locale, "playground");
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro", { features: labs.shared_features.join("; ") })}</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="lab-list">
        {labs.labs.map((lab) => {
          const def = labRegistry[lab.id as WidgetId];
          return (
            <li key={lab.id}>
              <Link href={routes.lab(lab.id)} className="block h-full">
                <Card className="h-full space-y-2 transition-colors hover:border-primary">
                  <h2 className="text-lg font-semibold">{lab.title}</h2>
                  <p className="text-sm text-muted-foreground">{lab.description}</p>
                  {def && (
                    <div className="flex flex-wrap gap-1">
                      {def.modes.map((m) => (
                        <Badge key={m}>{m}</Badge>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">{t("usedIn", { list: usedInLabels(locale, lab.used_in) })}</p>
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function LabView({ locale, labId }: { locale: Locale; labId: string }) {
  const lab = getContent(locale).labs.labs.find((l) => l.id === labId)!;
  const routes = routesFor(locale);
  const t = getT(locale, "playground");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <nav aria-label={getT(locale, "common")("breadcrumb")} className="text-sm text-muted-foreground">
          <Link href={routes.playground()} className="hover:underline">
            {t("title")}
          </Link>
        </nav>
        <h1 className="text-3xl font-bold tracking-tight">{lab.title}</h1>
        <p className="text-muted-foreground">{lab.description}</p>
      </header>
      <LabHost id={lab.id as WidgetId} params={{}} variant="playground" />
    </div>
  );
}
