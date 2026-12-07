"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { formatClock } from "@/lib/dates";
import { elapsedMs } from "@/lib/timer";
import { loadTimerDraft } from "@/lib/timer-storage";
import type { TimerDraft } from "@/lib/types";

/**
 * Always-visible floating focus bar. Reads the persisted timer draft and
 * recomputes elapsed time from timestamps; it does not keep a running counter
 * of its own, so it stays accurate after refreshes.
 */
export function FloatingStudyBar() {
  const pathname = usePathname();
  const [timer, setTimer] = useState<TimerDraft | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const sync = () => setTimer(loadTimerDraft());
    sync();
    const interval = window.setInterval(() => {
      setNow(Date.now());
      sync();
    }, 1000);
    const onStorage = (event: StorageEvent) => {
      if (event.key === "study-tracker.timer.v1") sync();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("storage", onStorage);
    };
  }, [pathname]);

  if (pathname === "/setup" || pathname === "/timer") return null;

  return (
    <div className="floating-bar" role="status" aria-live="polite">
      {timer ? (
        <>
          <span className={`floating-dot${timer.status === "paused" ? " paused" : ""}`} aria-hidden="true" />
          <span className="small body-strong">
            {timer.status === "paused" ? "Paused" : "Focusing"}
            <span className="timer-digits" style={{ marginLeft: 8, fontSize: 13 }}>
              {formatClock(elapsedMs(timer, now))}
            </span>
          </span>
          <Link href="/timer" className="btn btn-secondary btn-sm">
            Resume
          </Link>
        </>
      ) : (
        <>
          <span className="floating-dot paused" aria-hidden="true" />
          <span className="small muted">No focus session running</span>
          <Link href="/timer" className="btn btn-primary btn-sm">
            Start timer
          </Link>
        </>
      )}
    </div>
  );
}
