"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { OutputEmitter } from "./output-emitter";

/**
 * Publisher for LabProps.onOutput: `emit(name, value)` / `emitAll({...})` deduplicated and limited to
 * 10 Hz per lab (trailing value always delivered). Safe to call from render effects or sim loops; the
 * callback identity may change every render.
 */
export function useLabOutputs(onOutput: ((name: string, value: number) => void) | undefined, intervalMs = 100): OutputEmitter {
  const sink = useRef(onOutput);
  useLayoutEffect(() => {
    sink.current = onOutput;
  });
  const [emitter] = useState(() => new OutputEmitter(sink, intervalMs));
  useEffect(() => () => emitter.dispose(), [emitter]);
  return emitter;
}
