"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import styles from "./SlideCommit.module.css";

type Phase = "idle" | "pending" | "done" | "error";

interface SlideCommitProps {
  label?: string;
  doneLabel?: string;
  errorLabel?: string;
  onConfirm: () => unknown | Promise<unknown>;
  onDone?: () => void;
  onError?: (reason: unknown) => void;
  disabled?: boolean;
  className?: string;
}

const COMMIT_AT = 0.9;
const HANDLE_SIZE = 44;
const PAD = 4;

export default function SlideCommit({
  label = "Slide to confirm",
  doneLabel = "Done",
  errorLabel = "Try again",
  onConfirm,
  onDone,
  onError,
  disabled = false,
  className = "",
}: SlideCommitProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: number; origin: number; moved: boolean } | null>(null);
  const resetRef = useRef<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [dragging, setDragging] = useState(false);

  useEffect(
    () => () => {
      if (resetRef.current) window.clearTimeout(resetRef.current);
    },
    [],
  );

  function travel() {
    const width = trackRef.current?.getBoundingClientRect().width ?? 0;
    return Math.max(1, width - HANDLE_SIZE - PAD * 2);
  }

  function setFromPointer(clientX: number, origin: number) {
    const next = Math.min(1, Math.max(0, (clientX - origin) / travel()));
    setProgress(next);
    return next;
  }

  function down(event: React.PointerEvent<HTMLDivElement>) {
    if (disabled || phase === "pending" || phase === "done") return;
    if (event.button !== 0) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const origin = event.clientX - progress * travel();
    dragRef.current = { id: event.pointerId, origin, moved: false };
    setDragging(true);
    try {
      trackRef.current?.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is a progressive enhancement.
    }
  }

  function move(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    drag.moved = true;
    setFromPointer(event.clientX, drag.origin);
  }

  function up(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    try {
      trackRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore; capture may already be released.
    }
    if (progress >= COMMIT_AT) void commit();
    else setProgress(0);
  }

  async function commit() {
    if (disabled || phase === "pending" || phase === "done") return;
    if (resetRef.current) window.clearTimeout(resetRef.current);
    setProgress(1);
    setPhase("pending");
    try {
      await onConfirm();
      setPhase("done");
      onDone?.();
      resetRef.current = window.setTimeout(() => {
        setPhase("idle");
        setProgress(0);
      }, 1600);
    } catch (reason) {
      setPhase("error");
      onError?.(reason);
      resetRef.current = window.setTimeout(() => {
        setPhase("idle");
        setProgress(0);
      }, 1300);
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (disabled || phase === "pending" || phase === "done") return;
    if (event.key === "End") {
      event.preventDefault();
      void commit();
      return;
    }
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = Math.min(1, progress + 0.12);
      setProgress(next);
      if (next >= 1) void commit();
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      setProgress((value) => Math.max(0, value - 0.12));
      return;
    }
    if (event.key === "Escape" || event.key === "Home") {
      event.preventDefault();
      setProgress(0);
    }
  }

  const done = phase === "done";
  const busy = phase === "pending";
  const labelHidden = progress > 0.45 || busy || done;

  return (
    <div
      className={`${styles.root}${className ? ` ${className}` : ""}`}
      data-phase={phase}
      data-dragging={dragging ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
    >
      <div
        ref={trackRef}
        className={styles.track}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        aria-valuetext={`${Math.round(progress * 100)}%`}
        aria-disabled={disabled || undefined}
        aria-busy={busy || undefined}
        onKeyDown={onKeyDown}
      >
        <span className={styles.fill} style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
        <span className={styles.label} style={{ opacity: labelHidden ? 0 : 1 }} aria-hidden="true">
          {label}
        </span>
        <span className={`${styles.status}${done ? ` ${styles.statusDone}` : ""}`} aria-hidden="true">
          {busy ? <span className={styles.spinner} /> : null}
          {done ? (
            <>
              <Icon name="check" size={16} />
              <span>{doneLabel}</span>
            </>
          ) : null}
          {phase === "error" ? <span>{errorLabel}</span> : null}
        </span>
        <span className={styles.handle} style={{ left: `calc(${progress * 100}% - ${progress * HANDLE_SIZE}px + ${PAD}px)` }}>
          {busy ? (
            <span className={styles.spinner} />
          ) : done ? (
            <Icon name="check" size={18} />
          ) : (
            <Icon name="arrow-right" size={18} />
          )}
        </span>
      </div>
      <span className={styles.sr} aria-live="polite">
        {busy ? "Saving" : done ? doneLabel : phase === "error" ? errorLabel : ""}
      </span>
    </div>
  );
}
