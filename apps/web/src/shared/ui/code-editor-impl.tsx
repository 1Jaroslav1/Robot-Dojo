"use client";
import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView } from "@codemirror/view";
import type { CodeEditorProps } from "./code-editor";

const extensions = [python(), EditorView.lineWrapping];

export default function CodeEditorImpl({ value, onChange, readOnly, label, minHeight = "12rem", dark }: CodeEditorProps & { dark: boolean }) {
  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      readOnly={readOnly}
      editable={!readOnly}
      theme={dark ? oneDark : "light"}
      extensions={extensions}
      minHeight={minHeight}
      aria-label={label}
      basicSetup={{ tabSize: 4, foldGutter: false }}
      indentWithTab={false}
    />
  );
}
