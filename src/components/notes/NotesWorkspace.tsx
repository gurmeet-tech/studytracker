"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { useMutation } from "@/components/ui/useMutation";
import { api } from "@/lib/client";
import { formatDateKey } from "@/lib/dates";
import type { Chapter, Note, Subject } from "@/lib/types";

interface NotesWorkspaceProps {
  notes: Note[];
  subjects: Subject[];
  chapters: Chapter[];
  initialSubjectId?: string;
}

interface NoteForm {
  title: string;
  content: string;
  subjectId: string;
  chapterId: string;
  tags: string;
}

const EMPTY: NoteForm = { title: "", content: "", subjectId: "", chapterId: "", tags: "" };

export function NotesWorkspace({ notes, subjects, chapters, initialSubjectId }: NotesWorkspaceProps) {
  const { busy, error, run, reset } = useMutation();
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState(initialSubjectId ?? "all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState<Note | null>(null);
  const [form, setForm] = useState<NoteForm>(EMPTY);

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
    return notes
      .filter((note) => (subjectFilter === "all" ? true : note.subjectId === subjectFilter))
      .filter((note) => {
        if (!query) return true;
        const subject = note.subjectId ? subjectById.get(note.subjectId)?.name ?? "" : "";
        const chapter = note.chapterId ? chapterById.get(note.chapterId)?.name ?? "" : "";
        return `${note.title} ${note.content} ${note.tags.join(" ")} ${subject} ${chapter}`
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, search, subjectFilter, subjectById, chapterById]);

  const formChapters = chapters
    .filter((chapter) => !form.subjectId || chapter.subjectId === form.subjectId)
    .sort((a, b) => a.order - b.order);

  function openAdd() {
    reset();
    setForm({ ...EMPTY, subjectId: subjectFilter === "all" ? "" : subjectFilter });
    setEditing(null);
    setOpen(true);
  }

  function openEdit(note: Note) {
    reset();
    setForm({
      title: note.title,
      content: note.content,
      subjectId: note.subjectId ?? "",
      chapterId: note.chapterId ?? "",
      tags: note.tags.join(", "),
    });
    setEditing(note);
    setOpen(true);
  }

  function payload() {
    return {
      title: form.title.trim(),
      content: form.content,
      subjectId: form.subjectId || null,
      chapterId: form.chapterId || null,
      tags: form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 10),
    };
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) return;
    if (editing) {
      const done = await run(() => api.patch(`/api/notes/${editing.id}`, payload()), {
        successMessage: "Note saved.",
      });
      if (done) setOpen(false);
    } else {
      const done = await run(() => api.post("/api/notes", payload()), {
        successMessage: "Note created.",
      });
      if (done) setOpen(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    const done = await run(() => api.delete(`/api/notes/${deleting.id}`), {
      successMessage: "Note deleted.",
    });
    if (done) {
      setDeleting(null);
      if (editing?.id === deleting.id) setOpen(false);
    }
  }

  return (
    <>
      <div className="between wrap">
        <div>
          <h1 className="page-title">Notes</h1>
          <p className="lead mt-xs">
            Formulas, mistakes and explanations — connected to the exact subject and chapter.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Icon name="plus" size={15} /> New note
        </Button>
      </div>

      <div className="card mt-lg" style={{ padding: 14 }}>
        <div className="row wrap" style={{ gap: 10 }}>
          <label className="field grow" style={{ minWidth: 200 }}>
            <span className="tiny muted">Search</span>
            <div className="row" style={{ gap: 6 }}>
              <Icon name="search" size={14} style={{ color: "var(--muted)" }} />
              <input
                className="input input-sm"
                type="search"
                placeholder="Search title, content, tags…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </label>
          <label className="field" style={{ minWidth: 170 }}>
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
        </div>
      </div>

      {error && !open ? <div className="alert mt-md">{error}</div> : null}

      {filtered.length === 0 ? (
        <div className="empty mt-lg">
          <strong>{notes.length === 0 ? "No notes yet." : "No notes match this filter."}</strong>
          <span className="small">
            {notes.length === 0
              ? "Write down the thing you keep forgetting. Future you will thank you."
              : "Try a different search or subject."}
          </span>
          <Button className="mt-sm" onClick={openAdd}>
            Write a note
          </Button>
        </div>
      ) : (
        <div className="grid-3 mt-lg">
          {filtered.map((note) => {
            const subject = note.subjectId ? subjectById.get(note.subjectId) : null;
            const chapter = note.chapterId ? chapterById.get(note.chapterId) : null;
            return (
              <button
                key={note.id}
                type="button"
                className="card"
                onClick={() => openEdit(note)}
                style={{ textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", gap: 8 }}
              >
                <div className="between" style={{ alignItems: "flex-start" }}>
                  <div className="row wrap" style={{ gap: 6 }}>
                    {subject ? (
                      <span className="badge" style={{ fontSize: 11 }}>
                        <span className="dot" style={{ background: subject.color, width: 6, height: 6 }} />
                        {subject.name}
                      </span>
                    ) : (
                      <span className="badge" style={{ fontSize: 11 }}>
                        General
                      </span>
                    )}
                    {chapter ? (
                      <span className="tiny muted truncate" style={{ maxWidth: 150 }}>
                        {chapter.name}
                      </span>
                    ) : null}
                  </div>
                  <Icon name="edit" size={13} style={{ color: "var(--muted)" }} />
                </div>
                <h2 className="card-title" style={{ fontSize: 16 }}>
                  {note.title}
                </h2>
                <p
                  className="small muted"
                  style={{
                    whiteSpace: "pre-wrap",
                    display: "-webkit-box",
                    WebkitLineClamp: 5,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {note.content || "No content yet."}
                </p>
                {note.tags.length > 0 ? (
                  <div className="row wrap" style={{ gap: 5 }}>
                    {note.tags.map((tag) => (
                      <span key={tag} className="chip" style={{ padding: "1px 7px", fontSize: 10 }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
                <span className="tiny" style={{ color: "var(--muted-soft)", marginTop: "auto" }}>
                  Updated {formatDateKey(note.updatedAt.slice(0, 10))}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        title={editing ? "Edit note" : "New note"}
        subtitle={editing ? "Saving keeps all existing content." : "Capture it before it disappears."}
        onClose={() => setOpen(false)}
        wide
      >
        <form onSubmit={save} className="stack" style={{ gap: 14 }}>
          <label className="field">
            <span className="label">Title</span>
            <input
              className="input"
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="e.g. Integration by parts — sign trap"
              maxLength={160}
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
                <option value="">General</option>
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
                {formChapters.map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>
                    {chapter.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="field">
            <span className="label">Content</span>
            <textarea
              className="textarea"
              value={form.content}
              onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
              placeholder="Write the explanation in your own words…"
              rows={10}
              maxLength={50000}
            />
          </label>

          <label className="field">
            <span className="label">Tags</span>
            <input
              className="input"
              value={form.tags}
              onChange={(event) => setForm((current) => ({ ...current, tags: event.target.value }))}
              placeholder="formula, mistake, revision (comma separated)"
            />
          </label>

          {error ? <div className="alert">{error}</div> : null}

          <div className="row" style={{ justifyContent: "space-between" }}>
            {editing ? (
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  setDeleting(editing);
                  setOpen(false);
                }}
                disabled={busy}
              >
                <Icon name="trash" size={14} /> Delete
              </Button>
            ) : (
              <span />
            )}
            <div className="row">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? <span className="spinner" /> : <Icon name="check" size={14} />}
                {editing ? "Save note" : "Create note"}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleting)}
        title="Delete this note?"
        subtitle="The note content will be removed permanently."
        onClose={() => setDeleting(null)}
      >
        {error ? <div className="alert">{error}</div> : null}
        <div className="row mt-md" style={{ justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={() => setDeleting(null)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void remove()} disabled={busy}>
            {busy ? <span className="spinner" /> : <Icon name="trash" size={14} />}
            Delete note
          </Button>
        </div>
      </Modal>
    </>
  );
}
