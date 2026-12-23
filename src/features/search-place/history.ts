import { z } from "zod";

import { normalize } from "./candidates";
const key = "hometogether.map.recent.v1";
const historySchema = z.array(z.string().trim().min(1).max(100));
let memory: string[] = [];
let memoryOnly = false;
export function readRecent() {
  if (!memoryOnly) {
    try {
      const parsed = historySchema.safeParse(JSON.parse(localStorage.getItem(key) ?? "[]"));
      memory = parsed.success ? parsed.data : [];
    } catch {
      memoryOnly = true;
    }
  }
  return memory;
}
export function saveRecent(values: string[]) {
  memory = values;
  if (!memoryOnly) {
    try {
      if (values.length) localStorage.setItem(key, JSON.stringify(values));
      else localStorage.removeItem(key);
    } catch {
      memoryOnly = true;
    }
  }
  return values;
}
export function remember(value: string) {
  const term = value.trim();
  return saveRecent([term, ...readRecent().filter((item) => normalize(item) !== normalize(term))]);
}
