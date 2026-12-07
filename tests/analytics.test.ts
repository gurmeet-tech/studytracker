import { describe, expect, it } from "vitest";
import {
  activeDaySpan,
  clampPercent,
  consistency,
  dailyStats,
  lastSevenDayTrend,
  minutesOnDay,
  questionsOnDay,
  recentDailyStats,
  studyStreak,
  subjectBreakdown,
  syllabusStats,
  targetProgress,
  taskStats,
  totalStudyMinutes,
  totalsForRange,
} from "@/lib/analytics";
import type { Chapter, StudySession, Subject, Task } from "@/lib/types";

function session(dateKey: string, minutes: number, questions = 0, subjectId = "s1"): StudySession {
  return {
    id: `${dateKey}-${subjectId}-${minutes}-${questions}-${Math.random()}`,
    subjectId,
    chapterId: null,
    startedAt: `${dateKey}T10:00:00.000Z`,
    endedAt: `${dateKey}T11:00:00.000Z`,
    durationMs: minutes * 60_000,
    dateKey,
    questionsSolved: questions,
    notes: "",
    createdAt: `${dateKey}T11:00:00.000Z`,
  };
}

function subject(overrides: Partial<Subject> = {}): Subject {
  return {
    id: "s1",
    name: "Mathematics",
    color: "#3b82f6",
    order: 0,
    targetMinutes: 120,
    targetQuestions: 45,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function chapter(name: string, status: Chapter["status"], progress: number, subjectId = "s1"): Chapter {
  return {
    id: name,
    subjectId,
    name,
    status,
    progress,
    notes: "",
    order: 0,
    completedAt: status === "completed" ? "2026-01-08T10:00:00.000Z" : null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function task(dueDate: string, status: Task["status"], priority: Task["priority"] = "medium"): Task {
  return {
    id: `${dueDate}-${status}-${priority}`,
    title: "A task",
    subjectId: null,
    chapterId: null,
    dueDate,
    priority,
    status,
    kind: "custom",
    notes: "",
    source: "manual",
    dedupeKey: `${dueDate}-${status}-${priority}`,
    completedAt: status === "completed" ? "2026-01-08T10:00:00.000Z" : null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("session aggregates", () => {
  const sessions = [
    session("2026-01-08", 60, 10),
    session("2026-01-09", 30, 5),
    session("2026-01-10", 90, 20, "s2"),
  ];

  it("sums minutes and questions for a single day", () => {
    expect(minutesOnDay(sessions, "2026-01-08")).toBe(60);
    expect(questionsOnDay(sessions, "2026-01-09")).toBe(5);
    expect(minutesOnDay(sessions, "2026-01-07")).toBe(0);
  });

  it("sums an inclusive range", () => {
    expect(totalsForRange(sessions, "2026-01-08", "2026-01-09")).toEqual({
      minutes: 90,
      questions: 15,
      sessions: 2,
    });
    expect(totalsForRange(sessions, "2026-01-11", "2026-01-12")).toEqual({
      minutes: 0,
      questions: 0,
      sessions: 0,
    });
  });

  it("fills empty days with honest zeros", () => {
    const stats = dailyStats(sessions, "2026-01-07", "2026-01-09");
    expect(stats.map((day) => day.key)).toEqual(["2026-01-07", "2026-01-08", "2026-01-09"]);
    expect(stats[0].minutes).toBe(0);
    expect(stats[1].minutes).toBe(60);
    expect(stats[2].sessions).toBe(1);
    expect(recentDailyStats(sessions, "2026-01-10", 3)).toHaveLength(3);
  });

  it("totals all study minutes", () => {
    expect(totalStudyMinutes(sessions)).toBe(180);
    expect(activeDaySpan(sessions, "2026-01-10")).toBe(3);
    expect(activeDaySpan([], "2026-01-10")).toBe(1);
  });
});

describe("streaks", () => {
  const sessions = [
    session("2026-01-06", 10),
    session("2026-01-08", 10),
    session("2026-01-09", 10),
    session("2026-01-10", 10),
  ];

  it("keeps a streak alive when today is not studied yet", () => {
    const streak = studyStreak(sessions, "2026-01-11");
    // Jan 10, 9 and 8 are consecutive; Jan 6 is separated by the missing Jan 7.
    expect(streak.current).toBe(3);
    expect(streak.best).toBe(3);
    expect(streak.lastStudyDate).toBe("2026-01-10");
  });

  it("counts today when studied", () => {
    expect(studyStreak(sessions, "2026-01-10").current).toBe(3);
  });

  it("breaks when the last study day is older than yesterday", () => {
    expect(studyStreak(sessions, "2026-01-12").current).toBe(0);
  });

  it("handles no study at all", () => {
    expect(studyStreak([], "2026-01-10")).toEqual({ current: 0, best: 0, lastStudyDate: null });
  });

  it("ignores sub-minute sessions for streak eligibility", () => {
    const tiny = [{ ...session("2026-01-10", 1), durationMs: 500 }];
    expect(studyStreak(tiny, "2026-01-10").current).toBe(0);
  });
});

describe("task and syllabus stats", () => {
  it("computes overdue, due-today and completion rate", () => {
    const tasks = [
      task("2026-01-08", "pending", "high"),
      task("2026-01-10", "pending", "low"),
      task("2026-01-10", "completed"),
    ];
    expect(taskStats(tasks, "2026-01-10")).toEqual({
      total: 3,
      completed: 1,
      pending: 2,
      overdue: 1,
      dueToday: 1,
      completionRate: 33,
    });
    expect(taskStats([], "2026-01-10").completionRate).toBe(0);
  });

  it("averages chapter progress and counts statuses", () => {
    const chapters = [
      chapter("A", "completed", 100),
      chapter("B", "in_progress", 50),
      chapter("C", "not_started", 0),
    ];
    expect(syllabusStats(chapters)).toEqual({
      total: 3,
      completed: 1,
      inProgress: 1,
      notStarted: 1,
      progress: 50,
    });
    expect(syllabusStats([])).toEqual({
      total: 0,
      completed: 0,
      inProgress: 0,
      notStarted: 0,
      progress: 0,
    });
  });
});

describe("targets and breakdowns", () => {
  it("clamps percentages defensively", () => {
    expect(clampPercent(30, 60)).toBe(50);
    expect(clampPercent(120, 60)).toBe(100);
    expect(clampPercent(10, 0)).toBe(0);
    expect(clampPercent(Number.NaN, 10)).toBe(0);
  });

  it("computes overall and per-subject progress for a day", () => {
    const subjects = [
      subject(),
      subject({ id: "s2", name: "Physics", color: "#ef4444", targetMinutes: 60, targetQuestions: null }),
    ];
    const sessions = [session("2026-01-10", 60, 45, "s1"), session("2026-01-10", 30, 0, "s2")];
    const progress = targetProgress(
      sessions,
      subjects,
      { totalMinutes: 120, questionsTotal: 45 },
      "2026-01-10",
    );
    expect(progress.minutes).toBe(90);
    expect(progress.minutesPercent).toBe(75);
    expect(progress.questionsPercent).toBe(100);
    expect(progress.achieved).toBe(false);
    expect(progress.subjectTargets).toHaveLength(2);
    expect(progress.subjectTargets[0]).toMatchObject({ minutes: 60, percent: 50, questions: 45 });
    expect(progress.subjectTargets[1]).toMatchObject({ minutes: 30, percent: 50 });
  });

  it("marks a day achieved only when every target is met", () => {
    const sessions = [session("2026-01-10", 360, 45, "s1")];
    expect(
      targetProgress(
        sessions,
        [subject()],
        { totalMinutes: 360, questionsTotal: 45 },
        "2026-01-10",
      ).achieved,
    ).toBe(true);
    expect(
      targetProgress(sessions, [subject()], { totalMinutes: 360, questionsTotal: 50 }, "2026-01-10")
        .achieved,
    ).toBe(false);
  });

  it("summarisest per-subject sessions and chapters", () => {
    const subjects = [subject(), subject({ id: "s2", name: "Physics" })];
    const chapters = [chapter("A", "completed", 100), chapter("B", "not_started", 0), chapter("C", "not_started", 0, "s2")];
    const sessions = [session("2026-01-10", 30, 4, "s1"), session("2026-01-09", 60, 0, "s2")];
    const breakdown = subjectBreakdown(subjects, chapters, sessions);
    expect(breakdown[0]).toMatchObject({ minutes: 30, questions: 4, chapters: 2, completedChapters: 1, progress: 50 });
    expect(breakdown[1]).toMatchObject({ minutes: 60, questions: 0, chapters: 1, progress: 0 });
  });
});

describe("trend and consistency", () => {
  it("compares the last 7 days with the previous 7", () => {
    const sessions = [session("2026-01-10", 120), session("2026-01-02", 60)];
    const trend = lastSevenDayTrend(sessions, "2026-01-10");
    expect(trend.thisWeekMinutes).toBe(120);
    expect(trend.lastWeekMinutes).toBe(60);
    expect(trend.changePercent).toBe(100);
    expect(trend.direction).toBe("up");
  });

  it("reports a new week instead of dividing by zero", () => {
    expect(lastSevenDayTrend([session("2026-01-10", 30)], "2026-01-10")).toMatchObject({
      changePercent: null,
      direction: "new",
    });
    expect(lastSevenDayTrend([], "2026-01-10")).toMatchObject({
      changePercent: null,
      direction: "flat",
    });
  });

  it("calculates consistency over an inclusive range", () => {
    const sessions = [session("2026-01-01", 10), session("2026-01-03", 10), session("2026-01-05", 10)];
    expect(consistency(sessions, "2026-01-01", "2026-01-05")).toEqual({
      daysStudied: 3,
      days: 5,
      rate: 60,
    });
  });
});
