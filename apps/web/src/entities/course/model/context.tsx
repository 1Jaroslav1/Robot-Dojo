"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { CourseIndex, SubjectIndex, TopicIndex, ModuleIndex } from "@/shared/content/types";

const Ctx = createContext<CourseIndex | null>(null);

export function CourseProvider({ index, children }: { index: CourseIndex; children: ReactNode }) {
  return <Ctx.Provider value={index}>{children}</Ctx.Provider>;
}

export function useCourse(): CourseIndex {
  const c = useContext(Ctx);
  if (!c) throw new Error("CourseProvider missing");
  return c;
}

export function findSubject(idx: CourseIndex, id: string): SubjectIndex | undefined {
  return idx.subjects.find((s) => s.id === id);
}
export function findModule(idx: CourseIndex, moduleId: string): ModuleIndex | undefined {
  for (const s of idx.subjects) for (const m of s.modules) if (m.id === moduleId) return m;
}
export function findTopic(idx: CourseIndex, topicId: string): TopicIndex | undefined {
  for (const s of idx.subjects) for (const m of s.modules) for (const t of m.topics) if (t.id === topicId) return t;
}
