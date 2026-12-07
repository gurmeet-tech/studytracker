"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { useMutation } from "@/components/ui/useMutation";
import SpringCheck from "@/components/reactbits/SpringCheck";
import { api } from "@/lib/client";
import { addDays, formatDateKey } from "@/lib/dates";
import type { Chapter, Subject, Task, TaskKind, TaskPriority } from "@/lib/types";

interface TasksWorkspaceProps {
  tasks: Task[];
  subjects: Subject[];
  chapters: Chapter[];
  today: string;
}

type StatusFilter = "all" | "pending" | "completed";
type DueFilter = "all" | "overdue" | "today" | "week";

interface TaskForm {
  title: string;
  subjectId: string;
  chapterId: string;
  dueDate: string;
  priority: TaskPriority;
  kind: TaskKind;
  notes: string;
}

const PRIORITY_WEIGHT: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };

const KIND_OPTIONS: Array<{ value: TaskKind; label: string }> = [
  { value: "study", label: "Study" },
  { value: "practice", label: "Practice" },
  { value: "revision", label: "Revision" },
  { value: "quiz", label: "Self-test" },
  { value: "custom", label: "Custom" },
];

function emptyForm(today: string): TaskForm {
  return {
    title: "",
    subjectId: "",
    chapterId: "",
    dueDate: today,
    priority: "medium",
    kind: "study",
    notes: "",
  };
}

export function TasksWorkspace({ tasks, subjects, chapters, today }: TasksWorkspaceProps) {
  const { busy, error, run, reset, setError } = useMutation();
  const [status, setStatus] = useState<StatusFilter>("pending");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [dueFilter, setDueFilter] = useState<DueFilter>("all");
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskForm>(emptyForm(today));
  const [pendingToggle, setPendingToggle] = useState<string | null>(null);

  const subjectById = useMemo(
    () => new Map(subjects.map((subject) => [subject.id, subject])),
    [subjects],
  );
  const chapterById = useMemo(
    () => new Map(chapters.map((chapter) => [chapter.id, chapter])),
    [chapters],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks
      .filter((task) => (status === "all" ? true : task.status === status))
      .filter((task) => (subjectFilter === "all" ? true : task.subjectId === subjectFilter))
      .filter((task) => {
        if (dueFilter === "overdue") return task.status === "pending" && task.dueDate < today;
        if (dueFilter === "today") return task.dueDate === today;
        if (dueFilter === "week") return task.dueDate >= today && task.dueDate <= addDays(today, 7);
        return true;
      })
      .filter((task) => {
        if (!query) return true;
        const subject = task.subjectId ? subjectById.get(task.subjectId)?.name ?? "" : "";
        return `${task.title} ${task.notes} ${subject}`.toLowerCase().includes(query);
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === "completed" ? 1 : -1;
        if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (PRIORITY_WEIGHT[a.priority] !== PRIORITY_WEIGHT[b.priority]) {
          return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
        }
        return a.createdAt.localeCompare(b.createdAt);
      });
  }, [tasks, status, subjectFilter, dueFilter, search, today, subjectById]);

  const overdueCount = tasks.filter(
    (task) => task.status === "pending" && task.dueDate < today,
  ).length;
  const pendingCount = tasks.filter((task) => task.status === "pending").length;
  const completedCount = tasks.filter((task) => task.status === "completed").length;
  const formChapters = chapters
    .filter((chapter) => !form.subjectId || chapter.subjectId === form.subjectId)
    .sort((a, b) => a.order - b.order);

  function openAdd() {
    reset();
    setForm({ ...emptyForm(today), chapterId: "" });
    setAddOpen(true);
  }

  function openEdit(task: Task) {
    reset();
    setForm({
      title: task.title,
      subjectId: task.subjectId ?? "",
      chapterId: task.chapterId ?? "",
      dueDate: task.dueDate,
      priority: task.priority,
      kind: task.kind,
      notes: task.notes,
    });
    setEditing(task);
  }

  function createPayload(formValue: TaskForm) {
    return {
      title: formValue.title.trim(),
      subjectId: formValue.subjectId || null,
      chapterId: formValue.chapterId || null,
      dueDate: formValue.dueDate,
      priority: formValue.priority,
      kind: formValue.kind,
      notes: formValue.notes,
    };
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) {
      setError("Give the task a title.");
      return;
    }
    const done = await run(() => api.post("/api/tasks", createPayload(form)), {
      successMessage: "Task created.",
    });
    if (done) setAddOpen(false);
  }

  async function update(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    if (!form.title.trim()) {
      setError("Give the task a title.");
      return;
    }
    const done = await run(
      () => api.patch(`/api/tasks/${editing.id}`, createPayload(form)),
      { successMessage: "Task updated." },
    );
    if (done) setEditing(null);
  }

  async function toggle(task: Task) {
    setPendingToggle(task.id);
    await run(() =>
      api.patch(`/api/tasks/${task.id}`, {
        status: task.status === "completed" ? "pending" : "completed",
      }),
    );
    setPendingToggle(null);
  }

  async function remove() {
    if (!deleting) return;
    const done = await run(() => api.delete(`/api/tasks/${deleting.id}`), {
      successMessage: "Task deleted.",
    });
    if (done) setDeleting(null);
  }

  function group(task: Task): "overdue" | "today" | "upcoming" | "completed" {
    if (task.status === "completed") return "completed";
    if (task.dueDate < today) return "overdue";
    if (task.dueDate === today) return "today";
    return "upcoming";
  }

  const groups: Array<{ key: ReturnType<typeof group>; title: string; items: Task[] }> = [
    { key: "overdue", title: "Overdue", items: filtered.filter((task) => group(task) === "overdue") },
    { key: "today", title: "Due today", items: filtered.filter((task) => group(task) === "today") },
    { key: "upcoming", title: "Upcoming", items: filtered.filter((task) => group(task) === "upcoming") },
    { key: "completed", title: "Completed", items: filtered.filter((task) => group(task) === "completed") },
  ];

  return (
    <>
      <div className="between wrap">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="lead mt-xs">
            One list for everything you owe your future self. Duplicate pending tasks are rejected.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Icon name="plus" size={15} /> New task
        </Button>
      </div>

      <div className="card mt-lg" style={{ padding: 16 }}>
        <div className="between wrap" style={{ gap: 10 }}>
          <div className="tabs" role="tablist" aria-label="Task status">
            {(["pending", "completed", "all"] as StatusFilter[]).map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={status === value}
                className={`tab${status === value ? " tab-active" : ""}`}
                onClick={() => setStatus(value)}
              >
                {value === "pending"
                  ? `Pending (${pendingCount})`
                  : value === "completed"
                    ? `Completed (${completedCount})`
                    : `All (${tasks.length})`}
              </button>
            ))}
          </div>
          <div className="row wrap" style={{ gap: 8 }}>
            <label className="field" style={{ minWidth: 140 }}>
              <span className="tiny muted">Subject</span>
              <select
                className="select input-sm"
                value={subjectFilter}
                onChange={(event) => setSubjectFilter(event.target.value)}
              >
                <option value="all">All subjects</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field" style={{ minWidth: 130 }}>
              <span className="tiny muted">Deadline</span>
              <select
                className="select input-sm"
                value={dueFilter}
                onChange={(event) => setDueFilter(event.target.value as DueFilter)}
              >
                <option value="all">Any time</option>
                <option value="overdue">Overdue</option>
                <option value="today">Today</option>
                <option value="week">Next 7 days</option>
              </select>
            </label>
            <label className="field" style={{ minWidth: 160 }}>
              <span className="tiny muted">Search</span>
              <input
                className="input input-sm"
                type="search"
                placeholder="Title or note…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>
        </div>
      </div>

      {overdueCount > 0 && status !== "completed" ? (
        <div className="alert mt-md">
          <div className="row" style={{ gap: 8 }}>
            <Icon name="alert" size={15} />
            <span>
              {overdueCount} overdue task{overdueCount === 1 ? "" : "s"}. Reschedule or finish them
              first — the plan generator prioritises what you already promised.
            </span>
          </div>
        </div>
      ) : null}

      {error ? <div className="alert mt-md">{error}</div> : null}

      <div className="mt-lg">
        {filtered.length === 0 ? (
          <div className="empty">
            <strong>No tasks match this view.</strong>
            <span className="small">
              {tasks.length === 0
                ? "Create your first task, or add suggestions from the plan."
                : "Try changing the filters."}
            </span>
            <div className="row mt-sm" style={{ justifyContent: "center" }}>
              <Button onClick={openAdd} size="sm">
                Add task
              </Button>
            </div>
          </div>
        ) : (
          <div className="stack" style={{ gap: 22 }}>
            {groups
              .filter((groupItem) => groupItem.items.length > 0)
              .map((groupItem) => (
                <section key={groupItem.key}>
                  <div className="between" style={{ marginBottom: 8 }}>
                    <h2 className="eyebrow" style={{ color: groupItem.key === "overdue" ? "var(--rose)" : undefined }}>
                      {groupItem.title} · {groupItem.items.length}
                    </h2>
                  </div>
                  <div className="card" style={{ padding: "4px 18px" }}>
                    {groupItem.items.map((task) => {
                      const subject = task.subjectId ? subjectById.get(task.subjectId) : null;
                      const chapter = task.chapterId ? chapterById.get(task.chapterId) : null;
                      const isBusy = busy && pendingToggle === task.id;
                      return (
                        <div key={task.id} className="list-row" style={{ opacity: isBusy ? 0.55 : 1 }}>
                          <div style={{ paddingTop: 2 }}>
                            <SpringCheck
                              label=""
                              ariaLabel={`Toggle ${task.title}`}
                              checked={task.status === "completed"}
                              strike="none"
                              boxSize={22}
                              disabled={isBusy}
                              onChange={() => void toggle(task)}
                            />
                          </div>
                          <div className="grow">
                            <div className="between wrap" style={{ gap: 8 }}>
                              <div className="row wrap" style={{ gap: 7 }}>
                                <span
                                  style={{
                                    fontSize: 14,
                                    fontWeight: 500,
                                    textDecoration: task.status === "completed" ? "line-through" : "none",
                                    opacity: task.status === "completed" ? 0.55 : 1,
                                  }}
                                >
                                  {task.title}
                                </span>
                                {task.priority === "high" && task.status === "pending" ? (
                                  <span className="badge badge-yellow">High</span>
                                ) : null}
                                {task.source === "system" || task.source === "plan" ? (
                                  <span className="badge" style={{ fontSize: 10 }}>
                                    {task.source}
                                  </span>
                                ) : null}
                              </div>
                              <div className="row" style={{ gap: 2 }}>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  onClick={() => openEdit(task)}
                                  aria-label={`Edit ${task.title}`}
                                >
                                  <Icon name="edit" size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  onClick={() => {
                                    reset();
                                    setDeleting(task);
                                  }}
                                  aria-label={`Delete ${task.title}`}
                                >
                                  <Icon name="trash" size={13} />
                                </button>
                              </div>
                            </div>
                            <div className="row wrap tiny muted mt-xs" style={{ gap: 10 }}>
                              {subject ? (
                                <span className="row" style={{ gap: 5 }}>
                                  <span className="dot" style={{ background: subject.color, width: 6, height: 6 }} />
                                  {subject.name}
                                </span>
                              ) : (
                                <span>General</span>
                              )}
                              {chapter ? <span>· {chapter.name}</span> : null}
                              <span>
                                ·{" "}
                                {task.dueDate === today
                                  ? "Due today"
                                  : task.dueDate < today
                                    ? `Overdue since ${formatDateKey(task.dueDate)}`
                                    : `Due ${formatDateKey(task.dueDate)}`}
                              </span>
                              <span className="chip" style={{ padding: "1px 7px", fontSize: 10 }}>
                                {task.kind}
                              </span>
                            </div>
                            {task.notes ? (
                              <p className="tiny muted mt-xs" style={{ maxWidth: "80ch" }}>
                                {task.notes}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
          </div>
        )}
      </div>

      <Modal
        open={addOpen}
        title="New task"
        subtitle="Give it a deadline you can actually meet."
        onClose={() => setAddOpen(false)}
      >
        <TaskFields
          form={form}
          setForm={setForm}
          subjects={subjects}
          chapters={formChapters}
          busy={busy}
          error={error}
          submitLabel="Create task"
          onSubmit={create}
        />
      </Modal>

      <Modal
        open={Boolean(editing)}
        title="Edit task"
        subtitle="Changes are saved immediately."
        onClose={() => setEditing(null)}
      >
        <TaskFields
          form={form}
          setForm={setForm}
          subjects={subjects}
          chapters={formChapters}
          busy={busy}
          error={error}
          submitLabel="Save changes"
          onSubmit={update}
        />
      </Modal>

      <Modal
        open={Boolean(deleting)}
        title={`Delete “${deleting?.title ?? "task"}”?`}
        subtitle="This removes the task permanently."
        onClose={() => setDeleting(null)}
      >
        <p className="small muted">
          Study sessions and chapters are not affected. Completed work in analytics stays.
        </p>
        {error ? <div className="alert mt-sm">{error}</div> : null}
        <div className="row mt-md" style={{ justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={() => setDeleting(null)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void remove()} disabled={busy}>
            {busy ? <span className="spinner" /> : <Icon name="trash" size={14} />}
            Delete task
          </Button>
        </div>
      </Modal>
    </>
  );
}

function TaskFields({
  form,
  setForm,
  subjects,
  chapters,
  busy,
  error,
  submitLabel,
  onSubmit,
}: {
  form: TaskForm;
  setForm: React.Dispatch<React.SetStateAction<TaskForm>>;
  subjects: Subject[];
  chapters: Chapter[];
  busy: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (event: React.FormEvent) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="stack" style={{ gap: 14 }}>
      <label className="field">
        <span className="label">Task title</span>
        <input
          className="input"
          value={form.title}
          onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
          placeholder="e.g. Solve 20 integration problems"
          maxLength={180}
          required
        />
      </label>

      <div className="form-grid">
        <label className="field">
          <span className="label">Subject</span>
          <select
            className="select"
            value={form.subjectId}
            onChange={(event) =>
              setForm((current) => ({ ...current, subjectId: event.target.value, chapterId: "" }))
            }
          >
            <option value="">General (no subject)</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="label">Chapter</span>
          <select
            className="select"
            value={form.chapterId}
            onChange={(event) => setForm((current) => ({ ...current, chapterId: event.target.value }))}
          >
            <option value="">No chapter</option>
            {chapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="label">Deadline</span>
          <input
            className="input"
            type="date"
            value={form.dueDate}
            onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))}
            required
          />
        </label>

        <label className="field">
          <span className="label">Priority</span>
          <select
            className="select"
            value={form.priority}
            onChange={(event) =>
              setForm((current) => ({ ...current, priority: event.target.value as TaskPriority }))
            }
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </label>

        <label className="field">
          <span className="label">Type</span>
          <select
            className="select"
            value={form.kind}
            onChange={(event) => setForm((current) => ({ ...current, kind: event.target.value as TaskKind }))}
          >
            {KIND_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="field">
        <span className="label">Notes</span>
        <textarea
          className="textarea"
          value={form.notes}
          onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
          placeholder="What exactly is done when this task is complete?"
          maxLength={3000}
          rows={3}
        />
      </label>

      {error ? <div className="alert">{error}</div> : null}

      <div className="row" style={{ justifyContent: "flex-end" }}>
        <Button type="submit" disabled={busy}>
          {busy ? <span className="spinner" /> : <Icon name="check" size={14} />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
