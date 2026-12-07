/**
 * Study-timer state machine.
 *
 * The timer never counts in the background with setInterval as its source of
 * truth. It records wall-clock timestamps and derives elapsed time from them,
 * so refreshes, tab throttling and browser restarts cannot drift the total.
 */

import type { TimerDraft } from "./types";

export interface StartTimerInput {
  subjectId: string;
  chapterId: string | null;
  dateKey: string;
  now: number;
}

export interface StoppedTimer {
  startedAt: string;
  endedAt: string;
  durationMs: number;
  dateKey: string;
}

export function createTimer(input: StartTimerInput): TimerDraft {
  return {
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    startedAt: input.now,
    accumulatedMs: 0,
    runningSince: input.now,
    status: "running",
    dateKey: input.dateKey,
  };
}

/** Elapsed time including the currently running segment. */
export function elapsedMs(timer: TimerDraft, now: number): number {
  const banked = Math.max(0, timer.accumulatedMs);
  if (timer.status !== "running" || timer.runningSince === null) return Math.floor(banked);
  // Guard against clock skew / system clock changes making time go backwards.
  const live = Math.max(0, now - timer.runningSince);
  return Math.floor(banked + live);
}

export function pauseTimer(timer: TimerDraft, now: number): TimerDraft {
  if (timer.status !== "running" || timer.runningSince === null) return timer;
  return {
    ...timer,
    accumulatedMs: elapsedMs(timer, now),
    runningSince: null,
    status: "paused",
  };
}

export function resumeTimer(timer: TimerDraft, now: number): TimerDraft {
  if (timer.status === "running") return timer;
  return {
    ...timer,
    runningSince: now,
    status: "running",
  };
}

/** Restart a timer for the same subject/chapter without keeping old time. */
export function restartTimer(timer: TimerDraft, now: number): TimerDraft {
  return {
    ...timer,
    startedAt: now,
    accumulatedMs: 0,
    runningSince: now,
    status: "running",
  };
}

export function updateTimerSelection(
  timer: TimerDraft,
  selection: { subjectId: string; chapterId: string | null },
): TimerDraft {
  return { ...timer, subjectId: selection.subjectId, chapterId: selection.chapterId };
}

/**
 * Stop the timer and produce a persistable session.
 * `minDurationMs` protects the history from accidental double-clicks.
 */
export function stopTimer(
  timer: TimerDraft,
  now: number,
  minDurationMs = 1000,
): { timer: TimerDraft; session: StoppedTimer } | { timer: TimerDraft; session: null; reason: string } {
  const durationMs = elapsedMs(timer, now);
  // Preserve the stopped duration so a failed save can be retried and
  // "keep paused" does not silently erase the session.
  const cleared: TimerDraft = {
    ...timer,
    accumulatedMs: durationMs,
    runningSince: null,
    status: "paused",
  };
  if (durationMs < minDurationMs) {
    return { timer: cleared, session: null, reason: "Too short to save — study for at least a few seconds." };
  }
  const started = Math.min(timer.startedAt, now);
  return {
    timer: cleared,
    session: {
      startedAt: new Date(started).toISOString(),
      endedAt: new Date(now).toISOString(),
      durationMs,
      dateKey: timer.dateKey,
    },
  };
}

/** Rehydrate a stored draft defensively; returns null when anything is off. */
export function parseStoredTimer(raw: unknown): TimerDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const status = value.status;
  if (status !== "running" && status !== "paused") return null;
  if (typeof value.subjectId !== "string" || value.subjectId.length === 0) return null;
  if (value.chapterId !== null && typeof value.chapterId !== "string") return null;
  if (typeof value.startedAt !== "number" || !Number.isFinite(value.startedAt)) return null;
  if (typeof value.accumulatedMs !== "number" || !Number.isFinite(value.accumulatedMs)) return null;
  if (value.accumulatedMs < 0) return null;
  if (status === "running") {
    if (typeof value.runningSince !== "number" || !Number.isFinite(value.runningSince)) return null;
  } else if (value.runningSince !== null) {
    return null;
  }
  if (typeof value.dateKey !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value.dateKey)) return null;
  return {
    subjectId: value.subjectId,
    chapterId: (value.chapterId as string | null) ?? null,
    startedAt: value.startedAt,
    accumulatedMs: value.accumulatedMs,
    runningSince: (value.runningSince as number | null) ?? null,
    status,
    dateKey: value.dateKey,
  };
}
