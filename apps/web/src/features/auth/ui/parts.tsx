"use client";
import { useState } from "react";

export const linkClass = "text-sm text-primary underline underline-offset-2 disabled:opacity-50";

export function Field({
  label,
  hint,
  value,
  onChange,
  ...input
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  type: "email" | "password";
  autoComplete: string;
  minLength?: number;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <input {...input} required value={value} onChange={(e) => onChange(e.target.value)} className="h-10 rounded-md border border-border bg-card px-3 font-normal" />
      {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Message({ error, info }: { error: string | null; info: string | null }) {
  return (
    <div aria-live="polite" className="text-sm empty:hidden">
      {error && <p className="text-danger">{error}</p>}
      {info && <p className="text-muted-foreground">{info}</p>}
    </div>
  );
}

/** One account request at a time, with its error turned into a message key. */
export function useTask<K extends string>(toKey: (error: unknown) => K | null) {
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<K | null>(null);
  async function run(job: () => Promise<void>) {
    setBusy(true);
    setErrorKey(null);
    try {
      await job();
    } catch (error) {
      setErrorKey(toKey(error));
    } finally {
      setBusy(false);
    }
  }
  return { busy, errorKey, run, clear: () => setErrorKey(null) };
}
