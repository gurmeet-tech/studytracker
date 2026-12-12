"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "./BrandMark";
import { Icon, type IconName } from "./ui/Icon";

const LINKS: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/plan", label: "Plan", icon: "plan" },
  { href: "/subjects", label: "Subjects", icon: "book" },
  { href: "/tasks", label: "Tasks", icon: "tasks" },
  { href: "/timer", label: "Timer", icon: "timer" },
  { href: "/exams", label: "Exams", icon: "exam" },
  { href: "/papers", label: "Papers", icon: "papers" },
  { href: "/notes", label: "Notes", icon: "notes" },
  { href: "/analytics", label: "Analytics", icon: "chart" },
  { href: "/quiz", label: "Quiz", icon: "quiz" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export function AppNav({ name }: { name: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  // Every route is dynamic, so eager prefetching all 11 nav links fires a burst
  // of server requests on every page load. Warm a route only when the student
  // actually shows intent to visit it.
  const warm = (href: string) => {
    if (href !== pathname) router.prefetch(href);
  };

  return (
    <div className="app-nav-wrap">
      <div className="container">
        <div className="app-nav-frame">
          <nav className="app-nav" aria-label="Primary">
            <Link
              href="/"
              className="brand"
              onClick={() => setOpen(false)}
              onMouseEnter={() => warm("/")}
              onFocus={() => warm("/")}
              prefetch={false}
              aria-label="Tracko home"
            >
              <BrandMark />
              <span className="brand-word">Tracko</span>
            </Link>

            <div className={`nav-links${open ? " open" : ""}`}>
              {LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  onMouseEnter={() => warm(link.href)}
                  onFocus={() => warm(link.href)}
                  prefetch={false}
                  className={`nav-link${isActive(link.href) ? " nav-link-active" : ""}`}
                  aria-current={isActive(link.href) ? "page" : undefined}
                >
                  <span className="nav-link-icon" aria-hidden="true">
                    <Icon name={link.icon} size={15} />
                  </span>
                  <span>{link.label}</span>
                </Link>
              ))}
            </div>

            <div className="nav-actions">
              <Link
                href="/settings"
                className="nav-link nav-profile desktop-only"
                onMouseEnter={() => warm("/settings")}
                onFocus={() => warm("/settings")}
                prefetch={false}
                aria-label="Profile and targets"
                title="Profile and targets"
              >
                <span className="nav-avatar" aria-hidden="true">
                  {name ? name.trim().charAt(0).toUpperCase() : <Icon name="settings" size={14} />}
                </span>
                <span>{name ? name.split(" ")[0] : "Profile"}</span>
              </Link>
              <button
                type="button"
                className="icon-btn nav-toggle"
                onClick={() => setOpen((value) => !value)}
                aria-label={open ? "Close menu" : "Open menu"}
                aria-expanded={open}
              >
                <Icon name={open ? "close" : "menu"} size={18} />
              </button>
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
}
