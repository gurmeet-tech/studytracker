/**
 * Core domain types. Every persisted record uses a stable string id and
 * ISO timestamps so the data layer stays transport-safe and portable.
 */

export type StudyLevel = "beginner" | "intermediate" | "advanced";

export type ChapterStatus = "not_started" | "in_progress" | "completed";

export type TaskStatus = "pending" | "completed";
export type TaskPriority = "low" | "medium" | "high";
export type TaskKind = "study" | "practice" | "revision" | "quiz" | "custom";
export type TaskSource = "manual" | "plan" | "system";

export type ExamType = "unit" | "midterm" | "preboard" | "board" | "mock" | "other";

export interface DailyTargets {
  totalMinutes: number;
  questionsTotal: number;
}

export interface Profile {
  id: "me";
  name: string;
  level: StudyLevel;
  setupComplete: boolean;
  school: string;
  targetExamDate: string | null;
  dailyTargets: DailyTargets;
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  name: string;
  color: string;
  order: number;
  /** Optional per-subject daily study target in minutes. */
  targetMinutes: number | null;
  /** Optional per-subject daily practice question target. */
  targetQuestions: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  id: string;
  subjectId: string;
  name: string;
  status: ChapterStatus;
  /** 0-100. Kept consistent with status by the repository. */
  progress: number;
  notes: string;
  order: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  subjectId: string | null;
  chapterId: string | null;
  /** Local calendar date, YYYY-MM-DD. */
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  kind: TaskKind;
  notes: string;
  source: TaskSource;
  /** Normalised key used to reject duplicate pending tasks. */
  dedupeKey: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StudySession {
  id: string;
  subjectId: string;
  chapterId: string | null;
  /** ISO timestamp of the first start. */
  startedAt: string;
  /** ISO timestamp when the session was stopped and saved. */
  endedAt: string;
  /** Exact elapsed time excluding paused intervals. */
  durationMs: number;
  /** Local calendar date at the time of the session, YYYY-MM-DD. */
  dateKey: string;
  questionsSolved: number;
  notes: string;
  createdAt: string;
}

export interface Exam {
  id: string;
  title: string;
  subjectId: string | null;
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  startTime: string | null;
  type: ExamType;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  subjectId: string | null;
  chapterId: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface QuizQuestion {
  id: string;
  subjectId: string;
  chapterId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  createdAt: string;
}

export interface QuizAttempt {
  id: string;
  subjectId: string;
  chapterId: string;
  total: number;
  correct: number;
  answers: number[];
  dateKey: string;
  takenAt: string;
}

/** Immutable daily snapshot created by the "lock in today" slider. */
export interface DailyCommit {
  id: string;
  dateKey: string;
  committedAt: string;
  minutes: number;
  questions: number;
  tasksCompleted: number;
  chaptersCompleted: number;
}

export interface Database {
  version: 1;
  profile: Profile;
  subjects: Subject[];
  chapters: Chapter[];
  tasks: Task[];
  sessions: StudySession[];
  exams: Exam[];
  notes: Note[];
  quizQuestions: QuizQuestion[];
  quizAttempts: QuizAttempt[];
  commits: DailyCommit[];
}

export interface TimerDraft {
  subjectId: string;
  chapterId: string | null;
  /** Epoch ms when the current run segment started. */
  startedAt: number;
  /** Elapsed ms banked from previous run segments. */
  accumulatedMs: number;
  /** Epoch ms when the current segment began, null while paused. */
  runningSince: number | null;
  status: "running" | "paused";
  /** Local date key captured when the timer first started. */
  dateKey: string;
}
