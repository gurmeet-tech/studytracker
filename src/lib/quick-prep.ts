import { addDays } from "./dates";
import type { Chapter, Subject, TaskKind, TaskPriority } from "./types";

export interface QuickPrepFocus {
  chapters: boolean;
  practice: boolean;
  revision: boolean;
  mock: boolean;
}

export interface QuickPrepInput {
  today: string;
  daysLeft: number;
  dailyMinutes: number;
  subjects: Subject[];
  chapters: Chapter[];
  selectedSubjectIds: string[];
  focus: QuickPrepFocus;
}

export interface QuickPrepTask {
  key: string;
  title: string;
  subjectId: string | null;
  chapterId: string | null;
  dueDate: string;
  priority: TaskPriority;
  kind: TaskKind;
  minutes: number;
  reason: string;
}

export interface QuickPrepDay {
  date: string;
  dayNumber: number;
  tasks: QuickPrepTask[];
}

export interface QuickPrepPlan {
  days: QuickPrepDay[];
  totalTasks: number;
  totalMinutes: number;
  scheduledChapters: number;
  skippedChapters: number;
  warnings: string[];
}

type TaskBase = Omit<QuickPrepTask, "key" | "dueDate">;

const MAX_DAYS = 120;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function taskKey(base: TaskBase, dueDate: string): string {
  return [
    dueDate,
    base.subjectId ?? "general",
    base.chapterId ?? "general",
    slugify(base.title),
  ].join("|");
}

function chapterQueue(subjects: Subject[], chapters: Chapter[]) {
  const perSubject = subjects.map((subject) => ({
    subject,
    chapters: chapters
      .filter((chapter) => chapter.subjectId === subject.id && chapter.status !== "completed")
      .sort(
        (a, b) =>
          Number(a.status === "not_started") - Number(b.status === "not_started") ||
          a.order - b.order,
      ),
  }));

  const queue: Array<{ subject: Subject; chapter: Chapter }> = [];
  let index = 0;
  while (perSubject.some((entry) => index < entry.chapters.length)) {
    for (const entry of perSubject) {
      const chapter = entry.chapters[index];
      if (chapter) queue.push({ subject: entry.subject, chapter });
    }
    index += 1;
  }
  return queue;
}

function chapterTask(
  subject: Subject,
  chapter: Chapter,
  minutes: number,
): TaskBase {
  const continuing = chapter.status === "in_progress";
  return {
    title: `${continuing ? "Continue" : "Study"} ${chapter.name}`,
    subjectId: subject.id,
    chapterId: chapter.id,
    priority: continuing ? "high" : "medium",
    kind: "study",
    minutes,
    reason: continuing
      ? "Finish this chapter from your current progress."
      : `A new chapter from ${subject.name}.`,
  };
}

function practiceTasks(subjects: Subject[], count: number): TaskBase[] {
  return Array.from({ length: count }, (_, index) => {
    const subject = subjects[index % subjects.length];
    const target =
      subject.targetQuestions && subject.targetQuestions > 0 ? subject.targetQuestions : 20;
    return {
      title: `Solve ${target} ${subject.name} questions`,
      subjectId: subject.id,
      chapterId: null,
      priority: "high",
      kind: "practice",
      minutes: Math.max(30, Math.min(90, Math.round((target / 45) * 60))),
      reason: `Question practice for ${subject.name}.`,
    };
  });
}

function revisionTasks(
  subjects: Subject[],
  chapters: Chapter[],
  count: number,
): TaskBase[] {
  const completed = subjects
    .flatMap((subject) =>
      chapters
        .filter((chapter) => chapter.subjectId === subject.id && chapter.status === "completed")
        .map((chapter) => ({ subject, chapter })),
    )
    .sort(
      (a, b) =>
        (b.chapter.completedAt ?? "").localeCompare(a.chapter.completedAt ?? "") ||
        a.chapter.order - b.chapter.order,
    );

  if (completed.length > 0) {
    return completed.slice(0, count).map(({ subject, chapter }) => ({
      title: `Active recall: ${chapter.name}`,
      subjectId: subject.id,
      chapterId: chapter.id,
      priority: "medium",
      kind: "revision",
      minutes: 30,
      reason: `Revisit ${chapter.name} before the details fade.`,
    }));
  }

  const fallback: TaskBase = {
    title: "Quick revision: formulas, definitions and weak spots",
    subjectId: null,
    chapterId: null,
    priority: "medium",
    kind: "revision",
    minutes: 40,
    reason: "A short active-recall block across your selected subjects.",
  };
  return [fallback].slice(0, count);
}

/**
 * Builds a realistic day-by-day quick prep plan from the student's selected
 * subjects. Chapters are interleaved across subjects, and practice/revision
 * blocks are spread through the available days instead of clustering.
 */
export function buildQuickPrepPlan(input: QuickPrepInput): QuickPrepPlan {
  const daysLeft = Math.max(1, Math.min(MAX_DAYS, Math.round(input.daysLeft)));
  const selected = new Set(input.selectedSubjectIds);
  const subjects = input.subjects
    .filter((subject) => selected.has(subject.id))
    .sort((a, b) => a.order - b.order);
  const warnings: string[] = [];

  if (subjects.length === 0) {
    return {
      days: [],
      totalTasks: 0,
      totalMinutes: 0,
      scheduledChapters: 0,
      skippedChapters: 0,
      warnings: ["Choose at least one subject to build a plan."],
    };
  }

  const perDay = input.dailyMinutes >= 150 ? 3 : input.dailyMinutes >= 80 ? 2 : 1;
  const chapterMinutes = perDay >= 3 ? 45 : 55;
  const regularDays = input.focus.mock ? Math.max(0, daysLeft - 1) : daysLeft;
  const regularCapacity = regularDays * perDay;
  const allChapters = chapterQueue(subjects, input.chapters);

  const practiceCount = input.focus.practice
    ? Math.min(subjects.length, Math.max(1, Math.ceil(regularDays / 7)))
    : 0;
  const practice = practiceTasks(subjects, practiceCount);

  const revisionCount = input.focus.revision
    ? Math.min(subjects.length, Math.max(1, Math.ceil(regularDays / 10)))
    : 0;
  const revision = revisionTasks(subjects, input.chapters, revisionCount);

  const wantsChapters = input.focus.chapters && allChapters.length > 0;
  const supportDesired = [...practice, ...revision];
  const supportBudget = wantsChapters
    ? Math.min(
        supportDesired.length,
        Math.max(0, Math.min(Math.floor(regularCapacity / 3), regularCapacity - 1)),
      )
    : Math.min(supportDesired.length, regularCapacity);
  const support = supportDesired.slice(0, supportBudget);
  const chapterCapacity = wantsChapters
    ? Math.min(allChapters.length, Math.max(0, regularCapacity - support.length))
    : 0;
  const selectedChapters = wantsChapters ? allChapters.slice(0, chapterCapacity) : [];
  const skippedChapters = input.focus.chapters
    ? Math.max(0, allChapters.length - selectedChapters.length)
    : 0;

  if (input.focus.chapters && allChapters.length === 0) {
    warnings.push("No unfinished chapters were found for the selected subjects.");
  }
  if (skippedChapters > 0) {
    warnings.push(
      `${skippedChapters} unfinished chapter${skippedChapters === 1 ? "" : "s"} did not fit. Increase days left or daily study time for full coverage.`,
    );
  }

  const dayList = Array.from({ length: regularDays }, (_, index) => ({
    date: addDays(input.today, index),
    dayNumber: index + 1,
    tasks: [] as QuickPrepTask[],
  }));

  function assign(base: TaskBase, preferredDay: number) {
    if (regularDays === 0) return;
    for (let offset = 0; offset < regularDays; offset += 1) {
      const index = (preferredDay + offset) % regularDays;
      if (dayList[index].tasks.length >= perDay) continue;
      const dueDate = dayList[index].date;
      dayList[index].tasks.push({
        ...base,
        dueDate,
        key: taskKey(base, dueDate),
      });
      return;
    }
  }

  selectedChapters.forEach(({ subject, chapter }, index) => {
    const preferredDay =
      selectedChapters.length > 0
        ? Math.floor(((index + 0.5) * regularDays) / selectedChapters.length)
        : 0;
    assign(chapterTask(subject, chapter, chapterMinutes), preferredDay);
  });

  support.forEach((base, index) => {
    const preferredDay =
      support.length > 0 ? Math.floor(((index + 1) * regularDays) / (support.length + 1)) : 0;
    assign(base, preferredDay);
  });

  const days = [...dayList];
  if (input.focus.mock) {
    const mockDate = addDays(input.today, daysLeft - 1);
    const mockTitle =
      subjects.length === 1
        ? `Full mock test: ${subjects[0].name}`
        : "Full mock test: all selected subjects";
    const mock: QuickPrepTask = {
      key: taskKey(
        {
          title: mockTitle,
          subjectId: null,
          chapterId: null,
          priority: "high",
          kind: "practice",
          minutes: 180,
          reason: "Simulate exam conditions, then review every mistake.",
        },
        mockDate,
      ),
      title: mockTitle,
      subjectId: null,
      chapterId: null,
      dueDate: mockDate,
      priority: "high",
      kind: "practice",
      minutes: 180,
      reason: "Simulate exam conditions, then review every mistake.",
    };
    days.push({ date: mockDate, dayNumber: daysLeft, tasks: [mock] });
  }

  const totalTasks = days.reduce((sum, day) => sum + day.tasks.length, 0);
  const totalMinutes = days.reduce(
    (sum, day) => sum + day.tasks.reduce((daySum, task) => daySum + task.minutes, 0),
    0,
  );

  if (totalTasks === 0) {
    warnings.push("Turn on chapters, practice, revision or a mock test to fill the plan.");
  }

  return {
    days,
    totalTasks,
    totalMinutes,
    scheduledChapters: selectedChapters.length,
    skippedChapters,
    warnings,
  };
}
