"use client";

import type { TimerDraft } from "./types";
import { parseStoredTimer } from "./timer";

const KEY = "study-tracker.timer.v1";

export function loadTimerDraft(): TimerDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    return parseStoredTimer(JSON.parse(raw));
  } catch {
    // Corrupted storage must never crash the app — start clean.
    window.localStorage.removeItem(KEY);
    return null;
  }
}

export function saveTimerDraft(timer: TimerDraft | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!timer) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(timer));
  } catch {
    // Quota / privacy mode: the in-memory timer keeps working.
  }
}

export function clearTimerDraft(): void {
  saveTimerDraft(null);
}
