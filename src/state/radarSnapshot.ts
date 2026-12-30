import type { RadarSummary } from "../models/dashboard";

export type RadarSnapshot = {
  readonly summary: RadarSummary | null;
  readonly status: "idle" | "loading" | "ready" | "failed";
};

// Session-only snapshot. No extra scan or persistent storage on the dashboard.
let snapshot: RadarSnapshot = { summary: null, status: "idle" };
let generation = 0;
const listeners = new Set<() => void>();

function publish(value: RadarSnapshot) {
  snapshot = value;
  listeners.forEach((listener) => listener());
}
export function subscribeRadar(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function getRadarSnapshot(): RadarSnapshot { return snapshot; }
export function beginRadarScan(): number {
  const id = ++generation;
  publish({ summary: snapshot.summary, status: "loading" });
  return id;
}
export function finishRadarScan(id: number, summary: RadarSummary | null) {
  if (id !== generation) return;
  publish(summary ? { summary, status: "ready" } : { summary: snapshot.summary, status: "failed" });
}
