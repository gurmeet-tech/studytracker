import { randomUUID } from "node:crypto";
import { addDays, dateKey, dateKeyFromIso } from "../dates";
import { AppError, ConflictError, NotFoundError, ValidationError } from "../errors";
import { buildPlan, makeDedupeKey, type PlanSuggestion } from "../plan";
import { STARTER_SUBJECTS } from "../seed";
import type {
  Chapter,
  Database,
  DailyCommit,
  Exam,
  Note,
  Profile,
  QuizAttempt,
  QuizQuestion,
  StudySession,
  Subject,
  Task,
  TaskKind,
  TaskPriority,
  TaskSource,
} from "../types";
import type {
  ChapterCreateInput,
  ChapterUpdateInput,
  ExamCreateInput,
  ExamUpdateInput,
  NoteCreateInput,
  NoteUpdateInput,
  ProfileUpdateInput,
  QuizAttemptCreateInput,
  QuizQuestionCreateInput,
  SessionCreateInput,
  SetupInput,
  SubjectCreateInput,
  SubjectUpdateInput,
  TaskCreateInput,
  TaskUpdateInput,
} from "../validation";

const nowIso = (): string => new Date().toISOString();
const newId = (): string => randomUUID();
const todayKey = (): string => dateKey(new Date());

export function getProfile(db: Database): Profile {
  return db.profile;
}

export function updateProfile(db: Database, input: ProfileUpdateInput): Profile {
  const profile = db.profile;
  if (input.name !== undefined) profile.name = input.name;
  if (input.level !== undefined) profile.level = input.level;
  if (input.school !== undefined) profile.school = input.school;
  if (input.targetExamDate !== undefined) profile.targetExamDate = input.targetExamDate;
  if (input.dailyTargets !== undefined) profile.dailyTargets = input.dailyTargets;
  profile.updatedAt = nowIso();
  return profile;
}

function findSubject(db: Database, id: string): Subject {
  const subject = db.subjects.find((item) => item.id === id);
  if (!subject) throw new NotFoundError("Subject not found");
  return subject;
}

function findChapter(db: Database, id: string): Chapter {
  const chapter = db.chapters.find((item) => item.id === id);
  if (!chapter) throw new NotFoundError("Chapter not found");
  return chapter;
}

function findTask(db: Database, id: string): Task {
  const task = db.tasks.find((item) => item.id === id);
  if (!task) throw new NotFoundError("Task not found");
  return task;
}

function findExam(db: Database, id: string): Exam {
  const exam = db.exams.find((item) => item.id === id);
  if (!exam) throw new NotFoundError("Exam not found");
  return exam;
}

function findNote(db: Database, id: string): Note {
  const note = db.notes.find((item) => item.id === id);
  if (!note) throw new NotFoundError("Note not found");
  return note;
}

function normaliseName(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function resolveChapterSubject(
  db: Database,
  subjectId: string | null | undefined,
  chapterId: string | null | undefined,
): { subjectId: string | null; chapter: Chapter | null } {
  const chapter = chapterId ? findChapter(db, chapterId) : null;
  if (chapter) {
    if (subjectId && subjectId !== chapter.subjectId) {
      throw new ValidationError("That chapter does not belong to the selected subject.");
    }
    findSubject(db, chapter.subjectId);
    return { subjectId: chapter.subjectId, chapter };
  }
  if (subjectId) findSubject(db, subjectId);
  return { subjectId: subjectId ?? null, chapter: null };
}

export function createSubject(db: Database, input: SubjectCreateInput): Subject {
  if (db.subjects.some((subject) => normaliseName(subject.name) === normaliseName(input.name))) {
    throw new ConflictError("A subject with that name already exists.");
  }
  const now = nowIso();
  const subject: Subject = {
    id: newId(),
    name: input.name.trim(),
    color: input.color,
    order: db.subjects.length,
    targetMinutes: input.targetMinutes ?? null,
    targetQuestions: input.targetQuestions ?? null,
    createdAt: now,
    updatedAt: now,
  };
  db.subjects.push(subject);
  return subject;
}

export function updateSubject(db: Database, id: string, input: SubjectUpdateInput): Subject {
  const subject = findSubject(db, id);
  if (input.name !== undefined) {
    const clash = db.subjects.some(
      (item) => item.id !== id && normaliseName(item.name) === normaliseName(input.name!),
    );
    if (clash) throw new ConflictError("Another subject already uses that name.");
    subject.name = input.name;
  }
  if (input.color !== undefined) subject.color = input.color;
  if (input.targetMinutes !== undefined) subject.targetMinutes = input.targetMinutes;
  if (input.targetQuestions !== undefined) subject.targetQuestions = input.targetQuestions;
  if (input.order !== undefined) subject.order = input.order;
  subject.updatedAt = nowIso();
  return subject;
}

export function deleteSubject(db: Database, id: string): { removedChapters: number; removedSessions: number } {
  findSubject(db, id);
  const chapterIds = new Set(
    db.chapters.filter((chapter) => chapter.subjectId === id).map((chapter) => chapter.id),
  );
  const removedSessions = db.sessions.filter((session) => session.subjectId === id).length;

  db.chapters = db.chapters.filter((chapter) => chapter.subjectId !== id);
  db.tasks = db.tasks.filter(
    (task) =>
      task.subjectId !== id && !(task.chapterId && chapterIds.has(task.chapterId)),
  );
  db.sessions = db.sessions.filter((session) => session.subjectId !== id);
  db.exams = db.exams.map((exam) =>
    exam.subjectId === id ? { ...exam, subjectId: null, updatedAt: nowIso() } : exam,
  );
  db.notes = db.notes.map((note) => {
    if (note.subjectId !== id && !(note.chapterId && chapterIds.has(note.chapterId))) return note;
    return {
      ...note,
      subjectId: note.subjectId === id ? null : note.subjectId,
      chapterId: note.chapterId && chapterIds.has(note.chapterId) ? null : note.chapterId,
      updatedAt: nowIso(),
    };
  });
  db.quizQuestions = db.quizQuestions.filter((question) => question.subjectId !== id);
  db.quizAttempts = db.quizAttempts.filter((attempt) => attempt.subjectId !== id);
  db.subjects = db.subjects.filter((subject) => subject.id !== id);
  return { removedChapters: chapterIds.size, removedSessions };
}

function normaliseChapterState(
  status: Chapter["status"],
  progress: number,
): { status: Chapter["status"]; progress: number } {
  if (status === "completed") return { status: "completed", progress: 100 };
  if (status === "not_started") return { status: "not_started", progress: 0 };
  return { status: "in_progress", progress: Math.max(1, Math.min(99, progress)) };
}

export function createChapter(db: Database, input: ChapterCreateInput): Chapter {
  findSubject(db, input.subjectId);
  if (
    db.chapters.some(
      (chapter) =>
        chapter.subjectId === input.subjectId && normaliseName(chapter.name) === normaliseName(input.name),
    )
  ) {
    throw new ConflictError("That chapter already exists in this subject.");
  }
  const siblings = db.chapters.filter((chapter) => chapter.subjectId === input.subjectId);
  const order = input.order ?? (siblings.length ? Math.max(...siblings.map((c) => c.order)) + 1 : 0);
  const state = normaliseChapterState(input.status, input.progress ?? 0);
  const now = nowIso();
  const chapter: Chapter = {
    id: newId(),
    subjectId: input.subjectId,
    name: input.name.trim(),
    status: state.status,
    progress: state.progress,
    notes: input.notes,
    order,
    completedAt: state.status === "completed" ? now : null,
    createdAt: now,
    updatedAt: now,
  };
  db.chapters.push(chapter);
  if (chapter.status === "completed") {
    ensureQuizTask(db, chapter, chapter.subjectId);
  }
  return chapter;
}

function ensureQuizTask(db: Database, chapter: Chapter, subjectId: string): void {
  const dueDate = addDays(todayKey(), 2);
  const title = `Self-test: ${chapter.name}`;
  const dedupeKey = makeDedupeKey({ title, subjectId, dueDate });
  const exists = db.tasks.some((task) => task.dedupeKey === dedupeKey && task.status === "pending");
  if (exists) return;
  const now = nowIso();
  db.tasks.push({
    id: newId(),
    title,
    subjectId,
    chapterId: chapter.id,
    dueDate,
    priority: "medium",
    status: "pending",
    kind: "quiz",
    notes: "Auto-scheduled after you completed this chapter. Test yourself before it fades.",
    source: "system",
    dedupeKey,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  });
}

export function updateChapter(db: Database, id: string, input: ChapterUpdateInput): Chapter {
  const chapter = findChapter(db, id);
  const wasCompleted = chapter.status === "completed";

  if (input.name !== undefined) {
    const clash = db.chapters.some(
      (item) =>
        item.id !== id &&
        item.subjectId === chapter.subjectId &&
        normaliseName(item.name) === normaliseName(input.name!),
    );
    if (clash) throw new ConflictError("Another chapter in this subject already uses that name.");
    chapter.name = input.name;
  }
  if (input.notes !== undefined) chapter.notes = input.notes;
  if (input.order !== undefined) chapter.order = input.order;

  if (input.status !== undefined || input.progress !== undefined) {
    const status = input.status ?? chapter.status;
    const progress = input.progress ?? chapter.progress;
    const state = normaliseChapterState(status, progress);
    chapter.status = state.status;
    chapter.progress = state.progress;
  }

  if (chapter.status === "completed" && !wasCompleted) {
    chapter.completedAt = nowIso();
    ensureQuizTask(db, chapter, chapter.subjectId);
  } else if (chapter.status !== "completed" && wasCompleted) {
    chapter.completedAt = null;
  }

  chapter.updatedAt = nowIso();
  return chapter;
}

export function deleteChapter(db: Database, id: string): { removedQuizQuestions: number } {
  const chapter = findChapter(db, id);
  db.tasks = db.tasks.map((task) =>
    task.chapterId === id ? { ...task, chapterId: null, updatedAt: nowIso() } : task,
  );
  db.sessions = db.sessions.map((session) =>
    session.chapterId === id ? { ...session, chapterId: null } : session,
  );
  db.notes = db.notes.map((note) =>
    note.chapterId === id ? { ...note, chapterId: null, updatedAt: nowIso() } : note,
  );
  const removedQuizQuestions = db.quizQuestions.filter(
    (question) => question.chapterId === id,
  ).length;
  db.quizQuestions = db.quizQuestions.filter((question) => question.chapterId !== id);
  db.quizAttempts = db.quizAttempts.filter((attempt) => attempt.chapterId !== id);
  db.chapters = db.chapters.filter((chapterItem) => chapterItem.id !== chapter.id);
  return { removedQuizQuestions };
}

interface CreateTaskOptions {
  source?: TaskSource;
  dedupeKey?: string;
  allowDuplicate?: boolean;
  priorityOverride?: TaskPriority;
  kindOverride?: TaskKind;
}

export function createTask(db: Database, input: TaskCreateInput, options: CreateTaskOptions = {}): Task {
  const { subjectId, chapter } = resolveChapterSubject(db, input.subjectId, input.chapterId);
  const dedupeKey = options.dedupeKey ?? makeDedupeKey({ title: input.title, subjectId, dueDate: input.dueDate });
  if (!options.allowDuplicate) {
    const duplicate = db.tasks.find(
      (task) => task.dedupeKey === dedupeKey && task.status === "pending",
    );
    if (duplicate) {
      throw new ConflictError("An identical pending task already exists.", {
        taskId: duplicate.id,
      });
    }
  }
  const now = nowIso();
  const task: Task = {
    id: newId(),
    title: input.title.trim(),
    subjectId,
    chapterId: chapter?.id ?? null,
    dueDate: input.dueDate,
    priority: options.priorityOverride ?? input.priority,
    status: "pending",
    kind: options.kindOverride ?? input.kind,
    notes: input.notes,
    source: options.source ?? "manual",
    dedupeKey,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  db.tasks.push(task);
  return task;
}

export function createQuickPrepTasks(
  db: Database,
  inputs: TaskCreateInput[],
): { created: Task[]; skipped: number } {
  const created: Task[] = [];
  let skipped = 0;

  for (const input of inputs) {
    try {
      created.push(createTask(db, input, { source: "plan" }));
    } catch (error) {
      if (error instanceof ConflictError) {
        skipped += 1;
        continue;
      }
      throw error;
    }
  }

  return { created, skipped };
}

export function updateTask(db: Database, id: string, input: TaskUpdateInput): Task {
  const task = findTask(db, id);
  const nextSubjectId = input.subjectId !== undefined ? input.subjectId : task.subjectId;
  const nextChapterId = input.chapterId !== undefined ? input.chapterId : task.chapterId;
  const resolved = resolveChapterSubject(db, nextSubjectId, nextChapterId);
  const nextTitle = input.title ?? task.title;
  const nextDueDate = input.dueDate ?? task.dueDate;
  const nextDedupe = makeDedupeKey({
    title: nextTitle,
    subjectId: resolved.subjectId,
    dueDate: nextDueDate,
  });
  const nextStatus = input.status ?? task.status;

  if (nextStatus === "pending") {
    const clash = db.tasks.find(
      (item) => item.id !== id && item.dedupeKey === nextDedupe && item.status === "pending",
    );
    if (clash) throw new ConflictError("An identical pending task already exists.", { taskId: clash.id });
  }

  task.title = nextTitle.trim();
  task.subjectId = resolved.subjectId;
  task.chapterId = resolved.chapter?.id ?? null;
  task.dueDate = nextDueDate;
  task.dedupeKey = nextDedupe;
  if (input.priority !== undefined) task.priority = input.priority;
  if (input.kind !== undefined) task.kind = input.kind;
  if (input.notes !== undefined) task.notes = input.notes;

  if (input.status !== undefined && input.status !== task.status) {
    task.status = input.status;
    task.completedAt = input.status === "completed" ? nowIso() : null;
  }
  task.updatedAt = nowIso();
  return task;
}

export function setTaskStatus(db: Database, id: string, status: Task["status"]): Task {
  if (status !== "pending" && status !== "completed") {
    throw new ValidationError("Task status must be pending or completed.");
  }
  return updateTask(db, id, { status });
}

export function deleteTask(db: Database, id: string): void {
  findTask(db, id);
  db.tasks = db.tasks.filter((task) => task.id !== id);
}

export function createSession(db: Database, input: SessionCreateInput): StudySession {
  const { subjectId, chapter } = resolveChapterSubject(db, input.subjectId, input.chapterId);
  if (!subjectId) throw new ValidationError("A study session needs a subject.");
  if (input.dateKey > todayKey()) {
    throw new ValidationError("Study sessions cannot be logged for a future date.");
  }
  const started = new Date(input.startedAt).getTime();
  const ended = new Date(input.endedAt).getTime();
  if (ended < started) throw new ValidationError("The session cannot end before it started.");
  const wallClock = ended - started;
  if (input.durationMs > wallClock + 5 * 60_000) {
    throw new ValidationError("Recorded duration is longer than the session time window.");
  }
  const session: StudySession = {
    id: newId(),
    subjectId,
    chapterId: chapter?.id ?? null,
    startedAt: new Date(started).toISOString(),
    endedAt: new Date(ended).toISOString(),
    durationMs: Math.max(1000, Math.round(input.durationMs)),
    dateKey: input.dateKey,
    questionsSolved: Math.max(0, Math.round(input.questionsSolved)),
    notes: input.notes,
    createdAt: nowIso(),
  };
  db.sessions.push(session);
  return session;
}

export function deleteSession(db: Database, id: string): void {
  const exists = db.sessions.some((session) => session.id === id);
  if (!exists) throw new NotFoundError("Session not found");
  db.sessions = db.sessions.filter((session) => session.id !== id);
}

export function createExam(db: Database, input: ExamCreateInput): Exam {
  if (input.subjectId) findSubject(db, input.subjectId);
  const now = nowIso();
  const exam: Exam = {
    id: newId(),
    title: input.title.trim(),
    subjectId: input.subjectId ?? null,
    date: input.date,
    startTime: input.startTime ?? null,
    type: input.type,
    notes: input.notes,
    createdAt: now,
    updatedAt: now,
  };
  db.exams.push(exam);
  return exam;
}

export function updateExam(db: Database, id: string, input: ExamUpdateInput): Exam {
  const exam = findExam(db, id);
  if (input.subjectId !== undefined && input.subjectId) findSubject(db, input.subjectId);
  if (input.title !== undefined) exam.title = input.title;
  if (input.subjectId !== undefined) exam.subjectId = input.subjectId;
  if (input.date !== undefined) exam.date = input.date;
  if (input.startTime !== undefined) exam.startTime = input.startTime;
  if (input.type !== undefined) exam.type = input.type;
  if (input.notes !== undefined) exam.notes = input.notes;
  exam.updatedAt = nowIso();
  return exam;
}

export function deleteExam(db: Database, id: string): void {
  findExam(db, id);
  db.exams = db.exams.filter((exam) => exam.id !== id);
}

export function createNote(db: Database, input: NoteCreateInput): Note {
  const { subjectId, chapter } = resolveChapterSubject(db, input.subjectId, input.chapterId);
  const now = nowIso();
  const note: Note = {
    id: newId(),
    title: input.title.trim(),
    content: input.content,
    subjectId,
    chapterId: chapter?.id ?? null,
    tags: [...new Set(input.tags.map((tag) => tag.trim()).filter(Boolean))],
    createdAt: now,
    updatedAt: now,
  };
  db.notes.push(note);
  return note;
}

export function updateNote(db: Database, id: string, input: NoteUpdateInput): Note {
  const note = findNote(db, id);
  if (input.subjectId !== undefined || input.chapterId !== undefined) {
    const resolved = resolveChapterSubject(
      db,
      input.subjectId !== undefined ? input.subjectId : note.subjectId,
      input.chapterId !== undefined ? input.chapterId : note.chapterId,
    );
    note.subjectId = resolved.subjectId;
    note.chapterId = resolved.chapter?.id ?? null;
  }
  if (input.title !== undefined) note.title = input.title;
  if (input.content !== undefined) note.content = input.content;
  if (input.tags !== undefined) {
    note.tags = [...new Set(input.tags.map((tag) => tag.trim()).filter(Boolean))];
  }
  note.updatedAt = nowIso();
  return note;
}

export function deleteNote(db: Database, id: string): void {
  findNote(db, id);
  db.notes = db.notes.filter((note) => note.id !== id);
}

export function createQuizQuestion(db: Database, input: QuizQuestionCreateInput): QuizQuestion {
  const chapter = findChapter(db, input.chapterId);
  if (chapter.subjectId !== input.subjectId) {
    throw new ValidationError("That chapter does not belong to the selected subject.");
  }
  const question: QuizQuestion = {
    id: newId(),
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    prompt: input.prompt,
    options: input.options,
    correctIndex: input.correctIndex,
    explanation: input.explanation,
    createdAt: nowIso(),
  };
  db.quizQuestions.push(question);
  return question;
}

export function deleteQuizQuestion(db: Database, id: string): void {
  const exists = db.quizQuestions.some((question) => question.id === id);
  if (!exists) throw new NotFoundError("Question not found");
  db.quizQuestions = db.quizQuestions.filter((question) => question.id !== id);
}

export function createQuizAttempt(db: Database, input: QuizAttemptCreateInput): QuizAttempt {
  const chapter = findChapter(db, input.chapterId);
  const chapterQuestions = db.quizQuestions.filter((question) => question.chapterId === chapter.id);
  if (chapterQuestions.length === 0) {
    throw new ValidationError("This chapter has no quiz questions yet.");
  }
  const seen = new Set<string>();
  let correct = 0;
  for (const answer of input.answers) {
    if (seen.has(answer.questionId)) {
      throw new ValidationError("Each question can only be answered once.");
    }
    seen.add(answer.questionId);
    const question = chapterQuestions.find((item) => item.id === answer.questionId);
    if (!question) {
      throw new ValidationError("One of the answers refers to an unknown question.");
    }
    if (question.correctIndex === answer.selectedIndex) correct += 1;
  }
  // Score the whole chapter set, never just the subset that was answered, so a
  // partial submission cannot inflate the percentage.
  if (seen.size !== chapterQuestions.length) {
    throw new ValidationError("Answer every question in the chapter before submitting.");
  }
  const attempt: QuizAttempt = {
    id: newId(),
    subjectId: chapter.subjectId,
    chapterId: chapter.id,
    total: chapterQuestions.length,
    correct,
    answers: input.answers.map((answer) => answer.selectedIndex),
    dateKey: input.dateKey,
    takenAt: nowIso(),
  };
  db.quizAttempts.push(attempt);
  return attempt;
}

/** Idempotent day commit: recomputes the snapshot server-side. */
export function createCommit(db: Database, dateKeyValue: string): DailyCommit {
  const existing = db.commits.find((commit) => commit.dateKey === dateKeyValue);
  if (existing) return existing;

  const sessions = db.sessions.filter((session) => session.dateKey === dateKeyValue);
  const minutes = Math.round(sessions.reduce((sum, session) => sum + session.durationMs / 60_000, 0));
  const questions = sessions.reduce((sum, session) => sum + session.questionsSolved, 0);
  const tasksCompleted = db.tasks.filter(
    (task) => task.completedAt && dateKeyFromIso(task.completedAt) === dateKeyValue,
  ).length;
  const chaptersCompleted = db.chapters.filter(
    (chapter) => chapter.completedAt && dateKeyFromIso(chapter.completedAt) === dateKeyValue,
  ).length;

  const commit: DailyCommit = {
    id: newId(),
    dateKey: dateKeyValue,
    committedAt: nowIso(),
    minutes,
    questions,
    tasksCompleted,
    chaptersCompleted,
  };
  db.commits.push(commit);
  return commit;
}

export function setupProfile(
  db: Database,
  input: SetupInput,
): { profile: Profile; createdSubjects: number; createdChapters: number; createdTasks: number } {
  const now = nowIso();
  if (db.profile.setupComplete) {
    // Onboarding is not allowed to wipe an existing workspace.
    updateProfile(db, {
      name: input.name,
      level: input.level,
      school: input.school,
      targetExamDate: input.targetExamDate ?? null,
      dailyTargets: input.dailyTargets,
    });
    return { profile: db.profile, createdSubjects: 0, createdChapters: 0, createdTasks: 0 };
  }

  const names = new Set(input.subjects.map((subject) => normaliseName(subject.name)));
  if (names.size !== input.subjects.length) {
    throw new ValidationError("Subject names must be unique.");
  }

  input.subjects.forEach((definition, index) => {
    const subject: Subject = {
      id: newId(),
      name: definition.name.trim(),
      color: definition.color,
      order: index,
      targetMinutes: definition.targetMinutes > 0 ? definition.targetMinutes : null,
      targetQuestions: definition.targetQuestions > 0 ? definition.targetQuestions : null,
      createdAt: now,
      updatedAt: now,
    };
    db.subjects.push(subject);

    if (definition.loadStarterChapters) {
      const starter = STARTER_SUBJECTS.find(
        (item) => normaliseName(item.name) === normaliseName(definition.name),
      );
      starter?.chapters.forEach((chapterName, chapterIndex) => {
        db.chapters.push({
          id: newId(),
          subjectId: subject.id,
          name: chapterName,
          status: "not_started",
          progress: 0,
          notes: "",
          order: chapterIndex,
          completedAt: null,
          createdAt: now,
          updatedAt: now,
        });
      });
    }
  });

  db.profile = {
    ...db.profile,
    name: input.name.trim(),
    level: input.level,
    school: input.school.trim(),
    targetExamDate: input.targetExamDate ?? null,
    dailyTargets: input.dailyTargets,
    setupComplete: true,
    updatedAt: now,
  };

  // A realistic first day: one chapter from each core subject today, next tomorrow.
  const coreIds = db.subjects
    .filter((subject) => (subject.targetMinutes ?? 0) > 0)
    .map((subject) => subject.id);
  const seedSubjectIds = coreIds.length ? coreIds : db.subjects.slice(0, 3).map((subject) => subject.id);
  let createdTasks = 0;
  seedSubjectIds.slice(0, 3).forEach((subjectId, index) => {
    const chapters = db.chapters
      .filter((chapter) => chapter.subjectId === subjectId)
      .sort((a, b) => a.order - b.order);
    chapters.slice(0, 2).forEach((chapter, chapterIndex) => {
      const dueDate = addDays(todayKey(), chapterIndex);
      const title = `Study ${chapter.name}`;
      createTask(
        db,
        {
          title,
          subjectId,
          chapterId: chapter.id,
          dueDate,
          priority: chapterIndex === 0 ? "high" : "medium",
          kind: "study",
          notes: "Starter task generated from your level assessment. Edit or delete it freely.",
        },
        { source: "system", allowDuplicate: true },
      );
      createdTasks += 1;
    });
    void index;
  });

  return {
    profile: db.profile,
    createdSubjects: db.subjects.length,
    createdChapters: db.chapters.length,
    createdTasks,
  };
}

export function getPlanSuggestions(db: Database, today: string): PlanSuggestion[] {
  return buildPlan(
    {
      level: db.profile.level,
      subjects: db.subjects,
      chapters: db.chapters,
      exams: db.exams,
      targets: db.profile.dailyTargets,
      today,
    },
    12,
  );
}

export function acceptPlan(
  db: Database,
  dedupeKeys: string[],
  today: string,
): { created: Task[]; skipped: number } {
  const suggestions = getPlanSuggestions(db, today);
  const wanted = new Set(dedupeKeys);
  const created: Task[] = [];
  let skipped = 0;
  for (const suggestion of suggestions) {
    if (!wanted.has(suggestion.dedupeKey)) continue;
    const duplicate = db.tasks.some(
      (task) => task.dedupeKey === suggestion.dedupeKey && task.status === "pending",
    );
    if (duplicate) {
      skipped += 1;
      continue;
    }
    const task = createTask(
      db,
      {
        title: suggestion.title,
        subjectId: suggestion.subjectId,
        chapterId: suggestion.chapterId,
        dueDate: suggestion.dueDate,
        priority: suggestion.priority,
        kind: suggestion.kind,
        notes: suggestion.reason,
      },
      {
        source: "plan",
        dedupeKey: suggestion.dedupeKey,
        priorityOverride: suggestion.priority,
        kindOverride: suggestion.kind,
      },
    );
    created.push(task);
  }
  if (wanted.size !== created.length + skipped) {
    throw new AppError("The plan changed while you were adding tasks. Refresh and try again.", 409, "PLAN_STALE");
  }
  return { created, skipped };
}
