/**
 * Plan generator. Suggestions are deterministic so accepting the same plan
 * twice cannot create duplicate pending tasks.
 */

import { addDays, daysBetween } from "./dates";
import type {
  Chapter,
  DailyTargets,
  Exam,
  StudyLevel,
  Subject,
  TaskKind,
  TaskPriority,
} from "./types";

export interface PlanSuggestion {
  dedupeKey: string;
  title: string;
  subjectId: string | null;
  chapterId: string | null;
  dueDate: string;
  priority: TaskPriority;
  kind: TaskKind;
  estimatedMinutes: number;
  reason: string;
}

export interface PlanInput {
  level: StudyLevel;
  subjects: Subject[];
  chapters: Chapter[];
  exams: Exam[];
  targets: DailyTargets;
  today: string;
}

const LEVEL_COPY: Record<StudyLevel, { verb: string; minutes: number; reason: string }> = {
  beginner: {
    verb: "Build fundamentals in",
    minutes: 90,
    reason: "Start from the basics and finish one concept at a time.",
  },
  intermediate: {
    verb: "Revise and practise",
    minutes: 75,
    reason: "You have covered the basics — convert them into marks with practice.",
  },
  advanced: {
    verb: "Take a timed test on",
    minutes: 60,
    reason: "Exam conditions now; accuracy and speed are the goal.",
  },
};

/** Stable, human-readable duplicate key for tasks. */
export function makeDedupeKey(parts: {
  title: string;
  subjectId?: string | null;
  dueDate: string;
}): string {
  const title = parts.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, "-");
  return `${parts.subjectId ?? "general"}|${parts.dueDate}|${title}`;
}

function pickNextChapter(subjectId: string, chapters: Chapter[]): Chapter | null {
  const subjectChapters = chapters
    .filter((chapter) => chapter.subjectId === subjectId)
    .sort((a, b) => a.order - b.order);
  return (
    subjectChapters.find((chapter) => chapter.status === "in_progress") ??
    subjectChapters.find((chapter) => chapter.status === "not_started") ??
    null
  );
}

/**
 * Build a focused set of suggestions for today / this week.
 * `limit` keeps the plan realistic instead of dumping the whole syllabus.
 */
export function buildPlan(input: PlanInput, limit = 8): PlanSuggestion[] {
  const { level, subjects, chapters, exams, today, targets } = input;
  const copy = LEVEL_COPY[level];
  const suggestions: PlanSuggestion[] = [];
  const push = (suggestion: PlanSuggestion) => {
    if (suggestions.some((existing) => existing.dedupeKey === suggestion.dedupeKey)) return;
    suggestions.push(suggestion);
  };

  const ordered = [...subjects].sort((a, b) => a.order - b.order);

  // 1. Exam urgency: an exam inside 14 days earns a practice paper first.
  const upcoming = exams
    .filter((exam) => {
      const days = daysBetween(today, exam.date);
      return days >= 0 && days <= 14;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const exam of upcoming.slice(0, 2)) {
    const subject = subjects.find((item) => item.id === exam.subjectId);
    const days = daysBetween(today, exam.date);
    push({
      dedupeKey: makeDedupeKey({ title: `Practice paper for ${exam.title}`, subjectId: exam.subjectId, dueDate: today }),
      title: `Practice paper for ${exam.title}`,
      subjectId: exam.subjectId,
      chapterId: null,
      dueDate: today,
      priority: days <= 3 ? "high" : "medium",
      kind: "practice",
      estimatedMinutes: 90,
      reason: `${exam.title} is ${days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`}${
        subject ? ` (${subject.name})` : ""
      }.`,
    });
  }

  // 2. One meaningful study block per subject, starting with core subjects.
  const studyTargets = ordered.filter((subject) => (subject.targetMinutes ?? 0) > 0);
  const otherSubjects = ordered.filter((subject) => (subject.targetMinutes ?? 0) <= 0);
  const rotation = [...studyTargets, ...otherSubjects];

  rotation.forEach((subject, index) => {
    const next = pickNextChapter(subject.id, chapters);
    if (!next) return;
    push({
      dedupeKey: makeDedupeKey({
        title: `${copy.verb} ${next.name}`,
        subjectId: subject.id,
        dueDate: today,
      }),
      title: `${copy.verb} ${next.name}`,
      subjectId: subject.id,
      chapterId: next.id,
      dueDate: today,
      priority: index < 3 ? "high" : "medium",
      kind: next.status === "completed" ? "revision" : "study",
      estimatedMinutes: copy.minutes,
      reason: copy.reason,
    });
  });

  // 3. Daily question practice for subjects that need volume.
  ordered
    .filter((subject) => (subject.targetQuestions ?? 0) > 0)
    .forEach((subject) => {
      const target = subject.targetQuestions ?? 0;
      const next = pickNextChapter(subject.id, chapters);
      push({
        dedupeKey: makeDedupeKey({
          title: `Solve ${target} ${subject.name} questions`,
          subjectId: subject.id,
          dueDate: today,
        }),
        title: `Solve ${target} ${subject.name} questions`,
        subjectId: subject.id,
        chapterId: next?.id ?? null,
        dueDate: today,
        priority: "high",
        kind: "practice",
        estimatedMinutes: Math.max(30, Math.round((target / 45) * 60)),
        reason: `Daily practice target: ${target} questions.`,
      });
    });

  // 4. Active recall for recently completed chapters.
  const recentlyCompleted = chapters
    .filter((chapter) => chapter.status === "completed" && chapter.completedAt)
    .filter((chapter) => {
      const completedKey = chapter.completedAt?.slice(0, 10);
      if (!completedKey) return false;
      const days = daysBetween(completedKey, today);
      return days >= 0 && days <= 7;
    })
    .slice(0, 3);

  recentlyCompleted.forEach((chapter, index) => {
    const subject = subjects.find((item) => item.id === chapter.subjectId);
    if (!subject) return;
    push({
      dedupeKey: makeDedupeKey({
        title: `Self-test: ${chapter.name}`,
        subjectId: subject.id,
        dueDate: addDays(today, 1 + index),
      }),
      title: `Self-test: ${chapter.name}`,
      subjectId: subject.id,
      chapterId: chapter.id,
      dueDate: addDays(today, 1 + index),
      priority: index === 0 ? "high" : "medium",
      kind: "quiz",
      estimatedMinutes: 30,
      reason: "You finished this chapter recently — test it before it fades.",
    });
  });

  // 5. Fill the daily study budget hint when targets are far above the plan.
  const plannedMinutes = suggestions.reduce((sum, item) => sum + item.estimatedMinutes, 0);
  if (plannedMinutes < targets.totalMinutes) {
    const firstSubject = ordered[0];
    push({
      dedupeKey: makeDedupeKey({
        title: "Weekly revision block",
        subjectId: firstSubject?.id ?? null,
        dueDate: addDays(today, 1),
      }),
      title: "Weekly revision block",
      subjectId: firstSubject?.id ?? null,
      chapterId: null,
      dueDate: addDays(today, 1),
      priority: "low",
      kind: "revision",
      estimatedMinutes: Math.min(60, targets.totalMinutes - plannedMinutes),
      reason: "Protected time to revisit weak topics before the week ends.",
    });
  }

  return suggestions.slice(0, limit);
}

export interface ScheduleBlock {
  label: string;
  minutes: number;
  kind: "study" | "break";
  subjectId: string | null;
}

/** A simple, honest time split derived from the student's own targets. */
export function buildDailySchedule(targets: DailyTargets, subjects: Subject[]): ScheduleBlock[] {
  const blocks: ScheduleBlock[] = [];
  const active = subjects.filter((subject) => (subject.targetMinutes ?? 0) > 0);
  if (active.length === 0) {
    return [
      { label: "Focused study", minutes: targets.totalMinutes, kind: "study", subjectId: null },
    ];
  }
  const totalSubjectMinutes = active.reduce((sum, subject) => sum + (subject.targetMinutes ?? 0), 0);
  const scale = totalSubjectMinutes > 0 ? Math.min(1, targets.totalMinutes / totalSubjectMinutes) : 1;
  active.forEach((subject) => {
    blocks.push({
      label: subject.name,
      minutes: Math.round((subject.targetMinutes ?? 0) * scale),
      kind: "study",
      subjectId: subject.id,
    });
  });
  return blocks;
}

export function totalPlannedMinutes(suggestions: PlanSuggestion[]): number {
  return suggestions.reduce((sum, suggestion) => sum + suggestion.estimatedMinutes, 0);
}
