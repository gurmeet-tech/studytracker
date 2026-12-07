"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { useMutation } from "@/components/ui/useMutation";
import { api } from "@/lib/client";
import { CHAPTER_STATUS_LABELS } from "@/lib/seed";
import { formatDateKey } from "@/lib/dates";
import type { Chapter, ChapterStatus, Subject } from "@/lib/types";

interface ChapterManagerProps {
  subject: Subject;
  chapters: Chapter[];
}

interface ChapterForm {
  name: string;
  status: ChapterStatus;
  progress: number;
  notes: string;
}

const EMPTY: ChapterForm = { name: "", status: "not_started", progress: 0, notes: "" };

const STATUS_BADGE: Record<ChapterStatus, string> = {
  completed: "badge-green",
  in_progress: "badge-blue",
  not_started: "badge",
};

export function ChapterManager({ subject, chapters }: ChapterManagerProps) {
  const { busy, error, run, reset } = useMutation();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Chapter | null>(null);
  const [deleting, setDeleting] = useState<Chapter | null>(null);
  const [form, setForm] = useState<ChapterForm>(EMPTY);

  const sorted = [...chapters].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));

  function openAdd() {
    reset();
    setForm(EMPTY);
    setAddOpen(true);
  }

  function openEdit(chapter: Chapter) {
    reset();
    setForm({
      name: chapter.name,
      status: chapter.status,
      progress: chapter.progress,
      notes: chapter.notes,
    });
    setEditing(chapter);
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    const done = await run(
      () =>
        api.post("/api/chapters", {
          subjectId: subject.id,
          name: form.name.trim(),
          status: form.status,
          progress: form.progress,
          notes: form.notes,
        }),
      { successMessage: "Chapter added." },
    );
    if (done) setAddOpen(false);
  }

  async function update(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    const done = await run(
      () =>
        api.patch(`/api/chapters/${editing.id}`, {
          name: form.name.trim(),
          status: form.status,
          progress: form.progress,
          notes: form.notes,
        }),
      { successMessage: "Chapter updated." },
    );
    if (done) setEditing(null);
  }

  async function markComplete(chapter: Chapter) {
    await run(() => api.patch(`/api/chapters/${chapter.id}`, { status: "completed" }));
  }

  async function reopen(chapter: Chapter) {
    await run(() => api.patch(`/api/chapters/${chapter.id}`, { status: "in_progress", progress: 50 }));
  }

  async function remove() {
    if (!deleting) return;
    const done = await run(() => api.delete(`/api/chapters/${deleting.id}`), {
      successMessage: "Chapter deleted.",
    });
    if (done) setDeleting(null);
  }

  return (
    <>
      <div className="between wrap">
        <div>
          <div className="row wrap" style={{ gap: 8 }}>
            <Link href="/subjects" className="tiny muted">
              Subjects
            </Link>
            <span className="tiny" style={{ color: "var(--muted-soft)" }}>
              /
            </span>
            <span className="tiny" style={{ color: "var(--hero-ink)" }}>
              {subject.name}
            </span>
          </div>
          <div className="row mt-xs" style={{ gap: 10 }}>
            <span className="dot" style={{ background: subject.color, width: 12, height: 12 }} />
            <h1 className="page-title" style={{ fontSize: "clamp(28px, 4vw, 40px)" }}>
              {subject.name}
            </h1>
          </div>
          <p className="lead mt-xs">
            Mark real progress, attach chapter notes, and let completion schedule a self-test.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Icon name="plus" size={15} /> Add chapter
        </Button>
      </div>

      {error ? <div className="alert mt-md">{error}</div> : null}

      {sorted.length === 0 ? (
        <div className="empty mt-lg">
          <strong>No chapters in this subject yet.</strong>
          <span className="small">
            Add chapters individually, or delete and recreate the subject with starter chapters.
          </span>
          <Button className="mt-sm" onClick={openAdd}>
            Add first chapter
          </Button>
        </div>
      ) : (
        <div className="stack mt-lg" style={{ gap: 10 }}>
          {sorted.map((chapter, index) => {
            const isBusy = busy;
            return (
              <div key={chapter.id} className="card card-tight" style={{ padding: 16 }}>
                <div className="between wrap" style={{ gap: 14 }}>
                  <div className="grow" style={{ minWidth: 220 }}>
                    <div className="row wrap" style={{ gap: 8 }}>
                      <span className="mono tiny muted">{String(index + 1).padStart(2, "0")}</span>
                      <span style={{ fontSize: 15, fontWeight: 500 }}>{chapter.name}</span>
                      <span className={`badge ${STATUS_BADGE[chapter.status]}`}>
                        {CHAPTER_STATUS_LABELS[chapter.status]}
                      </span>
                    </div>
                    <div className="row mt-xs" style={{ gap: 10 }}>
                      <div className="progress grow" style={{ height: 6, maxWidth: 360 }}>
                        <div
                          className="progress-fill"
                          style={{
                            width: `${chapter.progress}%`,
                            background:
                              chapter.status === "completed"
                                ? "linear-gradient(90deg,#15803d,var(--emerald))"
                                : `linear-gradient(90deg, ${subject.color}55, ${subject.color})`,
                          }}
                        />
                      </div>
                      <span className="tiny muted nowrap">{chapter.progress}%</span>
                    </div>
                  </div>

                  <div className="row wrap" style={{ gap: 6 }}>
                    {chapter.status !== "completed" ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isBusy}
                        onClick={() => void markComplete(chapter)}
                      >
                        <Icon name="check" size={13} /> Complete
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isBusy}
                        onClick={() => void reopen(chapter)}
                      >
                        Reopen
                      </Button>
                    )}
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => openEdit(chapter)}
                      aria-label={`Edit ${chapter.name}`}
                    >
                      <Icon name="edit" size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => {
                        reset();
                        setDeleting(chapter);
                      }}
                      aria-label={`Delete ${chapter.name}`}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </div>

                {chapter.notes ? (
                  <div className="mt-sm" style={{ borderTop: "1px solid var(--hairline)", paddingTop: 10 }}>
                    <p className="tiny muted" style={{ whiteSpace: "pre-wrap" }}>
                      {chapter.notes.length > 320 ? `${chapter.notes.slice(0, 320)}…` : chapter.notes}
                    </p>
                  </div>
                ) : null}
                {chapter.completedAt ? (
                  <p className="tiny mt-xs" style={{ color: "var(--emerald)" }}>
                    Completed {formatDateKey(chapter.completedAt.slice(0, 10), "long")}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={addOpen}
        title="Add chapter"
        subtitle={`Add a chapter to ${subject.name}.`}
        onClose={() => setAddOpen(false)}
      >
        <ChapterFields
          form={form}
          setForm={setForm}
          busy={busy}
          error={error}
          submitLabel="Add chapter"
          onSubmit={create}
        />
      </Modal>

      <Modal
        open={Boolean(editing)}
        title={`Edit ${editing?.name ?? "chapter"}`}
        subtitle="Status and progress are kept consistent automatically."
        onClose={() => setEditing(null)}
      >
        <ChapterFields
          form={form}
          setForm={setForm}
          busy={busy}
          error={error}
          submitLabel="Save chapter"
          onSubmit={update}
        />
      </Modal>

      <Modal
        open={Boolean(deleting)}
        title={`Delete “${deleting?.name ?? "chapter"}”?`}
        subtitle="Tasks, notes and sessions stay, but lose their chapter link."
        onClose={() => setDeleting(null)}
      >
        <p className="small muted">
          Quiz questions written for this chapter will be removed. This cannot be undone.
        </p>
        {error ? <div className="alert mt-sm">{error}</div> : null}
        <div className="row mt-md" style={{ justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={() => setDeleting(null)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void remove()} disabled={busy}>
            {busy ? <span className="spinner" /> : <Icon name="trash" size={14} />}
            Delete chapter
          </Button>
        </div>
      </Modal>
    </>
  );
}

function ChapterFields({
  form,
  setForm,
  busy,
  error,
  submitLabel,
  onSubmit,
}: {
  form: ChapterForm;
  setForm: React.Dispatch<React.SetStateAction<ChapterForm>>;
  busy: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (event: React.FormEvent) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="stack" style={{ gap: 14 }}>
      <label className="field">
        <span className="label">Chapter name</span>
        <input
          className="input"
          value={form.name}
          onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
          placeholder="e.g. Electrostatics"
          maxLength={120}
          required
        />
      </label>

      <div className="form-grid">
        <label className="field">
          <span className="label">Status</span>
          <select
            className="select"
            value={form.status}
            onChange={(event) => {
              const status = event.target.value as ChapterStatus;
              setForm((current) => ({
                ...current,
                status,
                progress: status === "completed" ? 100 : status === "not_started" ? 0 : Math.max(1, Math.min(99, current.progress)),
              }));
            }}
          >
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
        </label>
        <label className="field">
          <span className="label">Progress: {form.progress}%</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={form.progress}
            disabled={form.status !== "in_progress"}
            onChange={(event) => setForm((current) => ({ ...current, progress: Number(event.target.value) }))}
            style={{ accentColor: "var(--primary)", height: 40 }}
          />
          <span className="hint">Set status to “In progress” to fine-tune progress.</span>
        </label>
      </div>

      <label className="field">
        <span className="label">Chapter notes</span>
        <textarea
          className="textarea"
          value={form.notes}
          onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
          placeholder="Formulas, weak spots, page references…"
          maxLength={10000}
          rows={4}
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
