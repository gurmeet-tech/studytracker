import { describe, expect, it } from "vitest";
import {
  buildQuickPrepPlan,
  type QuickPrepFocus,
  type QuickPrepInput,
} from "@/lib/quick-prep";
import type { Chapter, Subject } from "@/lib/types";

const TODAY = "2026-01-10";

function subject(
  id: string,
  order: number,
  targetMinutes = 120,
  targetQuestions: number | null = 45,
): Subject {
  return {
    id,
    name: id,
    color: "#3b82f6",
    order,
    targetMinutes,
    targetQuestions,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function chapter(
  id: string,
  subjectId: string,
  status: Chapter["status"],
  order = 0,
  completedAt: string | null = null,
): Chapter {
  return {
    id,
    subjectId,
    name: `Chapter ${id}`,
    status,
    progress: status === "completed" ? 100 : status === "in_progress" ? 40 : 0,
    notes: "",
    order,
    completedAt,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

const ALL_FOCUS: QuickPrepFocus = {
  chapters: true,
  practice: true,
  revision: true,
  mock: true,
};

function input(overrides: Partial<QuickPrepInput> = {}): QuickPrepInput {
  return {
    today: TODAY,
    daysLeft: 10,
    dailyMinutes: 120,
    subjects: [subject("maths", 0)],
    chapters: [chapter("algebra", "maths", "not_started")],
    selectedSubjectIds: ["maths"],
    focus: ALL_FOCUS,
    ...overrides,
  };
}

describe("quick prep plan", () => {
  it("builds a day-by-day plan with a final mock test", () => {
    const plan = buildQuickPrepPlan(
      input({
        subjects: [subject("maths", 0), subject("physics", 1)],
        chapters: [
          chapter("current", "maths", "in_progress", 1),
          chapter("later", "maths", "not_started", 2),
          chapter("mechanics", "physics", "not_started", 0),
        ],
        selectedSubjectIds: ["maths", "physics"],
      }),
    );

    expect(plan.days).toHaveLength(10);
    expect(plan.days[0].date).toBe(TODAY);
    expect(plan.days[9].date).toBe("2026-01-19");
    expect(plan.days[9].tasks.map((task) => task.title)).toEqual([
      "Full mock test: all selected subjects",
    ]);
    expect(plan.scheduledChapters).toBe(3);
    expect(plan.skippedChapters).toBe(0);
    expect(plan.totalTasks).toBeGreaterThanOrEqual(4);
    expect(plan.days.every((day) => day.tasks.length <= 3)).toBe(true);

    const allTasks = plan.days.flatMap((day) => day.tasks);
    expect(allTasks.some((task) => task.title === "Continue Chapter current")).toBe(true);
    expect(allTasks.some((task) => task.title === "Study Chapter mechanics")).toBe(true);
    expect(new Set(allTasks.map((task) => task.key)).size).toBe(allTasks.length);
    expect(plan.totalMinutes).toBeGreaterThan(0);
  });

  it("puts only the mock test on the plan when one day is left", () => {
    const plan = buildQuickPrepPlan(input({ daysLeft: 1 }));

    expect(plan.days).toHaveLength(1);
    expect(plan.days[0].date).toBe(TODAY);
    expect(plan.days[0].tasks).toHaveLength(1);
    expect(plan.days[0].tasks[0].title).toBe("Full mock test: maths");
    expect(plan.totalTasks).toBe(1);
    expect(plan.scheduledChapters).toBe(0);
  });

  it("respects the focus toggles", () => {
    const plan = buildQuickPrepPlan(
      input({
        daysLeft: 5,
        focus: { chapters: false, practice: true, revision: false, mock: false },
        chapters: [chapter("algebra", "maths", "not_started")],
      }),
    );

    const tasks = plan.days.flatMap((day) => day.tasks);
    expect(tasks.length).toBeGreaterThan(0);
    expect(tasks.every((task) => task.kind === "practice")).toBe(true);
    expect(tasks.some((task) => task.chapterId !== null)).toBe(false);
    expect(tasks.some((task) => task.title.startsWith("Full mock test"))).toBe(false);
  });

  it("schedules revision from completed chapters", () => {
    const plan = buildQuickPrepPlan(
      input({
        daysLeft: 12,
        chapters: [
          chapter("done", "maths", "completed", 0, "2026-01-08T10:00:00.000Z"),
          chapter("next", "maths", "not_started", 1),
        ],
      }),
    );

    const revision = plan.days
      .flatMap((day) => day.tasks)
      .find((task) => task.kind === "revision");
    expect(revision).toBeDefined();
    expect(revision?.title).toBe("Active recall: Chapter done");
  });

  it("warns when chapters do not fit and prioritises chapters in short plans", () => {
    const plan = buildQuickPrepPlan(
      input({
        daysLeft: 3,
        dailyMinutes: 60,
        chapters: [
          chapter("one", "maths", "not_started", 0),
          chapter("two", "maths", "not_started", 1),
          chapter("three", "maths", "not_started", 2),
        ],
      }),
    );

    expect(plan.scheduledChapters).toBe(2);
    expect(plan.skippedChapters).toBe(1);
    expect(plan.warnings.some((warning) => warning.includes("did not fit"))).toBe(true);
    expect(
      plan.days
        .flatMap((day) => day.tasks)
        .filter((task) => task.kind === "study"),
    ).toHaveLength(2);
  });

  it("returns a warning when no subject is selected", () => {
    const plan = buildQuickPrepPlan(input({ selectedSubjectIds: [] }));

    expect(plan.days).toEqual([]);
    expect(plan.totalTasks).toBe(0);
    expect(plan.warnings).toEqual(["Choose at least one subject to build a plan."]);
  });

  it("warns when the selected focus produces no tasks", () => {
    const plan = buildQuickPrepPlan(
      input({
        focus: { chapters: false, practice: false, revision: false, mock: false },
      }),
    );

    expect(plan.totalTasks).toBe(0);
    expect(plan.warnings).toContain(
      "Turn on chapters, practice, revision or a mock test to fill the plan.",
    );
  });

  it("is deterministic", () => {
    const data = input({
      subjects: [subject("maths", 0), subject("physics", 1)],
      chapters: [
        chapter("algebra", "maths", "not_started"),
        chapter("mechanics", "physics", "not_started"),
      ],
      selectedSubjectIds: ["maths", "physics"],
    });

    expect(buildQuickPrepPlan(data)).toEqual(buildQuickPrepPlan(data));
  });
});
