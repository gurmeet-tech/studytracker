"use client";

import { useEffect } from "react";

const RIPPLE_TARGETS = ".btn, .icon-btn";

/**
 * Adds the dot-grid click feedback used by the button system to every
 * button and icon button, including plain links that use `.btn`.
 */
export function ClickRipple() {
  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (event.button !== 0) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const host = target.closest<HTMLElement>(RIPPLE_TARGETS);
      if (!host) return;
      if (host instanceof HTMLButtonElement && host.disabled) return;
      if (host.getAttribute("aria-disabled") === "true") return;

      const rect = host.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "btn-grid-ripple";
      ripple.style.setProperty("--ripple-x", `${event.clientX - rect.left}px`);
      ripple.style.setProperty("--ripple-y", `${event.clientY - rect.top}px`);
      host.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
    }

    document.addEventListener("pointerdown", handlePointerDown, { passive: true });
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  return null;
}
