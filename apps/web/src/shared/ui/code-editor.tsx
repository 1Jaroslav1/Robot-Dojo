"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const CodeMirror = dynamic(() => import("./code-editor-impl"), {
  ssr: false,
  loading: () => <div className="h-48 animate-pulse rounded-md border border-border bg-muted" aria-hidden />,
});

function useDark(): boolean {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    const upd = () => setDark(el.classList.contains("dark"));
    upd();
    const mo = new MutationObserver(upd);
    mo.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

export interface CodeEditorProps {
  value: string;
  onChange?: (v: string) => void;
  readOnly?: boolean;
  label: string;
  minHeight?: string;
}

/** Python editor (CodeMirror 6), loaded on the client only. */
export function CodeEditor(props: CodeEditorProps) {
  const dark = useDark();
  return (
    <div className="overflow-hidden rounded-md border border-border text-sm" data-testid="code-editor">
      <CodeMirror {...props} dark={dark} />
    </div>
  );
}
