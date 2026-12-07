/**
 * Pure analytics engine. Every number surfaced in the UI is derived here from
 * stored sessions, tasks and chapters — nothing is hardcoded.
 */

import {
  addDays,
  dateKey,
  endOfMonth,
  isBefore,
  isSameOrBefore,
  lastNDays,
  rangeKeys,
  startOfMonth,
  startOfWeek,
} from "./dates";
import type {
  Chapter,
  DailyTargets,
  StudySession,
  Subject,
  Task,
} from "./types";

export interface DayStat {
  key: string;
  minutes: number;
  questions: number;
  sessions: number;
}

export interface Totals {
  minutes: number;
  questions: number;
  sessions: number;
}

export interface StreakInfo {
  current: number;
  best: number;
  lastStudyDate: string | null;
}

export interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  dueToday: number;
  completionRate: number;
}

export interface SyllabusStats {
  total: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  /** Average chapter progress across all chapters (0-100). */
  progress: number;
}

export interface TrendInfo {
  thisWeekMinutes: number;
  lastWeekMinutes: number;
  changePercent: number | null;
  direction: "up" | "down" | "flat" | "new";
}

export interface SubjectBreakdown {
  subject: Subject;
  minutes: number;
  questions: number;
  chapters: number;
  completedChapters: number;
  progress: number;
  targetMinutes: number | null;
  targetQuestions: number | null;
}

export interface TargetProgress {
  minutes: number;
  targetMinutes: number;
  minutesPercent: number;
  questions: number;
  targetQuestions: number;
  questionsPercent: number;
  achieved: boolean;
  subjectTargets: Array<{
    subject: Subject;
    minutes: number;
    targetMinutes: number;
    percent: number;
    questions: number;
    targetQuestions: number;
  }>;
}

export function clampPercent(value: number, target: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(target) || target <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / target) * 100)));
}

function sessionMinutes(session: StudySession): number {
  return Math.max(0, session.durationMs) / 60_000;
}

export function minutesOnDay(sessions: StudySession[], key: string): number {
  return sessions
    .filter((session) => session.dateKey === key)
    .reduce((sum, session) => sum + sessionMinutes(session), 0);
}

export function questionsOnDay(sessions: StudySession[], key: string): number {
  return sessions
    .filter((session) => session.dateKey === key)
    .reduce((sum, session) => sum + Math.max(0, session.questionsSolved), 0);
}

export function totalsForRange(sessions: StudySession[], from: string, to: string): Totals {
  const inRange = sessions.filter(
    (session) => isSameOrBefore(from, session.dateKey) && isSameOrBefore(session.dateKey, to),
  );
  return {
    minutes: inRange.reduce((sum, session) => sum + sessionMinutes(session), 0),
    questions: inRange.reduce((sum, session) => sum + Math.max(0, session.questionsSolved), 0),
    sessions: inRange.length,
  };
}

export function dailyStats(sessions: StudySession[], from: string, to: string): DayStat[] {
  return rangeKeys(from, to).map((key) => {
    const onDay = sessions.filter((session) => session.dateKey === key);
    return {
      key,
      minutes: onDay.reduce((sum, session) => sum + sessionMinutes(session), 0),
      questions: onDay.reduce((sum, session) => sum + Math.max(0, session.questionsSolved), 0),
      sessions: onDay.length,
    };
  });
}

export function totalStudyMinutes(sessions: StudySession[]): number {
  return sessions.reduce((sum, session) => sum + sessionMinutes(session), 0);
}

/** Days with at least one minute of study. */
export function studiedDayKeys(sessions: StudySession[]): Set<string> {
  const keys = new Set<string>();
  for (const session of sessions) {
    if (sessionMinutes(session) >= 1) keys.add(session.dateKey);
  }
  return keys;
}

/**
 * Current streak: consecutive studied days ending today, or ending yesterday
 * when today has not been studied yet (so the streak is not lost at midnight).
 */
export function studyStreak(sessions: StudySession[], today: string): StreakInfo {
  const days = studiedDayKeys(sessions);
  if (days.size === 0) return { current: 0, best: 0, lastStudyDate: null };

  let current = 0;
  let cursor = days.has(today) ? today : addDays(today, -1);
  if (days.has(cursor)) {
    while (days.has(cursor)) {
      current += 1;
      cursor = addDays(cursor, -1);
    }
  }

  const sorted = [...days].sort();
  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const key of sorted) {
    if (previous && addDays(previous, 1) === key) run += 1;
    else run = 1;
    if (run > best) best = run;
    previous = key;
  }

  const lastStudyDate = sorted[sorted.length - 1] ?? null;
  return { current, best, lastStudyDate };
}

export function taskStats(tasks: Task[], today: string): TaskStats {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.status === "completed").length;
  const pending = total - completed;
  const overdue = tasks.filter(
    (task) => task.status === "pending" && isBefore(task.dueDate, today),
  ).length;
  const dueToday = tasks.filter(
    (task) => task.status === "pending" && task.dueDate === today,
  ).length;
  return {
    total,
    completed,
    pending,
    overdue,
    dueToday,
    completionRate: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export function syllabusStats(chapters: Chapter[]): SyllabusStats {
  const total = chapters.length;
  const completed = chapters.filter((chapter) => chapter.status === "completed").length;
  const inProgress = chapters.filter((chapter) => chapter.status === "in_progress").length;
  const notStarted = chapters.filter((chapter) => chapter.status === "not_started").length;
  const progress =
    total === 0
      ? 0
      : Math.round(
          chapters.reduce((sum, chapter) => sum + Math.max(0, Math.min(100, chapter.progress)), 0) /
            total,
        );
  return { total, completed, inProgress, notStarted, progress };
}

export function syllabusForSubject(subjectId: string, chapters: Chapter[]): SyllabusStats {
  return syllabusStats(chapters.filter((chapter) => chapter.subjectId === subjectId));
}

export function lastSevenDayTrend(sessions: StudySession[], today: string): TrendInfo {
  const thisWeek = totalsForRange(sessions, addDays(today, -6), today).minutes;
  const lastWeek = totalsForRange(sessions, addDays(today, -13), addDays(today, -7)).minutes;
  let changePercent: number | null;
  let direction: TrendInfo["direction"];
  if (lastWeek <= 0 && thisWeek <= 0) {
    changePercent = null;
    direction = "flat";
  } else if (lastWeek <= 0) {
    changePercent = null;
    direction = "new";
  } else {
    changePercent = Math.round(((thisWeek - lastWeek) / lastWeek) * 100);
    direction = changePercent > 0 ? "up" : changePercent < 0 ? "down" : "flat";
  }
  return {
    thisWeekMinutes: thisWeek,
    lastWeekMinutes: lastWeek,
    changePercent,
    direction,
  };
}

export function consistency(
  sessions: StudySession[],
  from: string,
  to: string,
): { daysStudied: number; days: number; rate: number } {
  const days = rangeKeys(from, to);
  if (days.length === 0) return { daysStudied: 0, days: 0, rate: 0 };
  const studied = studiedDayKeys(sessions);
  const daysStudied = days.filter((key) => studied.has(key)).length;
  return {
    daysStudied,
    days: days.length,
    rate: Math.round((daysStudied / days.length) * 100),
  };
}

export function subjectBreakdown(
  subjects: Subject[],
  chapters: Chapter[],
  sessions: StudySession[],
): SubjectBreakdown[] {
  return subjects.map((subject) => {
    const subjectSessions = sessions.filter((session) => session.subjectId === subject.id);
    const subjectChapters = chapters.filter((chapter) => chapter.subjectId === subject.id);
    const stats = syllabusStats(subjectChapters);
    return {
      subject,
      minutes: subjectSessions.reduce((sum, session) => sum + sessionMinutes(session), 0),
      questions: subjectSessions.reduce(
        (sum, session) => sum + Math.max(0, session.questionsSolved),
        0,
      ),
      chapters: subjectChapters.length,
      completedChapters: stats.completed,
      progress: stats.progress,
      targetMinutes: subject.targetMinutes,
      targetQuestions: subject.targetQuestions,
    };
  });
}

export function targetProgress(
  sessions: StudySession[],
  subjects: Subject[],
  targets: DailyTargets,
  key: string,
): TargetProgress {
  const todaySessions = sessions.filter((session) => session.dateKey === key);
  const minutes = todaySessions.reduce((sum, session) => sum + sessionMinutes(session), 0);
  const questions = todaySessions.reduce(
    (sum, session) => sum + Math.max(0, session.questionsSolved),
    0,
  );
  const subjectTargets = subjects
    .filter((subject) => (subject.targetMinutes ?? 0) > 0 || (subject.targetQuestions ?? 0) > 0)
    .map((subject) => {
      const relevant = todaySessions.filter((session) => session.subjectId === subject.id);
      const subjectMinutes = relevant.reduce((sum, session) => sum + sessionMinutes(session), 0);
      const subjectQuestions = relevant.reduce(
        (sum, session) => sum + Math.max(0, session.questionsSolved),
        0,
      );
      return {
        subject,
        minutes: subjectMinutes,
        targetMinutes: subject.targetMinutes ?? 0,
        percent: clampPercent(subjectMinutes, subject.targetMinutes ?? 0),
        questions: subjectQuestions,
        targetQuestions: subject.targetQuestions ?? 0,
      };
    });

  const minutesPercent = clampPercent(minutes, targets.totalMinutes);
  const questionsPercent = clampPercent(questions, targets.questionsTotal);
  return {
    minutes,
    targetMinutes: targets.totalMinutes,
    minutesPercent,
    questions,
    targetQuestions: targets.questionsTotal,
    questionsPercent,
    achieved: minutesPercent >= 100 && (targets.questionsTotal <= 0 || questionsPercent >= 100),
    subjectTargets,
  };
}

/** Both current-month and rolling-window helpers used by the dashboard. */
export function periodSummary(sessions: StudySession[], today: string) {
  const weekStart = startOfWeek(today);
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  return {
    today: totalsForRange(sessions, today, today),
    week: totalsForRange(sessions, weekStart, today),
    month: totalsForRange(sessions, monthStart, isSameOrBefore(today, monthEnd) ? today : monthEnd),
    all: { minutes: totalStudyMinutes(sessions), sessions: sessions.length, questions: sessions.reduce((sum, s) => sum + s.questionsSolved, 0) },
  };
}

/** Days since the first recorded session, for average-per-day calculations. */
export function activeDaySpan(sessions: StudySession[], today: string): number {
  const first = [...sessions].map((s) => s.dateKey).sort()[0];
  if (!first) return 1;
  const days = rangeKeys(first, isBefore(today, first) ? first : today).length;
  return Math.max(1, days);
}

/** Suggestions for the 30-day activity strip. */
export function recentDailyStats(sessions: StudySession[], today: string, days = 30): DayStat[] {
  return dailyStats(sessions, addDays(today, -(days - 1)), today);
}

export function toDateKeyNow(): string {
  return dateKey(new Date());
}

export function lastNDayKeys(today: string, days: number): string[] {
  return lastNDays(today, days);
}
