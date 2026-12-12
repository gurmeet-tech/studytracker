"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatDateKey } from "@/lib/dates";
import type { Subject, Task } from "@/lib/types";
import { useMutation } from "@/components/ui/useMutation";
import { Icon } from "@/components/ui/Icon";
import SpringCheck from "@/components/reactbits/SpringCheck";

interface TodayTasksProps {
  tasks: Task[];
  subjects: Subject[];
  today: string;
}

const PRIORITY_LABEL: Record<Task["priority"], string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

export function TodayTasks({ tasks, subjects, today }: TodayTasksProps) {
  const { busy, error, run } = useMutation();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(
    () => new Set(tasks.filter((task) => task.status === "completed").map((task) => task.id)),
  );

  const subjectById = new Map(subjects.map((subject) => [subject.id, subject]));

  useEffect(() => {
    setCompletedIds(
      new Set(tasks.filter((task) => task.status === "completed").map((task) => task.id)),
    );
  }, [tasks]);

  async function toggle(task: Task) {
    const wasCompleted = completedIds.has(task.id);
    const nextCompleted = !wasCompleted;
    setPendingId(task.id);
    setCompletedIds((current) => {
      const next = new Set(current);
      if (nextCompleted) next.add(task.id);
      else next.delete(task.id);
      return next;
    });

    const ok = await run(() =>
      api.patch(`/api/tasks/${task.id}`, {
        status: nextCompleted ? "completed" : "pending",
      }),
    );

    if (!ok) {
      setCompletedIds((current) => {
        const next = new Set(current);
        if (wasCompleted) next.add(task.id);
        else next.delete(task.id);
        return next;
      });
    }
    setPendingId(null);
  }

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2 className="card-title">Today&apos;s focus</h2>
          <p className="card-sub">Overdue and due-today tasks, highest priority first.</p>
        </div>
        <Link href="/tasks" className="btn btn-secondary btn-sm" prefetch={false}>
          All tasks
        </Link>
      </div>

      {error ? <div className="alert" style={{ marginBottom: 12 }}>{error}</div> : null}

      {tasks.length === 0 ? (
        <div className="empty">
          <strong>Nothing urgent today.</strong>
          <span className="small">
            Pull a suggestion from your plan or add a task to keep the day intentional.
          </span>
          <div className="row center mt-sm" style={{ justifyContent: "center" }}>
            <Link href="/plan" className="btn btn-primary btn-sm" prefetch={false}>
              Open plan
            </Link>
            <Link href="/tasks" className="btn btn-secondary btn-sm" prefetch={false}>
              Add task
            </Link>
          </div>
        </div>
      ) : (
        <div>
          {tasks.map((task) => {
            const subject = task.subjectId ? subjectById.get(task.subjectId) : null;
            const completed = completedIds.has(task.id);
            const overdue = !completed && task.dueDate < today;
            const isBusy = busy && pendingId === task.id;
            const focusHref = task.subjectId
              ? `/timer?subject=${encodeURIComponent(task.subjectId)}${
                  task.chapterId ? `&chapter=${encodeURIComponent(task.chapterId)}` : ""
                }`
              : "/timer";
            return (
              <div
                key={task.id}
                className={`list-row${completed ? " task-completed" : ""}`}
                style={{ opacity: isBusy ? 0.6 : 1, alignItems: "center" }}
              >
                <SpringCheck
                  label=""
                  ariaLabel={`Mark ${task.title} as ${completed ? "pending" : "completed"}`}
                  checked={completed}
                  disabled={isBusy}
                  strike="none"
                  boxSize={24}
                  onChange={() => void toggle(task)}
                />
                <div className="grow">
                  <div className="row wrap" style={{ gap: 8 }}>
                    <span className={`todo-text${completed ? " todo-text-done" : ""}`}>
                      {task.title}
                    </span>
                    {overdue ? <span className="badge badge-red">Overdue</span> : null}
                    {task.priority === "high" && !completed ? (
                      <span className="badge badge-yellow">High</span>
                    ) : null}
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
                    <span>
                      Due{" "}
                      {overdue
                        ? formatDateKey(task.dueDate)
                        : task.dueDate === today
                          ? "today"
                          : formatDateKey(task.dueDate)}
                    </span>
                    <span>{PRIORITY_LABEL[task.priority]} priority</span>
                    {task.kind !== "custom" ? (
                      <span className="chip" style={{ padding: "1px 7px", fontSize: 11 }}>
                        {task.kind}
                      </span>
                    ) : null}
                  </div>
                </div>
                <Link
                  href={focusHref}
                  className="btn btn-secondary btn-sm"
                  prefetch={false}
                  aria-label={`Start a focus session for ${task.title}`}
                >
                  <Icon name="timer" size={14} />
                  Focus
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
