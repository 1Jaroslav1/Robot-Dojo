"use client";
import Link from "next/link";
import { useT } from "@/shared/i18n";
import { useRoutes } from "@/shared/config/use-routes";

export default function NotFound() {
  const t = useT("common");
  const routes = useRoutes();
  return (
    <div className="space-y-3 py-16 text-center">
      <h1 className="text-2xl font-bold">{t("notFound.title")}</h1>
      <Link href={routes.home()} className="text-primary underline">
        {t("notFound.home")}
      </Link>
    </div>
  );
}
