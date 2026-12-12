import Link from "next/link";
import { BrandMark } from "./BrandMark";

const GROUPS = [
  {
    title: "Study",
    links: [
      { href: "/", label: "Dashboard" },
      { href: "/plan", label: "Daily plan" },
      { href: "/subjects", label: "Subjects" },
      { href: "/tasks", label: "Tasks" },
    ],
  },
  {
    title: "Record",
    links: [
      { href: "/timer", label: "Focus timer" },
      { href: "/exams", label: "Exams" },
      { href: "/papers", label: "Solved papers" },
      { href: "/notes", label: "Notes" },
      { href: "/quiz", label: "Self-test" },
    ],
  },
  {
    title: "Review",
    links: [
      { href: "/analytics", label: "Analytics" },
      { href: "/settings", label: "Settings" },
    ],
  },
];

export function AppFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-intro">
            <Link href="/" className="brand" prefetch={false} aria-label="Tracko home">
              <BrandMark />
              <span className="brand-word">Tracko</span>
            </Link>
            <p className="small muted">
              A focused Class 12 workspace for your syllabus, daily tasks, study sessions and exam
              preparation.
            </p>
          </div>

          <div className="footer-groups">
            {GROUPS.map((group) => (
              <div key={group.title} className="footer-group">
                <span className="footer-heading">{group.title}</span>
                {group.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="footer-link"
                    prefetch={false}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {year} Tracko</span>
          <span>Local data · no account required</span>
        </div>
      </div>
    </footer>
  );
}
