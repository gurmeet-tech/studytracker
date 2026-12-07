import { describe, expect, it } from "vitest";
import { addDays, dateKey } from "@/lib/dates";
import {
  acceptPlan,
  createChapter,
  createCommit,
  createExam,
  createNote,
  createQuizAttempt,
  createQuizQuestion,
  createSession,
  createSubject,
  createTask,
  deleteSubject,
  getPlanSuggestions,
  setupProfile,
  updateChapter,
  updateTask,
} from "@/lib/db/repository";
import { createEmptyDatabase } from "@/lib/db/store";
import type { Database } from "@/lib/types";

const TODAY = dateKey(new Date());

function makeSubject(db: Database, name = "Mathematics") {
  return createSubject(db, {
    name,
    color: "#3b82f6",
    targetMinutes: 120,
    targetQuestions: 45,
  });
}

function makeChapter(db: Database, subjectId: string, name = "Algebra") {
  return createChapter(db, {
    subjectId,
    name,
    status: "not_started",
    progress: 0,
    notes: "",
  });
}

function makeTask(db: Database, subjectId: string | null, chapterId: string | null, title: string) {
  return createTask(db, {
    title,
    subjectId,
    chapterId,
    dueDate: TODAY,
    priority: "medium",
    kind: "study",
    notes: "",
  });
}

function validSession(subjectId: string, dateKeyValue = TODAY) {
  const start = new Date(`${dateKeyValue}T10:00:00`);
  const end = new Date(start.getTime() + 60 * 60_000);
  return {
    subjectId,
    chapterId: null,
    startedAt: start.toISOString(),
    endedAt: end.toISOString(),
    durationMs: 60 * 60_000,
    dateKey: dateKeyValue,
    questionsSolved: 10,
    notes: "",
  };
}

describe("onboarding", () => {
  it("seeds subjects, starter chapters and first tasks once", () => {
    const db = createEmptyDatabase();
    const result = setupProfile(db, {
      name: "Aarav",
      level: "intermediate",
      school: "DPS",
      targetExamDate: null,
      dailyTargets: { totalMinutes: 360, questionsTotal: 45 },
      subjects: [
        {
          name: "Mathematics",
          color: "#3b82f6",
          targetMinutes: 120,
          targetQuestions: 45,
          loadStarterChapters: true,
        },
        {
          name: "Physics",
          color: "#ef4444",
          targetMinutes: 120,
          targetQuestions: 0,
          loadStarterChapters: true,
        },
      ],
    });

    expect(result.profile.setupComplete).toBe(true);
    expect(result.profile.name).toBe("Aarav");
    expect(db.subjects).toHaveLength(2);
    expect(db.chapters.length).toBeGreaterThan(10);
    expect(result.createdTasks).toBeGreaterThan(0);
    expect(db.tasks.every((task) => task.source === "system")).toBe(true);
    expect(db.tasks.every((task) => task.dueDate >= TODAY)).toBe(true);

    const chapterTask = db.tasks.find((task) => task.chapterId);
    expect(chapterTask).toBeDefined();
  });

  it("does not wipe an existing workspace when setup runs again", () => {
    const db = createEmptyDatabase();
    setupProfile(db, {
      name: "Aarav",
      level: "beginner",
      school: "",
      targetExamDate: null,
      dailyTargets: { totalMinutes: 360, questionsTotal: 45 },
      subjects: [
        {
          name: "Mathematics",
          color: "#3b82f6",
          targetMinutes: 120,
          targetQuestions: 45,
          loadStarterChapters: true,
        },
      ],
    });
    const subjectCount = db.subjects.length;
    const chapterCount = db.chapters.length;
    const taskCount = db.tasks.length;

    const result = setupProfile(db, {
      name: "New name",
      level: "advanced",
      school: "New school",
      targetExamDate: "2026-03-01",
      dailyTargets: { totalMinutes: 480, questionsTotal: 60 },
      subjects: [
        {
          name: "Chemistry",
          color: "#22c55e",
          targetMinutes: 120,
          targetQuestions: 0,
          loadStarterChapters: true,
        },
      ],
    });

    expect(result.createdSubjects).toBe(0);
    expect(db.subjects).toHaveLength(subjectCount);
    expect(db.chapters).toHaveLength(chapterCount);
    expect(db.tasks).toHaveLength(taskCount);
    expect(db.profile.name).toBe("New name");
    expect(db.profile.level).toBe("advanced");
    expect(db.profile.dailyTargets.totalMinutes).toBe(480);
  });

  it("rejects duplicate subject names", () => {
    const db = createEmptyDatabase();
    expect(() =>
      setupProfile(db, {
        name: "A",
        level: "beginner",
        school: "",
        targetExamDate: null,
        dailyTargets: { totalMinutes: 360, questionsTotal: 45 },
        subjects: [
          { name: "Maths", color: "#3b82f6", targetMinutes: 60, targetQuestions: 0, loadStarterChapters: false },
          { name: " maths ", color: "#ef4444", targetMinutes: 60, targetQuestions: 0, loadStarterChapters: false },
        ],
      }),
    ).toThrow(/unique/i);
  });
});

describe("tasks", () => {
  it("rejects duplicate pending tasks but allows a different day", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    const chapter = makeChapter(db, subject.id);
    makeTask(db, subject.id, chapter.id, "Revise limits");

    expect(() => makeTask(db, subject.id, chapter.id, "  revise LIMITS  ")).toThrow(/identical pending task/i);
    expect(() => makeTask(db, subject.id, chapter.id, "Revise limits")).toThrow(/identical pending task/i);

    const tomorrow = createTask(db, {
      title: "Revise limits",
      subjectId: subject.id,
      chapterId: chapter.id,
      dueDate: addDays(TODAY, 1),
      priority: "medium",
      kind: "study",
      notes: "",
    });
    expect(tomorrow.dueDate).toBe(addDays(TODAY, 1));
  });

  it("rejects a chapter from a different subject", () => {
    const db = createEmptyDatabase();
    const maths = makeSubject(db, "Mathematics");
    const physics = makeSubject(db, "Physics");
    const chapter = makeChapter(db, maths.id);
    expect(() =>
      createTask(db, {
        title: "Wrong subject",
        subjectId: physics.id,
        chapterId: chapter.id,
        dueDate: TODAY,
        priority: "low",
        kind: "study",
        notes: "",
      }),
    ).toThrow(/does not belong/i);
  });

  it("sets and clears completedAt on status changes", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    const chapter = makeChapter(db, subject.id);
    const task = makeTask(db, subject.id, chapter.id, "Read notes");
    expect(task.completedAt).toBeNull();

    const completed = updateTask(db, task.id, { status: "completed" });
    expect(completed.status).toBe("completed");
    expect(completed.completedAt).not.toBeNull();

    const reopened = updateTask(db, task.id, { status: "pending" });
    expect(reopened.completedAt).toBeNull();
  });
});

describe("chapters", () => {
  it("normalises progress to match status", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);

    const notStarted = makeChapter(db, subject.id, "A");
    expect(notStarted.progress).toBe(0);

    const inProgress = createChapter(db, {
      subjectId: subject.id,
      name: "B",
      status: "in_progress",
      progress: 140,
      notes: "",
    });
    expect(inProgress.progress).toBe(99);
    expect(inProgress.completedAt).toBeNull();

    const completed = createChapter(db, {
      subjectId: subject.id,
      name: "C",
      status: "completed",
      progress: 3,
      notes: "",
    });
    expect(completed.progress).toBe(100);
    expect(completed.completedAt).not.toBeNull();
  });

  it("auto-creates one self-test task when a chapter is completed", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    const chapter = makeChapter(db, subject.id);

    updateChapter(db, chapter.id, { status: "completed" });
    const quizTasks = db.tasks.filter((task) => task.kind === "quiz");
    expect(quizTasks).toHaveLength(1);
    expect(quizTasks[0].chapterId).toBe(chapter.id);
    expect(quizTasks[0].dueDate).toBe(addDays(TODAY, 2));
    expect(quizTasks[0].source).toBe("system");

    // Re-completing or toggling back and forth does not duplicate the pending self-test.
    updateChapter(db, chapter.id, { status: "completed", progress: 100 });
    updateChapter(db, chapter.id, { status: "in_progress", progress: 20 });
    updateChapter(db, chapter.id, { status: "completed" });
    expect(db.tasks.filter((task) => task.kind === "quiz")).toHaveLength(1);
  });
});

describe("sessions", () => {
  it("stores a valid session and clamps questions", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    const session = createSession(db, { ...validSession(subject.id), questionsSolved: -10 });
    expect(session.dateKey).toBe(TODAY);
    expect(session.questionsSolved).toBe(0);
    expect(db.sessions).toHaveLength(1);
  });

  it("rejects a duration longer than the wall-clock window", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    const input = validSession(subject.id);
    expect(() =>
      createSession(db, { ...input, durationMs: 3 * 60 * 60_000 }),
    ).toThrow(/longer than/i);
  });

  it("rejects sessions dated in the future", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    const futureKey = addDays(TODAY, 1);
    expect(() => createSession(db, validSession(subject.id, futureKey))).toThrow(/future date/i);
    expect(db.sessions).toHaveLength(0);
  });

  it("rejects sessions that end before they start", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    const input = validSession(subject.id);
    expect(() =>
      createSession(db, { ...input, endedAt: input.startedAt, durationMs: 1000 }),
    ).not.toThrow(); // zero-length window is allowed for a 1s minimum
    expect(() =>
      createSession(db, {
        ...input,
        startedAt: new Date(`${TODAY}T12:00:00`).toISOString(),
        endedAt: new Date(`${TODAY}T10:00:00`).toISOString(),
        durationMs: 60_000,
      }),
    ).toThrow(/cannot end before/i);
  });
});

describe("quizzes", () => {
  it("scores answers against stored questions", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    const chapter = makeChapter(db, subject.id);
    const q1 = createQuizQuestion(db, {
      subjectId: subject.id,
      chapterId: chapter.id,
      prompt: "What is 2 + 2?",
      options: ["3", "4", "5"],
      correctIndex: 1,
      explanation: "",
    });
    const q2 = createQuizQuestion(db, {
      subjectId: subject.id,
      chapterId: chapter.id,
      prompt: "What is 3 × 3?",
      options: ["6", "9"],
      correctIndex: 1,
      explanation: "",
    });

    const attempt = createQuizAttempt(db, {
      chapterId: chapter.id,
      dateKey: TODAY,
      answers: [
        { questionId: q1.id, selectedIndex: 1 },
        { questionId: q2.id, selectedIndex: 0 },
      ],
    });
    expect(attempt.total).toBe(2);
    expect(attempt.correct).toBe(1);
    expect(attempt.subjectId).toBe(subject.id);
    expect(db.quizAttempts).toHaveLength(1);
  });

  it("rejects a partial submission so scores cannot be inflated", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    const chapter = makeChapter(db, subject.id);
    createQuizQuestion(db, {
      subjectId: subject.id,
      chapterId: chapter.id,
      prompt: "First",
      options: ["A", "B"],
      correctIndex: 0,
      explanation: "",
    });
    const second = createQuizQuestion(db, {
      subjectId: subject.id,
      chapterId: chapter.id,
      prompt: "Second",
      options: ["A", "B"],
      correctIndex: 1,
      explanation: "",
    });
    expect(() =>
      createQuizAttempt(db, {
        chapterId: chapter.id,
        dateKey: TODAY,
        answers: [{ questionId: second.id, selectedIndex: 0 }],
      }),
    ).toThrow(/every question/i);
  });

  it("rejects duplicate, unknown or cross-chapter answers", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    const chapter = makeChapter(db, subject.id);
    const otherChapter = makeChapter(db, subject.id, "Other");
    const question = createQuizQuestion(db, {
      subjectId: subject.id,
      chapterId: chapter.id,
      prompt: "A question",
      options: ["A", "B"],
      correctIndex: 0,
      explanation: "",
    });
    const foreign = createQuizQuestion(db, {
      subjectId: subject.id,
      chapterId: otherChapter.id,
      prompt: "Another question",
      options: ["A", "B"],
      correctIndex: 0,
      explanation: "",
    });

    expect(() =>
      createQuizAttempt(db, {
        chapterId: chapter.id,
        dateKey: TODAY,
        answers: [
          { questionId: question.id, selectedIndex: 0 },
          { questionId: question.id, selectedIndex: 1 },
        ],
      }),
    ).toThrow(/only be answered once/i);

    expect(() =>
      createQuizAttempt(db, {
        chapterId: chapter.id,
        dateKey: TODAY,
        answers: [{ questionId: "missing", selectedIndex: 0 }],
      }),
    ).toThrow(/unknown question/i);

    expect(() =>
      createQuizAttempt(db, {
        chapterId: chapter.id,
        dateKey: TODAY,
        answers: [{ questionId: foreign.id, selectedIndex: 0 }],
      }),
    ).toThrow(/unknown question/i);
  });

  it("rejects a question whose chapter belongs to another subject", () => {
    const db = createEmptyDatabase();
    const maths = makeSubject(db, "Mathematics");
    const physics = makeSubject(db, "Physics");
    const mathsChapter = makeChapter(db, maths.id);
    expect(() =>
      createQuizQuestion(db, {
        subjectId: physics.id,
        chapterId: mathsChapter.id,
        prompt: "Cross subject",
        options: ["A", "B"],
        correctIndex: 0,
        explanation: "",
      }),
    ).toThrow(/does not belong/i);
  });
});

describe("deleting a subject", () => {
  it("cascades chapters, tasks, sessions and quizzes, and detaches notes/exams", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    const chapter = makeChapter(db, subject.id);
    makeTask(db, subject.id, chapter.id, "Task");
    createSession(db, validSession(subject.id));
    createExam(db, {
      title: "Midterm",
      subjectId: subject.id,
      date: TODAY,
      startTime: null,
      type: "midterm",
      notes: "",
    });
    createNote(db, {
      title: "Note",
      content: "Body",
      subjectId: subject.id,
      chapterId: chapter.id,
      tags: [],
    });
    const question = createQuizQuestion(db, {
      subjectId: subject.id,
      chapterId: chapter.id,
      prompt: "Q",
      options: ["A", "B"],
      correctIndex: 0,
      explanation: "",
    });
    createQuizAttempt(db, {
      chapterId: chapter.id,
      dateKey: TODAY,
      answers: [{ questionId: question.id, selectedIndex: 0 }],
    });

    const removed = deleteSubject(db, subject.id);
    expect(removed.removedChapters).toBe(1);
    expect(removed.removedSessions).toBe(1);
    expect(db.subjects).toHaveLength(0);
    expect(db.chapters).toHaveLength(0);
    expect(db.tasks).toHaveLength(0);
    expect(db.sessions).toHaveLength(0);
    expect(db.quizQuestions).toHaveLength(0);
    expect(db.quizAttempts).toHaveLength(0);
    expect(db.notes).toHaveLength(1);
    expect(db.notes[0].subjectId).toBeNull();
    expect(db.notes[0].chapterId).toBeNull();
    expect(db.exams[0].subjectId).toBeNull();
  });
});

describe("daily close-out", () => {
  it("snapshots derived totals once and stays immutable", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    createSession(db, { ...validSession(subject.id), questionsSolved: 12 });

    const commit = createCommit(db, TODAY);
    expect(commit.minutes).toBe(60);
    expect(commit.questions).toBe(12);
    expect(commit.tasksCompleted).toBe(0);

    createSession(db, { ...validSession(subject.id), questionsSolved: 8 });
    const again = createCommit(db, TODAY);
    expect(again.id).toBe(commit.id);
    expect(again.minutes).toBe(60);
    expect(db.commits).toHaveLength(1);
  });
});

describe("plan acceptance", () => {
  it("creates tasks from suggestions and skips duplicates deterministically", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    makeChapter(db, subject.id);
    const suggestions = getPlanSuggestions(db, TODAY);
    expect(suggestions.length).toBeGreaterThan(0);
    const key = suggestions[0].dedupeKey;

    const first = acceptPlan(db, [key], TODAY);
    expect(first.created).toHaveLength(1);
    expect(first.created[0].source).toBe("plan");
    expect(first.created[0].dedupeKey).toBe(key);

    const second = acceptPlan(db, [key], TODAY);
    expect(second.created).toHaveLength(0);
    expect(second.skipped).toBe(1);
  });

  it("rejects a stale or unknown key", () => {
    const db = createEmptyDatabase();
    const subject = makeSubject(db);
    makeChapter(db, subject.id);
    expect(() => acceptPlan(db, ["unknown-key"], TODAY)).toThrow(/plan changed/i);
  });
});
