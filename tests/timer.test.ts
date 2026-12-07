import { describe, expect, it } from "vitest";
import {
  createTimer,
  elapsedMs,
  parseStoredTimer,
  pauseTimer,
  restartTimer,
  resumeTimer,
  stopTimer,
} from "@/lib/timer";
import type { TimerDraft } from "@/lib/types";

const START = new Date("2026-01-05T09:00:00.000Z").getTime();

function timer(overrides: Partial<TimerDraft> = {}): TimerDraft {
  return { ...createTimer({ subjectId: "s1", chapterId: null, dateKey: "2026-01-05", now: START }), ...overrides };
}

describe("timer state machine", () => {
  it("derives elapsed time from wall-clock timestamps", () => {
    const draft = timer();
    expect(elapsedMs(draft, START)).toBe(0);
    expect(elapsedMs(draft, START + 65_500)).toBe(65_500);
  });

  it("does not drift when the clock moves backwards", () => {
    const draft = timer();
    expect(elapsedMs(draft, START - 10_000)).toBe(0);
  });

  it("banks time on pause and resumes without losing it", () => {
    const paused = pauseTimer(timer(), START + 30_000);
    expect(paused.status).toBe("paused");
    expect(paused.accumulatedMs).toBe(30_000);
    expect(elapsedMs(paused, START + 90_000)).toBe(30_000);

    const resumed = resumeTimer(paused, START + 90_000);
    expect(resumed.status).toBe("running");
    expect(resumed.runningSince).toBe(START + 90_000);
    expect(elapsedMs(resumed, START + 100_000)).toBe(40_000);
  });

  it("ignores pause/resume when already in that state", () => {
    const draft = timer();
    expect(pauseTimer(pauseTimer(draft, START + 1_000), START + 2_000).accumulatedMs).toBe(1_000);
    const paused = pauseTimer(draft, START + 1_000);
    expect(resumeTimer(resumeTimer(paused, START + 3_000), START + 4_000).runningSince).toBe(START + 3_000);
  });

  it("creates a session on stop and keeps the stopped duration banked", () => {
    const result = stopTimer(timer(), START + 90_000);
    expect(result.session).not.toBeNull();
    expect(result.timer.status).toBe("paused");
    // Keeping the duration makes a failed save retryable and "keep paused" honest.
    expect(result.timer.accumulatedMs).toBe(90_000);
    expect(result.session?.durationMs).toBe(90_000);
    expect(result.session?.startedAt).toBe(new Date(START).toISOString());
    expect(result.session?.endedAt).toBe(new Date(START + 90_000).toISOString());
  });

  it("refuses sessions shorter than the minimum", () => {
    const result = stopTimer(timer(), START + 500);
    expect(result.session).toBeNull();
    if (!result.session) expect(result.reason).toMatch(/too short/i);
    expect(result.timer.status).toBe("paused");
  });

  it("restarts a session from zero", () => {
    const restarted = restartTimer(timer({ accumulatedMs: 50_000 }), START + 200_000);
    expect(restarted.startedAt).toBe(START + 200_000);
    expect(restarted.accumulatedMs).toBe(0);
    expect(elapsedMs(restarted, START + 200_000)).toBe(0);
  });
});

describe("timer persistence parsing", () => {
  it("accepts a running draft", () => {
    const parsed = parseStoredTimer({
      subjectId: "s1",
      chapterId: "c1",
      startedAt: START,
      accumulatedMs: 0,
      runningSince: START,
      status: "running",
      dateKey: "2026-01-05",
    });
    expect(parsed?.subjectId).toBe("s1");
    expect(parsed?.chapterId).toBe("c1");
  });

  it("accepts a paused draft", () => {
    expect(
      parseStoredTimer({
        subjectId: "s1",
        chapterId: null,
        startedAt: START,
        accumulatedMs: 5_000,
        runningSince: null,
        status: "paused",
        dateKey: "2026-01-05",
      })?.accumulatedMs,
    ).toBe(5_000);
  });

  it.each([
    null,
    {},
    { subjectId: "" },
    { subjectId: "s1", chapterId: null, startedAt: START, accumulatedMs: -1, runningSince: null, status: "paused", dateKey: "2026-01-05" },
    { subjectId: "s1", chapterId: null, startedAt: START, accumulatedMs: 0, runningSince: null, status: "running", dateKey: "2026-01-05" },
    { subjectId: "s1", chapterId: null, startedAt: START, accumulatedMs: 0, runningSince: START, status: "paused", dateKey: "2026-01-05" },
    { subjectId: "s1", chapterId: null, startedAt: START, accumulatedMs: 0, runningSince: START, status: "paused", dateKey: "bad" },
  ])("rejects malformed draft %#", (raw) => {
    expect(parseStoredTimer(raw)).toBeNull();
  });
});
