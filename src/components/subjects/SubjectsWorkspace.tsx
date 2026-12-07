"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { useMutation } from "@/components/ui/useMutation";
import { api } from "@/lib/client";
import { formatDuration } from "@/lib/dates";
import type { Subject } from "@/lib/types";

export interface SubjectStat {
  chapters: number;
  completed: number;
  progress: number;
  minutes: number;
  sessions: number;
}

interface SubjectsWorkspaceProps {
  subjects: Subject[];
  stats: Record<string, SubjectStat>;
}

interface SubjectForm {
  name: string;
  color: string;
  targetMinutes: string;
  targetQuestions: string;
}

const EMPTY_FORM: SubjectForm = {
  name: "",
  color: "#7aa2f7",
  targetMinutes: "0",
  targetQuestions: "0",
};

export function SubjectsWorkspace({ subjects, stats }: SubjectsWorkspaceProps) {
  const { busy, error, run, reset } = useMutation();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState<Subject | null>(null);
  const [form, setForm] = useState<SubjectForm>(EMPTY_FORM);

  function openAdd() {
    reset();
    setForm(EMPTY_FORM);
    setAddOpen(true);
  }

  function openEdit(subject: Subject) {
    reset();
    setForm({
      name: subject.name,
      color: subject.color,
      targetMinutes: String(subject.targetMinutes ?? 0),
      targetQuestions: String(subject.targetQuestions ?? 0),
    });
    setEditing(subject);
  }

  function payload() {
    return {
      name: form.name.trim(),
      color: form.color,
      targetMinutes: Number(form.targetMinutes) || 0,
      targetQuestions: Number(form.targetQuestions) || 0,
    };
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    const done = await run(
      () =>
        api.post("/api/subjects", {
          ...payload(),
          targetMinutes: Number(form.targetMinutes) || 0,
          targetQuestions: Number(form.targetQuestions) || 0,
        }),
      { successMessage: "Subject created." },
    );
    if (done) setAddOpen(false);
  }

  async function update(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    const done = await run(
      () =>
        api.patch(`/api/subjects/${editing.id}`, {
          ...payload(),
          targetMinutes: Number(form.targetMinutes) || 0,
          targetQuestions: Number(form.targetQuestions) || 0,
        }),
      { successMessage: "Subject updated." },
    );
    if (done) setEditing(null);
  }

  async function remove() {
    if (!deleting) return;
    const done = await run(() => api.delete(`/api/subjects/${deleting.id}`), {
      successMessage: "Subject deleted.",
    });
    if (done) setDeleting(null);
  }

  return (
    <>
      <div className="between wrap">
        <div>
          <h1 className="page-title">Subjects</h1>
          <p className="lead mt-xs">
            Your papers, their daily targets, and how much of each syllabus is genuinely done.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Icon name="plus" size={15} /> Add subject
        </Button>
      </div>

      {subjects.length === 0 ? (
        <div className="empty mt-lg">
          <strong>No subjects yet.</strong>
          <span className="small">Add Mathematics, Physics, Chemistry or your own papers.</span>
          <Button className="mt-sm" onClick={openAdd}>
            Add your first subject
          </Button>
        </div>
      ) : (
        <div className="grid-3 mt-lg">
          {subjects.map((subject) => {
            const stat = stats[subject.id] ?? {
              chapters: 0,
              completed: 0,
              progress: 0,
              minutes: 0,
              sessions: 0,
            };
            return (
              <div key={subject.id} className="card" style={{ overflow: "hidden" }}>
                <div
                  style={{
                    position: "absolute",
                    inset: "0 0 auto",
                    height: 3,
                    background: subject.color,
                  }}
                />
                <div className="between">
                  <div className="row" style={{ gap: 9 }}>
                    <span className="dot" style={{ background: subject.color, width: 10, height: 10 }} />
                    <h2 className="card-title">{subject.name}</h2>
                  </div>
                  <div className="row" style={{ gap: 2 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => openEdit(subject)}
                      aria-label={`Edit ${subject.name}`}
                    >
                      <Icon name="edit" size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => {
                        reset();
                        setDeleting(subject);
                      }}
                      aria-label={`Delete ${subject.name}`}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </div>

                <div className="row mt-sm" style={{ alignItems: "baseline", gap: 5 }}>
                  <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: "-1.4px", color: "var(--primary)" }}>
                    {stat.progress}%
                  </span>
                  <span className="tiny muted">syllabus</span>
                </div>

                <div className="progress mt-xs" style={{ height: 7 }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${stat.progress}%`,
                      background: `linear-gradient(90deg, ${subject.color}55, ${subject.color})`,
                    }}
                  />
                </div>

                <div className="grid-2 mt-md" style={{ gap: 8 }}>
                  <div>
                    <div className="tiny muted">Chapters</div>
                    <div className="small body-strong">
                      {stat.completed} / {stat.chapters} done
                    </div>
                  </div>
                  <div>
                    <div className="tiny muted">Time logged</div>
                    <div className="small body-strong">{formatDuration(stat.minutes)}</div>
                  </div>
                  <div>
                    <div className="tiny muted">Sessions</div>
                    <div className="small body-strong">{stat.sessions}</div>
                  </div>
                  <div>
                    <div className="tiny muted">Daily target</div>
                    <div className="small body-strong">
                      {subject.targetMinutes ? `${subject.targetMinutes}m` : "—"}
                      {subject.targetQuestions ? ` · ${subject.targetQuestions}q` : ""}
                    </div>
                  </div>
                </div>

                <div className="row mt-md" style={{ gap: 8 }}>
                  <Link href={`/subjects/${subject.id}`} className="btn btn-primary btn-sm grow">
                    Open chapters
                  </Link>
                  <Link
                    href={`/quiz?subject=${subject.id}`}
                    className="btn btn-secondary btn-sm"
                    aria-label={`Quiz for ${subject.name}`}
                  >
                    Quiz
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={addOpen}
        title="Add subject"
        subtitle="Create a paper you want to track."
        onClose={() => setAddOpen(false)}
      >
        <SubjectFormFields form={form} setForm={setForm} error={error} busy={busy} onSubmit={create} submitLabel="Create subject" />
      </Modal>

      <Modal
        open={Boolean(editing)}
        title={`Edit ${editing?.name ?? "subject"}`}
        subtitle="Changes apply immediately across every module."
        onClose={() => setEditing(null)}
      >
        <SubjectFormFields form={form} setForm={setForm} error={error} busy={busy} onSubmit={update} submitLabel="Save changes" />
      </Modal>

      <Modal
        open={Boolean(deleting)}
        title={`Delete ${deleting?.name ?? "subject"}?`}
        subtitle="This cannot be undone."
        onClose={() => setDeleting(null)}
      >
        <div className="alert">
          Deleting this subject also removes its chapters, tasks, quiz questions and{" "}
          <strong>{stats[deleting?.id ?? ""]?.sessions ?? 0} recorded sessions</strong>. Notes and
          exams are kept but detached. Analytics will no longer include this subject.
        </div>
        {error ? <div className="alert mt-sm">{error}</div> : null}
        <div className="row mt-md" style={{ justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={() => setDeleting(null)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void remove()} disabled={busy}>
            {busy ? <span className="spinner" /> : <Icon name="trash" size={14} />}
            Delete permanently
          </Button>
        </div>
      </Modal>
    </>
  );
}

function SubjectFormFields({
  form,
  setForm,
  error,
  busy,
  onSubmit,
  submitLabel,
}: {
  form: SubjectForm;
  setForm: React.Dispatch<React.SetStateAction<SubjectForm>>;
  error: string | null;
  busy: boolean;
  onSubmit: (event: React.FormEvent) => void;
  submitLabel: string;
}) {
  return (
    <form onSubmit={onSubmit} className="stack" style={{ gap: 14 }}>
      <label className="field">
        <span className="label">Subject name</span>
        <input
          className="input"
          value={form.name}
          onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
          placeholder="e.g. Mathematics"
          maxLength={60}
          required
        />
      </label>

      <div className="form-grid">
        <label className="field">
          <span className="label">Colour</span>
          <div className="row">
            <input
              type="color"
              value={form.color}
              onChange={(event) => setForm((current) => ({ ...current, color: event.target.value }))}
              style={{
                width: 44,
                height: 40,
                background: "var(--surface-soft)",
                border: "1px solid var(--hairline-strong)",
                borderRadius: 8,
                padding: 4,
                cursor: "pointer",
              }}
              aria-label="Subject colour"
            />
            <span className="small muted mono">{form.color}</span>
          </div>
        </label>
        <label className="field">
          <span className="label">Daily minutes target</span>
          <input
            className="input"
            type="number"
            min={0}
            max={720}
            value={form.targetMinutes}
            onChange={(event) =>
              setForm((current) => ({ ...current, targetMinutes: event.target.value }))
            }
          />
        </label>
        <label className="field">
          <span className="label">Daily questions target</span>
          <input
            className="input"
            type="number"
            min={0}
            max={500}
            value={form.targetQuestions}
            onChange={(event) =>
              setForm((current) => ({ ...current, targetQuestions: event.target.value }))
            }
          />
          <span className="hint">Set 0 if this subject has no fixed question target.</span>
        </label>
      </div>

      {error ? <div className="alert">{error}</div> : null}

      <div className="row" style={{ justifyContent: "flex-end", marginTop: 4 }}>
        <Button type="submit" disabled={busy}>
          {busy ? <span className="spinner" /> : <Icon name="check" size={14} />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
