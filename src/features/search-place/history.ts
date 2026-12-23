import { z } from "zod";

import { normalize } from "./candidates";
const key = "hometogether.map.recent.v1";
const maxRecent = 5;
const historySchema = z.array(z.string().trim().min(1).max(100));
let memory: string[] = [];
let memoryOnly = false;
export function readRecent() {
  if (!memoryOnly) {
    try {
      const parsed = historySchema.safeParse(JSON.parse(localStorage.getItem(key) ?? "[]"));
      memory = parsed.success ? parsed.data.slice(0, maxRecent) : [];
    } catch {
      memoryOnly = true;
    }
  }
  return memory;
}
export function saveRecent(values: string[]) {
  memory = values.slice(0, maxRecent);
  if (!memoryOnly) {
    try {
      if (memory.length) localStorage.setItem(key, JSON.stringify(memory));
      else localStorage.removeItem(key);
    } catch {
      memoryOnly = true;
    }
  }
  return memory;
}
export function remember(value: string) {
  const term = value.trim();
  if (!term || term.length > 100) return readRecent();
  return saveRecent([term, ...readRecent().filter((item) => normalize(item) !== normalize(term))]);
}
