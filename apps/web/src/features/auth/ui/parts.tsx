"use client";
import { useState } from "react";

export const linkClass = "text-sm text-primary underline underline-offset-2 disabled:opacity-50";

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-4 shrink-0">
      <path className="fill-google-red" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path className="fill-google-blue" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path className="fill-google-yellow" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path className="fill-google-green" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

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
