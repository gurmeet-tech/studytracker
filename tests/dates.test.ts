import { describe, expect, it } from "vitest";
import {
  addDays,
  dateKey,
  daysBetween,
  endOfMonth,
  formatClock,
  formatDuration,
  isValidDateKey,
  lastNDays,
  rangeKeys,
  startOfMonth,
  startOfWeek,
  weekdayIndex,
} from "@/lib/dates";

describe("date keys", () => {
  it("formats local dates with padded parts", () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(dateKey(new Date(2026, 11, 31))).toBe("2026-12-31");
  });

  it("validates real calendar days only", () => {
    expect(isValidDateKey("2026-02-28")).toBe(true);
    expect(isValidDateKey("2024-02-29")).toBe(true);
    expect(isValidDateKey("2025-02-29")).toBe(false);
    expect(isValidDateKey("2026-13-01")).toBe(false);
    expect(isValidDateKey("2026-04-31")).toBe(false);
    expect(isValidDateKey("2026-4-1")).toBe(false);
    expect(isValidDateKey("not-a-date")).toBe(false);
  });

  it("adds days across month, year and leap boundaries", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2025-02-28", 1)).toBe("2025-03-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("counts whole days with a direction", () => {
    expect(daysBetween("2026-01-01", "2026-01-10")).toBe(9);
    expect(daysBetween("2026-01-10", "2026-01-01")).toBe(-9);
    expect(daysBetween("2024-02-28", "2024-03-01")).toBe(2);
  });

  it("builds inclusive ranges", () => {
    expect(rangeKeys("2026-01-01", "2026-01-03")).toEqual([
      "2026-01-01",
      "2026-01-02",
      "2026-01-03",
    ]);
    expect(rangeKeys("2026-01-03", "2026-01-01")).toEqual([]);
    expect(lastNDays("2026-01-03", 3)).toEqual(["2026-01-01", "2026-01-02", "2026-01-03"]);
    expect(lastNDays("2026-01-03", 0)).toEqual([]);
  });

  it("anchors weeks on Monday", () => {
    expect(weekdayIndex("2026-01-05")).toBe(0); // Monday
    expect(weekdayIndex("2026-01-11")).toBe(6); // Sunday
    expect(startOfWeek("2026-01-08")).toBe("2026-01-05");
    expect(startOfWeek("2026-01-11")).toBe("2026-01-05");
  });

  it("computes month boundaries including leap years", () => {
    expect(startOfMonth("2026-12-17")).toBe("2026-12-01");
    expect(endOfMonth("2026-02-10")).toBe("2026-02-28");
    expect(endOfMonth("2024-02-10")).toBe("2024-02-29");
    expect(endOfMonth("2026-12-01")).toBe("2026-12-31");
  });
});

describe("formatting", () => {
  it("formats durations compactly", () => {
    expect(formatDuration(0)).toBe("0m");
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(60)).toBe("1h");
    expect(formatDuration(125)).toBe("2h 5m");
    expect(formatDuration(-20)).toBe("0m");
  });

  it("formats a monotonic clock", () => {
    expect(formatClock(0)).toBe("00:00:00");
    expect(formatClock(1_000)).toBe("00:00:01");
    expect(formatClock(3_661_000)).toBe("01:01:01");
    expect(formatClock(-5_000)).toBe("00:00:00");
  });
});
