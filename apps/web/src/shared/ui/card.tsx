import type { HTMLAttributes } from "react";
import { cn } from "@/shared/lib/cn";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-xl border border-border bg-card p-5", className)} {...rest} />;
}

export function Section({ title, id, children, className }: { title: string; id?: string; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id ? `${id}-h` : undefined} id={id} className={cn("scroll-mt-20", className)}>
      <h2 id={id ? `${id}-h` : undefined} className="mb-3 text-xl font-semibold tracking-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}
