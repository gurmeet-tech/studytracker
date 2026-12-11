"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useMutation } from "@/components/ui/useMutation";
import { api } from "@/lib/client";
import { addDays, daysBetween, formatDateKey, formatDuration } from "@/lib/dates";
import {
  buildQuickPrepPlan,
  type QuickPrepFocus,
  type QuickPrepPlan,
  type QuickPrepTask,
} from "@/lib/quick-prep";
import type { Chapter, Subject } from "@/lib/types";
import styles from "./QuickPrep.module.css";

interface QuickPrepProps {
  subjects: Subject[];
  chapters: Chapter[];
  today: string;
  dailyMinutes: number;
  targetExamDate: string | null;
}

const FOCUS_OPTIONS: Array<{
  key: keyof QuickPrepFocus;
  label: string;
  hint: string;
}> = [
  { key: "chapters", label: "Unfinished chapters", hint: "Cover the next topics" },
  { key: "practice", label: "Question practice", hint: "Build speed and accuracy" },
  { key: "revision", label: "Active recall", hint: "Keep old topics fresh" },
  { key: "mock", label: "Final mock test", hint: "Exam conditions on the last day" },
];

function defaultDays(today: string, targetExamDate: string | null): number {
  if (!targetExamDate) return 30;
  const days = daysBetween(today, targetExamDate);
  return Math.max(1, Math.min(120, days));
}

function taskTotal(day: QuickPrepPlan["days"][number]): number {
  return day.tasks.reduce((sum, task) => sum + task.minutes, 0);
}

export function QuickPrep({
  subjects,
  chapters,
  today,
  dailyMinutes,
  targetExamDate,
}: QuickPrepProps) {
  const [daysLeft, setDaysLeft] = useState(() => defaultDays(today, targetExamDate));
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>(() =>
    subjects.map((subject) => subject.id),
  );
  const [focus, setFocus] = useState<QuickPrepFocus>({
    chapters: true,
    practice: true,
    revision: true,
    mock: true,
  });
  const [plan, setPlan] = useState<QuickPrepPlan | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const { busy, error, run } = useMutation();

  const subjectById = useMemo(
    () => new Map(subjects.map((subject) => [subject.id, subject])),
    [subjects],
  );
  const chapterCountBySubject = useMemo(() => {
    const counts = new Map<string, number>();
    for (const chapter of chapters) {
      if (chapter.status === "completed") continue;
      counts.set(chapter.subjectId, (counts.get(chapter.subjectId) ?? 0) + 1);
    }
    return counts;
  }, [chapters]);

  const selectedSet = useMemo(() => new Set(selectedSubjectIds), [selectedSubjectIds]);

  function toggleSubject(id: string) {
    setSelectedSubjectIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function toggleFocus(key: keyof QuickPrepFocus) {
    setFocus((current) => ({ ...current, [key]: !current[key] }));
  }

  function generate() {
    setNotice(null);
    const next = buildQuickPrepPlan({
      today,
      daysLeft,
      dailyMinutes: Math.max(60, dailyMinutes),
      subjects,
      chapters,
      selectedSubjectIds,
      focus,
    });
    setPlan(next);
    setSelectedKeys(new Set(next.days.flatMap((day) => day.tasks.map((task) => task.key))));
  }

  function toggleTask(key: string) {
    setSelectedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const allTasks = plan ? plan.days.flatMap((day) => day.tasks) : [];
  const selectedTasks = allTasks.filter((task) => selectedKeys.has(task.key));

  async function addSelected() {
    if (selectedTasks.length === 0) return;
    setNotice(null);
    await run(async () => {
      const result = await api.post<{ created: unknown[]; skipped: number }>("/api/quick-prep", {
        tasks: selectedTasks.map((task) => ({
          title: task.title,
          subjectId: task.subjectId,
          chapterId: task.chapterId,
          dueDate: task.dueDate,
          priority: task.priority,
          kind: task.kind,
          notes: task.reason,
        })),
      });
      const created = result.created.length;
      setNotice(
        `${created} task${created === 1 ? "" : "s"} added${
          result.skipped > 0 ? `, ${result.skipped} already existed` : ""
        }.`,
      );
      setSelectedKeys(new Set());
    });
  }

  function taskSubject(task: QuickPrepTask): Subject | null {
    return task.subjectId ? (subjectById.get(task.subjectId) ?? null) : null;
  }

  return (
    <section className={`card ${styles.quickPrep}`} aria-label="Quick prep mode">
      <div className={styles.head}>
        <span className={styles.headIcon} aria-hidden="true">
          <Icon name="target" size={18} />
        </span>
        <div className={styles.headCopy}>
          <span className="eyebrow">Quick prep mode</span>
          <h2 className="card-title">Turn days left into a day-by-day plan</h2>
          <p className="small muted">
            Set your deadline, pick the subjects that matter, and choose what the plan should
            include.
          </p>
        </div>
        <span className={styles.headBadge}>
          {selectedSubjectIds.length}/{subjects.length} subjects
        </span>
      </div>

      <div className={styles.form}>
        <label className={`field ${styles.daysField}`}>
          <span className="label">Days left</span>
          <div className={styles.daysRow}>
            <input
              className={`input ${styles.daysInput}`}
              type="number"
              min={1}
              max={120}
              value={daysLeft}
              onChange={(event) =>
                setDaysLeft(Math.max(1, Math.min(120, Number(event.target.value) || 1)))
              }
            />
            <span className="small muted">days</span>
            {targetExamDate ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setDaysLeft(defaultDays(today, targetExamDate))}
              >
                Use exam date
              </Button>
            ) : null}
          </div>
          <span className="hint">
            Plan ends on {formatDateKey(addDays(today, Math.max(1, daysLeft) - 1), "long")}.
          </span>
        </label>

        <div className={`field ${styles.subjectField}`}>
          <div className={styles.fieldHead}>
            <span className="label">Subjects to include</span>
            <div className={styles.fieldActions}>
              <button
                type="button"
                onClick={() => setSelectedSubjectIds(subjects.map((subject) => subject.id))}
              >
                All
              </button>
              <button type="button" onClick={() => setSelectedSubjectIds([])}>
                Clear
              </button>
            </div>
          </div>
          {subjects.length === 0 ? (
            <p className="small muted">Add a subject from Subjects to build a quick prep plan.</p>
          ) : (
            <div className={styles.subjects}>
              {subjects.map((subject) => {
                const active = selectedSet.has(subject.id);
                return (
                  <label
                    key={subject.id}
                    className={`${styles.subject}${active ? ` ${styles.subjectActive}` : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleSubject(subject.id)}
                    />
                    <span
                      className={styles.subjectDot}
                      style={{ background: subject.color }}
                      aria-hidden="true"
                    />
                    <span className={styles.subjectName}>{subject.name}</span>
                    <span className={styles.subjectCount}>
                      {chapterCountBySubject.get(subject.id) ?? 0}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <fieldset className={styles.focusField}>
          <legend className="label">Include in the plan</legend>
          <div className={styles.focusGrid}>
            {FOCUS_OPTIONS.map((option) => (
              <label
                key={option.key}
                className={`${styles.focusOption}${focus[option.key] ? ` ${styles.focusActive}` : ""}`}
              >
                <input
                  type="checkbox"
                  checked={focus[option.key]}
                  onChange={() => toggleFocus(option.key)}
                />
                <span>
                  <strong>{option.label}</strong>
                  <small>{option.hint}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={styles.generateRow}>
          <Button onClick={generate} disabled={subjects.length === 0}>
            <Icon name="plan" size={15} />
            Generate plan
          </Button>
          <span className="tiny muted">
            Built around your {formatDuration(Math.max(60, dailyMinutes))} daily target.
          </span>
        </div>
      </div>

      {error ? <div className="alert mt-md">{error}</div> : null}
      {notice ? <div className="alert alert-success mt-md">{notice}</div> : null}

      {plan ? (
        <div className={styles.preview}>
          <div className={styles.previewHead}>
            <div>
              <span className="eyebrow">Your quick prep plan</span>
              <h3 className={styles.previewTitle}>
                {plan.totalTasks} task{plan.totalTasks === 1 ? "" : "s"} across {daysLeft} day
                {daysLeft === 1 ? "" : "s"}
              </h3>
              <p className="small muted">
                {formatDuration(plan.totalMinutes)} planned · {plan.scheduledChapters} chapter
                {plan.scheduledChapters === 1 ? "" : "s"} scheduled
              </p>
            </div>
            <div className={styles.previewActions}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedKeys(new Set(allTasks.map((task) => task.key)))}
                disabled={allTasks.length === 0}
              >
                Select all
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedKeys(new Set())}
                disabled={selectedKeys.size === 0}
              >
                Clear
              </Button>
            </div>
          </div>

          {plan.warnings.map((warning) => (
            <p key={warning} className={styles.warning}>
              <Icon name="alert" size={14} />
              {warning}
            </p>
          ))}

          <div className={styles.days}>
            {plan.days.map((day) => (
              <div key={`${day.date}-${day.dayNumber}`} className={styles.day}>
                <div className={styles.dayHead}>
                  <div className={styles.dayLabel}>
                    <span className={styles.dayNumber}>Day {day.dayNumber}</span>
                    <span className={styles.dayDate}>
                      {formatDateKey(day.date, "day")}, {formatDateKey(day.date)}
                    </span>
                  </div>
                  <span className={styles.dayMinutes}>
                    {day.tasks.length > 0 ? formatDuration(taskTotal(day)) : "Buffer"}
                  </span>
                </div>

                {day.tasks.length === 0 ? (
                  <p className={styles.buffer}>Buffer day — catch up or rest.</p>
                ) : (
                  <div className={styles.taskList}>
                    {day.tasks.map((task) => {
                      const subject = taskSubject(task);
                      const selected = selectedKeys.has(task.key);
                      return (
                        <label
                          key={task.key}
                          className={`${styles.task}${selected ? ` ${styles.taskSelected}` : ""}`}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleTask(task.key)}
                          />
                          <span
                            className={styles.taskMark}
                            style={{ background: subject?.color ?? "var(--accent-blue)" }}
                            aria-hidden="true"
                          />
                          <span className={styles.taskBody}>
                            <span className={styles.taskTitle}>{task.title}</span>
                            <span className={styles.taskMeta}>
                              {subject?.name ?? "General"} · {formatDuration(task.minutes)} ·{" "}
                              {task.kind}
                            </span>
                          </span>
                          <span
                            className={`badge ${
                              task.priority === "high" ? "badge-yellow" : "badge-blue"
                            } ${styles.taskBadge}`}
                          >
                            {task.priority}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className={styles.previewFoot}>
            <span className="small muted">
              {selectedKeys.size} of {allTasks.length} selected
            </span>
            <Button
              onClick={() => void addSelected()}
              disabled={busy || selectedKeys.size === 0}
            >
              {busy ? <span className="spinner" /> : <Icon name="plus" size={14} />}
              Add selected to tasks
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
