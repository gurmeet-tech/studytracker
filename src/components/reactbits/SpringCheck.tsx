"use client";

import { useEffect, useState } from "react";
import styles from "./SpringCheck.module.css";

interface SpringCheckProps {
  label: React.ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  color?: string;
  fillColor?: string;
  checkColor?: string;
  boxSize?: number;
  boxRadius?: number;
  fontSize?: number;
  strike?: "left" | "center" | "right" | "none";
  className?: string;
  ariaLabel?: string;
}

export default function SpringCheck({
  label,
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  color = "var(--on-dark)",
  fillColor = "var(--accent-blue)",
  checkColor = "#ffffff",
  boxSize = 26,
  boxRadius = 8,
  fontSize = 15,
  strike = "left",
  className = "",
  ariaLabel,
}: SpringCheckProps) {
  const controlled = checked !== undefined;
  const [inner, setInner] = useState(defaultChecked);
  const on = controlled ? Boolean(checked) : inner;

  // Allow external updates to animate in the controlled mode.
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    if (controlled) setPulse((value) => value + 1);
  }, [checked, controlled]);

  function toggle() {
    if (disabled) return;
    const next = !on;
    if (!controlled) setInner(next);
    onChange?.(next);
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={toggle}
      className={`${styles.check} ${className}`}
      data-checked={on ? "" : undefined}
      data-pulse={pulse}
      data-strike={strike !== "none" ? "" : undefined}
      style={
        {
          "--sc-ink": color,
          "--sc-fill": fillColor,
          "--sc-check": checkColor,
          "--sc-box": `${boxSize}px`,
          "--sc-radius": `${boxRadius}px`,
          "--sc-font": `${fontSize}px`,
        } as React.CSSProperties
      }
    >
      <span className={styles.box} aria-hidden="true">
        <span className={styles.ring} />
        <span className={styles.fill} />
        <svg className={styles.tick} viewBox="0 0 24 24">
          <path d="m5 12.5 4.5 4.5L19 6.5" pathLength={1} />
        </svg>
      </span>
      <span className={styles.label}>
        <span className={styles.word}>{label}</span>
        {strike !== "none" ? <span className={styles.rule} aria-hidden="true" /> : null}
      </span>
    </button>
  );
}
