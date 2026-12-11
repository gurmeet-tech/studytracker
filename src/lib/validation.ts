import { z } from "zod";
import { isValidDateKey } from "./dates";

const isoString = z
  .string()
  .refine((value) => !Number.isNaN(new Date(value).getTime()), "Must be a valid ISO timestamp");

const dateKeySchema = z
  .string()
  .refine(isValidDateKey, "Must be a real calendar date (YYYY-MM-DD)");

const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Colour must be a six-digit hex value like #7aa2f7");

const optionalId = z.string().min(1).max(64).nullable().optional();

export const levelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export const chapterStatusSchema = z.enum(["not_started", "in_progress", "completed"]);
export const taskStatusSchema = z.enum(["pending", "completed"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high"]);
export const taskKindSchema = z.enum(["study", "practice", "revision", "quiz", "custom"]);
export const examTypeSchema = z.enum(["unit", "midterm", "preboard", "board", "mock", "other"]);

export const dailyTargetsSchema = z.object({
  totalMinutes: z.number().int().min(0).max(24 * 60),
  questionsTotal: z.number().int().min(0).max(5000),
});

export const subjectCreateSchema = z.object({
  name: z.string().trim().min(1, "Subject name is required").max(60),
  color: hexColor.default("#7aa2f7"),
  targetMinutes: z.number().int().min(0).max(720).nullable().optional(),
  targetQuestions: z.number().int().min(0).max(500).nullable().optional(),
});

export const subjectUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Subject name is required").max(60).optional(),
    color: hexColor.optional(),
    targetMinutes: z.number().int().min(0).max(720).nullable().optional(),
    targetQuestions: z.number().int().min(0).max(500).nullable().optional(),
    order: z.number().int().min(0).max(999).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Nothing to update");

export const chapterCreateSchema = z.object({
  subjectId: z.string().min(1),
  name: z.string().trim().min(1, "Chapter name is required").max(120),
  status: chapterStatusSchema.default("not_started"),
  progress: z.number().int().min(0).max(100).optional(),
  notes: z.string().max(10_000).default(""),
  order: z.number().int().min(0).max(999).optional(),
});

export const chapterUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Chapter name is required").max(120).optional(),
    status: chapterStatusSchema.optional(),
    progress: z.number().int().min(0).max(100).optional(),
    notes: z.string().max(10_000).optional(),
    order: z.number().int().min(0).max(999).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Nothing to update");

export const taskCreateSchema = z.object({
  title: z.string().trim().min(1, "Task title is required").max(180),
  subjectId: optionalId,
  chapterId: optionalId,
  dueDate: dateKeySchema,
  priority: taskPrioritySchema.default("medium"),
  kind: taskKindSchema.default("custom"),
  notes: z.string().max(3000).default(""),
});

export const taskUpdateSchema = z
  .object({
    title: z.string().trim().min(1, "Task title is required").max(180).optional(),
    subjectId: optionalId,
    chapterId: optionalId,
    dueDate: dateKeySchema.optional(),
    priority: taskPrioritySchema.optional(),
    status: taskStatusSchema.optional(),
    kind: taskKindSchema.optional(),
    notes: z.string().max(3000).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Nothing to update");

export const sessionCreateSchema = z.object({
  subjectId: z.string().min(1, "Choose a subject"),
  chapterId: optionalId,
  startedAt: isoString,
  endedAt: isoString,
  durationMs: z.number().int().min(1000, "Session is too short").max(24 * 60 * 60 * 1000),
  dateKey: dateKeySchema,
  questionsSolved: z.number().int().min(0).max(1000).default(0),
  notes: z.string().max(3000).default(""),
});

export const examCreateSchema = z.object({
  title: z.string().trim().min(1, "Exam title is required").max(120),
  subjectId: optionalId,
  date: dateKeySchema,
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Use HH:MM")
    .nullable()
    .optional(),
  type: examTypeSchema.default("unit"),
  notes: z.string().max(3000).default(""),
});

export const examUpdateSchema = z
  .object({
    title: z.string().trim().min(1, "Exam title is required").max(120).optional(),
    subjectId: optionalId,
    date: dateKeySchema.optional(),
    startTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "Use HH:MM")
      .nullable()
      .optional(),
    type: examTypeSchema.optional(),
    notes: z.string().max(3000).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Nothing to update");

export const noteCreateSchema = z.object({
  title: z.string().trim().min(1, "Note title is required").max(160),
  content: z.string().max(50_000).default(""),
  subjectId: optionalId,
  chapterId: optionalId,
  tags: z.array(z.string().trim().min(1).max(24)).max(10).default([]),
});

export const noteUpdateSchema = z
  .object({
    title: z.string().trim().min(1, "Note title is required").max(160).optional(),
    content: z.string().max(50_000).optional(),
    subjectId: optionalId,
    chapterId: optionalId,
    tags: z.array(z.string().trim().min(1).max(24)).max(10).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Nothing to update");

export const quizQuestionCreateSchema = z
  .object({
    subjectId: z.string().min(1),
    chapterId: z.string().min(1),
    prompt: z.string().trim().min(3, "Write the question").max(1000),
    options: z.array(z.string().trim().min(1, "Options cannot be empty").max(300)).min(2).max(6),
    correctIndex: z.number().int().min(0),
    explanation: z.string().max(2000).default(""),
  })
  .refine((value) => value.correctIndex < value.options.length, {
    message: "Correct answer must point at an option",
    path: ["correctIndex"],
  });

export const quizAttemptCreateSchema = z.object({
  chapterId: z.string().min(1, "Choose a chapter"),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedIndex: z.number().int().min(0).max(10),
      }),
    )
    .min(1, "Answer at least one question"),
  dateKey: dateKeySchema,
});

export const commitCreateSchema = z.object({
  dateKey: dateKeySchema,
});

export const setupSubjectSchema = z.object({
  name: z.string().trim().min(1).max(60),
  color: hexColor,
  targetMinutes: z.number().int().min(0).max(720).default(0),
  targetQuestions: z.number().int().min(0).max(500).default(0),
  loadStarterChapters: z.boolean().default(false),
});

export const setupSchema = z.object({
  name: z.string().trim().min(1, "Your name helps personalise the dashboard").max(60),
  level: levelSchema,
  school: z.string().trim().max(120).default(""),
  targetExamDate: dateKeySchema.nullable().optional(),
  dailyTargets: dailyTargetsSchema,
  subjects: z.array(setupSubjectSchema).min(1, "Pick at least one subject").max(12),
});

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Name cannot be empty").max(60).optional(),
    level: levelSchema.optional(),
    school: z.string().trim().max(120).optional(),
    targetExamDate: dateKeySchema.nullable().optional(),
    dailyTargets: dailyTargetsSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Nothing to update");

export const planAcceptSchema = z.object({
  dedupeKeys: z.array(z.string().min(1)).min(1, "Pick at least one suggestion").max(20),
});

export const quickPrepCreateSchema = z.object({
  tasks: z.array(taskCreateSchema).min(1, "Pick at least one task").max(120),
});

export type SubjectCreateInput = z.infer<typeof subjectCreateSchema>;
export type SubjectUpdateInput = z.infer<typeof subjectUpdateSchema>;
export type ChapterCreateInput = z.infer<typeof chapterCreateSchema>;
export type ChapterUpdateInput = z.infer<typeof chapterUpdateSchema>;
export type TaskCreateInput = z.infer<typeof taskCreateSchema>;
export type TaskUpdateInput = z.infer<typeof taskUpdateSchema>;
export type SessionCreateInput = z.infer<typeof sessionCreateSchema>;
export type ExamCreateInput = z.infer<typeof examCreateSchema>;
export type ExamUpdateInput = z.infer<typeof examUpdateSchema>;
export type NoteCreateInput = z.infer<typeof noteCreateSchema>;
export type NoteUpdateInput = z.infer<typeof noteUpdateSchema>;
export type QuizQuestionCreateInput = z.infer<typeof quizQuestionCreateSchema>;
export type QuizAttemptCreateInput = z.infer<typeof quizAttemptCreateSchema>;
export type SetupInput = z.infer<typeof setupSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
