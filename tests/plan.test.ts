import { describe, expect, it } from "vitest";
import {
  buildDailySchedule,
  buildPlan,
  makeDedupeKey,
  totalPlannedMinutes,
  type PlanInput,
} from "@/lib/plan";
import type { Chapter, Exam, Subject } from "@/lib/types";

const TODAY = "2026-01-10";

function subject(id: string, order: number, targetMinutes: number, targetQuestions: number | null = null): Subject {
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

function exam(id: string, subjectId: string | null, date: string): Exam {
  return {
    id,
    title: id,
    subjectId,
    date,
    startTime: null,
    type: "unit",
    notes: "",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function input(overrides: Partial<PlanInput> = {}): PlanInput {
  return {
    level: "intermediate",
    subjects: [subject("maths", 0, 120, 45)],
    chapters: [chapter("algebra", "maths", "not_started")],
    exams: [],
    targets: { totalMinutes: 360, questionsTotal: 45 },
    today: TODAY,
    ...overrides,
  };
}

describe("dedupe keys", () => {
  it("normalises casing, punctuation and whitespace", () => {
    const a = makeDedupeKey({ title: "  Solve  5 Maths questions! ", subjectId: "s1", dueDate: TODAY });
    const b = makeDedupeKey({ title: "solve 5 maths questions", subjectId: "s1", dueDate: TODAY });
    expect(a).toBe(b);
    expect(a).toBe("s1|2026-01-10|solve-5-maths-questions");
  });

  it("uses a general namespace when no subject is set", () => {
    expect(makeDedupeKey({ title: "Revise", dueDate: TODAY })).toBe("general|2026-01-10|revise");
  });
});

describe("plan generation", () => {
  it("prioritises exams within 14 days", () => {
    const plan = buildPlan(
      input({ exams: [exam("Midterm", "maths", "2026-01-12"), exam("Late", "maths", "2026-03-01")] }),
    );
    expect(plan[0].title).toBe("Practice paper for Midterm");
    expect(plan[0].dueDate).toBe(TODAY);
    expect(plan[0].kind).toBe("practice");
    expect(plan.some((item) => item.title.includes("Late"))).toBe(false);
  });

  it("suggests the next unfinished chapter per subject", () => {
    const plan = buildPlan(
      input({
        subjects: [subject("maths", 0, 120, 45), subject("physics", 1, 120)],
        chapters: [
          chapter("done", "maths", "completed", 0, "2026-01-01T10:00:00.000Z"),
          chapter("current", "maths", "in_progress", 1),
          chapter("later", "maths", "not_started", 2),
          chapter("physics-next", "physics", "not_started", 0),
        ],
        targets: { totalMinutes: 240, questionsTotal: 45 },
      }),
    );
    const mathsStudy = plan.find((item) => item.chapterId === "current");
    const physicsStudy = plan.find((item) => item.chapterId === "physics-next");
    expect(mathsStudy).toBeDefined();
    expect(mathsStudy?.kind).toBe("study");
    expect(physicsStudy).toBeDefined();
  });

  it("adds daily question practice for subjects with a question target", () => {
    const plan = buildPlan(input());
    const practice = plan.find((item) => item.title === "Solve 45 maths questions");
    expect(practice).toBeDefined();
    expect(practice?.kind).toBe("practice");
    expect(practice?.estimatedMinutes).toBe(60);
    expect(practice?.priority).toBe("high");
  });

  it("schedules active recall for recently completed chapters", () => {
    const plan = buildPlan(
      input({
        chapters: [chapter("done", "maths", "completed", 0, "2026-01-08T10:00:00.000Z")],
        targets: { totalMinutes: 360, questionsTotal: 0 },
      }),
    );
    const recall = plan.find((item) => item.title === "Self-test: Chapter done");
    expect(recall).toBeDefined();
    expect(recall?.kind).toBe("quiz");
    expect(recall?.dueDate).toBe("2026-01-11");
  });

  it("fills the budget with a revision block when suggestions are light", () => {
    const plan = buildPlan(
      input({
        level: "beginner",
        subjects: [subject("maths", 0, 60)],
        chapters: [chapter("one", "maths", "not_started")],
        targets: { totalMinutes: 480, questionsTotal: 0 },
      }),
    );
    const filler = plan.find((item) => item.title === "Weekly revision block");
    expect(filler).toBeDefined();
    expect(filler?.dueDate).toBe("2026-01-11");
    expect(filler?.estimatedMinutes).toBeGreaterThan(0);
  });

  it("is deterministic and de-duplicated", () => {
    const data = input({
      subjects: [subject("maths", 0, 120, 45), subject("physics", 1, 120)],
      chapters: [
        chapter("m1", "maths", "not_started", 0),
        chapter("p1", "physics", "not_started", 0),
      ],
      exams: [exam("Unit test", "maths", "2026-01-11")],
    });
    const first = buildPlan(data);
    const second = buildPlan(data);
    expect(second).toEqual(first);
    expect(new Set(first.map((item) => item.dedupeKey)).size).toBe(first.length);
  });

  it("respects a custom limit", () => {
    const plan = buildPlan(
      input({
        subjects: [subject("maths", 0, 120, 45), subject("physics", 1, 120, 20)],
        chapters: [
          chapter("m1", "maths", "not_started", 0),
          chapter("p1", "physics", "not_started", 0),
        ],
      }),
      2,
    );
    expect(plan).toHaveLength(2);
  });
});

describe("daily schedule", () => {
  it("scales subject blocks to the total target", () => {
    const blocks = buildDailySchedule(
      { totalMinutes: 360, questionsTotal: 45 },
      [subject("maths", 0, 120), subject("physics", 1, 120), subject("chemistry", 2, 240)],
    );
    expect(blocks.map((block) => block.minutes)).toEqual([90, 90, 180]);
    expect(totalPlannedMinutes(
      blocks.map((block) => ({
        dedupeKey: block.label,
        title: block.label,
        subjectId: block.subjectId,
        chapterId: null,
        dueDate: TODAY,
        priority: "medium",
        kind: "study",
        estimatedMinutes: block.minutes,
        reason: "",
      })),
    )).toBe(360);
  });

  it("falls back to one general block when no subject targets exist", () => {
    const blocks = buildDailySchedule({ totalMinutes: 300, questionsTotal: 0 }, [subject("maths", 0, 0)]);
    expect(blocks).toEqual([
      { label: "Focused study", minutes: 300, kind: "study", subjectId: null },
    ]);
  });
});
